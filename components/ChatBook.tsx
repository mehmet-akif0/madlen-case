"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type Ref } from "react";
import { CHAT_LIMITS, HINT_STEPS, bandOf, type Band, type ChatRequest, type Plan, type StudentTurn, type TutorTurn } from "@/lib/chat";
import { streamChat } from "@/lib/chat-client";
import { postJson } from "@/lib/client-api";
import type { ErrorCode } from "@/lib/errors";
import { useLang } from "@/lib/i18n";
import { gradeName } from "@/lib/lesson-export";
import type { Picture } from "@/lib/picture";
import type { Sheet } from "@/lib/sheet";
import { BoardView, Marked, PlanPages, Tapes, unmarked } from "./ChatBoard";
import { HintPicture } from "./HintPicture";
import { Ruler } from "./Ruler";
import { useSubjects } from "./SubjectSelect";

/** Dersten gelen sohbetin konusu; öğrenci kendisi başlarsa yalnızca sınıf bellidir. */
export type ChatTopic = { topic: string; unit: string | null; grade: string; subject: string };
/** Başlangıç sayfasındaki örnek sorunun çizimi (c.examples ile aynı sorular). 9-12'de çizim yerine kapalı ipucu bantları durur. */
const SAMPLES: Record<Band, [Exclude<Picture, { type: "chain" }>, number] | null> = {
  "1-2": [{ type: "dots", a: 15, op: "-", b: 7, thing: "apple" }, 1],
  "3-4": [{ type: "groups", a: 24, op: "÷", b: 6, thing: "apple", holder: "plate" }, 2],
  "5-6": [{ type: "fraction", n1: 1, d1: 2, op: "+", n2: 1, d2: 3, look: "chocolate" }, 0],
  "7-8": [{ type: "bars", a: 3, b: 4, c: 22 }, 0],
  "9-10": null,
  "11-12": null,
};
type Bubble = (StudentTurn | TutorTurn) & { id: number };
type Props = {
  ref: Ref<HTMLDivElement>;
  /** Kamera sayfalara vardı: içerik görünür ve kullanılabilir. */
  on: boolean;
  /** Rafta yazılan konu; soru kutusuna yazılır. */
  topic: string;
  /** Ders Hazırlığı'ndan gelen konu; sohbet doğrudan onunla açılır. */
  from: ChatTopic | null;
  onReady: (ready: boolean) => void;
};

const same = (a: ChatTopic, b: ChatTopic) => a.topic === b.topic && a.grade === b.grade && a.subject === b.subject && a.unit === b.unit;

/**
 * Soru Defteri'nin içi: başlangıç (neye takıldın), çalışma (solda çizim, sağda sohbet) ve çalışma planı.
 * Kitaptan çıkınca yalnızca gizlenir, geri dönünce sohbet durur. Hiçbir yere kaydedilmez.
 */
export function ChatBook({ ref, on, topic, from, onReady }: Props) {
  const { lang, t } = useLang();
  const c = t.chat;
  const [grade, setGrade] = useState("");
  const [question, setQuestion] = useState("");
  // chat: süren sohbet. view: açık olan ekran.
  const [chat, setChat] = useState<ChatTopic | null>(null);
  const [view, setView] = useState<"start" | "work" | "plan">("start");
  const [touched, setTouched] = useState(false);
  const [plan, setPlan] = useState<{ data: Plan | null; error: ErrorCode | null; turns: number } | null>(null);
  const [sheet, setSheet] = useState<{ data: Sheet | null; error: ErrorCode | null }>({ data: null, error: null });
  /** Kâğıt tek başına yeniden istenebilsin diye */
  const sheetRetry = useRef<() => void>(() => {});
  const [turns, setTurns] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [spoken, setSpoken] = useState("");
  const abort = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const lastTopic = useRef("");
  const planAbort = useRef<AbortController | null>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLTextAreaElement>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  /** Sitenin kendi kaydırdığı yer; öğrenci bunun üstüne çıkarsa geçmişi okuyordur. */
  const placed = useRef(0);

  const { subjects } = useSubjects(chat?.subject ? chat.grade : "", () => {});
  const chatting = !!chat && view === "work";
  const focusGrade = () => (rulerRef.current?.querySelector<HTMLInputElement>("input:checked") ?? rulerRef.current?.querySelector("input"))?.focus();

  useEffect(() => () => { abort.current?.abort(); planAbort.current?.abort(); }, []);
  useEffect(() => onReady(!!chat), [chat, onReady]);

  // Yeni satırlar geldikçe sohbet aşağı kayar; öğrenci yukarıyı okuyorsa yerinden oynatılmaz.
  useEffect(() => {
    const log = logRef.current;
    if (!log || !stick.current) return;
    // Uzun cevapta en alta değil cevabın başına kadar kayar, okumaya baştan başlanır.
    const newest = log.querySelector<HTMLElement>("ol > li:last-child");
    const reading = turns[turns.length - 1]?.role === "tutor" && !error;
    const target = reading && newest ? newest.offsetTop - 16 : log.scrollHeight;
    // Geriye kaydırmaz: öğrenci uzun cevabın aşağısına indiyse orada kalır.
    log.scrollTop = Math.max(log.scrollTop, Math.min(target, log.scrollHeight - log.clientHeight));
    placed.current = log.scrollTop;
  }, [turns, busy, error, chatting]);

  // Sohbet açılınca imleç yazı kutusundadır.
  useEffect(() => {
    if (chatting) draftRef.current?.focus({ preventScroll: true });
  }, [chatting, chat]);

  // Yazı kutusu yazıldıkça uzar.
  useEffect(() => {
    const box = draftRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight + 4, 140)}px`;
  }, [draft, chatting]);

  function open(next: ChatTopic) {
    if (!chat || !same(chat, next)) clear(next);
    setView("work");
    stick.current = true;
  }

  function clear(next: ChatTopic) {
    abort.current?.abort();
    planAbort.current?.abort();
    setTurns([]);
    setPlan(null);
    setDraft("");
    setError(null);
    setSpoken("");
    setBusy(false);
    setChat(next);
    setGrade(next.grade);
    placed.current = 0;
  }

  // Dersten gelen konu, kitap daha açılırken hazırlanır; başlangıç ekranı araya girmez.
  useEffect(() => {
    if (from) open(from);
    // Her "sohbet aç" tıklaması yeni bir from getirir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from]);

  // İçeri girince: rafta yeni konu yazıldıysa soru kutusuna geçer.
  useEffect(() => {
    if (!on) return;
    const shelfTopic = topic !== lastTopic.current ? topic : "";
    lastTopic.current = topic;
    if (shelfTopic && !chat) setQuestion(shelfTopic);
    if (view === "start") focusGrade();
    else if (view === "work") draftRef.current?.focus({ preventScroll: true });
    // Yalnızca giriş anında çalışır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  const gradeError = touched && !grade;
  const questionError = touched && !!grade && !question.trim();

  function begin(about: string, text: string) {
    const next: ChatTopic = { topic: "", unit: null, grade: about, subject: "" };
    clear(next);
    setView("work");
    setTouched(false);
    setQuestion("");
    ask(next, [{ role: "student", text, id: nextId.current++ }]);
  }

  function start(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!grade) return focusGrade();
    if (!question.trim()) return questionRef.current?.focus();
    begin(grade, question.trim());
  }

  function toStart() {
    setView("start");
    setTouched(false);
    requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }));
  }

  /** Sunucuya giden konuşma. Kaygı verici mesajlar plana katılmaz. */
  function payload(about: ChatTopic, list: Bubble[]) {
    return {
      ...about,
      grade: about.grade as ChatRequest["grade"],
      subject: (lang === "en" && subjects.find((s) => s.id === about.subject)?.en) || about.subject,
      lang,
      turns: list.slice(-CHAT_LIMITS.history).map((turn) =>
        turn.role === "student" ? { role: turn.role, text: turn.text } : { role: turn.role, text: turn.text.slice(0, CHAT_LIMITS.reply), kind: turn.kind, board: turn.board },
      ),
    };
  }

  async function makePlan() {
    if (!chat) return;
    setView("plan");
    requestAnimationFrame(() => document.getElementById("plan-title")?.focus({ preventScroll: true }));
    if (plan?.data && plan.turns === turns.length) return;
    planAbort.current?.abort();
    const controller = new AbortController();
    planAbort.current = controller;
    setPlan({ data: null, error: null, turns: turns.length });
    setSheet({ data: null, error: null });
    const isCare = (turn?: Bubble) => turn?.role === "tutor" && turn.kind === "care";
    const list = turns.filter((turn, i) => !isCare(turn) && !isCare(turns[i + 1]));
    const body = payload(chat, list);
    const loadSheet = async () => {
      setSheet({ data: null, error: null });
      const paper = await postJson<Sheet>("/api/chat/sheet", body, controller.signal);
      if (planAbort.current !== controller) return;
      if (paper.ok) setSheet({ data: paper.data, error: null });
      else if (paper.error !== "aborted") setSheet({ data: null, error: paper.error });
    };
    sheetRetry.current = loadSheet;
    loadSheet();
    const res = await postJson<Plan>("/api/chat/plan", body, controller.signal);
    if (planAbort.current !== controller) return;
    if (res.ok) setPlan({ data: res.data, error: null, turns: turns.length });
    else if (res.error !== "aborted") setPlan({ data: null, error: res.error, turns: turns.length });
  }

  function openPlan() {
    if (plan?.data) setView("plan");
    else makePlan();
  }

  /** history: öğrencinin yeni mesajıyla biten konuşma. Yarım kalan bir istekten sonra da aynen gönderilebilir. */
  async function ask(about: ChatTopic, history: Bubble[]) {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    stick.current = true;
    setTurns(history);
    setError(null);
    setSpoken("");
    setBusy(true);

    let answer: (TutorTurn & { id: number }) | null = null;
    const id = nextId.current++;
    const failure = await streamChat(payload(about, history), (e) => {
      if (abort.current !== controller) return;
      if (e.type === "start") answer = { id, role: "tutor", text: e.kind === "care" ? c.care(Number(about.grade) <= 4) : "", kind: e.kind, board: e.board };
      else if (e.type === "text" && answer) answer = { ...answer, text: answer.text + e.text };
      if (answer) setTurns([...history, answer]);
    }, controller.signal);

    if (abort.current !== controller) return;
    setBusy(false);
    const done = answer as TutorTurn | null;
    if (!failure) setSpoken(unmarked(done?.text ?? "", done?.board.picture ?? null, lang, c.colors));
    else {
      // Yarım kalan cevap silinir; durdurma öğrencinin isteğiyse okuduğu kadarı kalır.
      if (failure !== "aborted" || !done?.text) setTurns(history);
      if (failure !== "aborted") setError(failure);
    }
  }

  function send(text: string) {
    const clean = text.trim();
    if (!clean || busy || !chat) return;
    ask(chat, [...turns, { role: "student", text: clean, id: nextId.current++ }]);
  }

  function sendDraft() {
    if (busy || !draft.trim()) return;
    send(draft);
    setDraft("");
  }

  function onDraftKey(e: KeyboardEvent) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    sendDraft();
  }

  const board = turns.findLast((x) => x.role === "tutor")?.board ?? null;
  const working = !!board?.question && !board.solved;
  // Kaygı verici bir mesajdan sonra ders düğmeleri gösterilmez, yalnızca aranacak yerler durur.
  const newest = turns[turns.length - 1];
  const worried = newest?.role === "tutor" && newest.kind === "care";
  const chips = worried ? [] : !turns.some((x) => x.role === "tutor") ? (chat?.topic ? c.starters : []) : working ? c.whileWorking : c.whileTalking;
  const planReady = !worried && turns.some((x) => x.role === "tutor" && x.kind !== "care" && x.kind !== "back");
  const band = bandOf(grade || "7");
  const sample = SAMPLES[band];
  const left = CHAT_LIMITS.message - draft.length;

  return (
    <div className="pages chat-pages" ref={ref} data-on={on} data-view={view} data-chatting={chatting || undefined} data-worried={(chatting && worried) || undefined} data-band={bandOf(chat && view !== "start" ? chat.grade : grade || "7")} inert={!on}>
    <div className="pages-scroll">
      {view === "start" && (
        <form className="ask" onSubmit={start} noValidate>
          <section className="page page-left">
            <h2>{c.ask}</h2>
            <p className="ask-voice">{c.voice[band]}</p>
            <figure className="ask-sample" aria-hidden="true">
              <div>
                {sample ? <HintPicture key={band} picture={sample[0]} step={sample[1]} solved={false} label="" /> : <Tapes step={0} rows={[]} />}
                <figcaption>{c.sample} <span>{c.examples[band]}</span></figcaption>
              </div>
            </figure>
          </section>
          <div className="ruler-box">
            <span id="ruler-label">{c.grade}</span>
            {gradeError && <p className="field-error" id="ruler-error" role="alert">{c.needGrade}</p>}
            <Ruler ref={rulerRef} value={grade} error={gradeError} onPick={setGrade} />
          </div>
          <section className="page page-right">
            <label htmlFor="chat-question" className="sr-only">{c.write}</label>
            <textarea
              id="chat-question" ref={questionRef} value={question} maxLength={CHAT_LIMITS.message} placeholder={c.examples[band]} autoComplete="off"
              aria-invalid={questionError} aria-describedby={questionError ? "chat-question-error" : undefined} onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
            />
            {questionError && <p className="field-error" id="chat-question-error">{c.needQuestion}</p>}
            <div className="page-buttons">
              <button type="submit" className="btn">{c.submit}</button>
              <button type="button" className="btn quiet" onClick={() => begin(grade || "7", c.examples[band])}>{t.lesson.example}</button>
              {chat && <button type="button" className="btn quiet" onClick={() => setView("work")}>{c.resume}</button>}
            </div>
            {chat && <p className="ask-note">{c.anotherNote}</p>}
            <p className="page-note"><strong>{c.private}</strong> {t.aiNote} {t.privacyNote}</p>
          </section>
        </form>
      )}
      {view === "plan" && (
        <PlanPages
          plan={plan?.data ?? null} sheet={sheet} onSheet={() => sheetRetry.current()} grade={chat?.grade ?? "7"} error={plan?.error ?? null} stale={!busy && !!plan?.data && plan.turns !== turns.length} onRenew={makePlan}
          onBack={() => setView("work")} onSolve={(text) => { setView("work"); send(text); }}
        />
      )}
      {chatting && (<>
      <section className="page page-left">
        <div className="chat-about">
          <p>
            {[gradeName(t, chat.grade), (lang === "en" && subjects.find((s) => s.id === chat.subject)?.en) || chat.subject, board?.question ? board.topic : ""].filter(Boolean).join(", ")}
            <button type="button" className="btn text" onClick={toStart}>{c.another}</button>
          </p>
          <h2 data-long={(board?.question.length ?? 0) > 60 || undefined}>{board?.question || board?.topic || chat.topic || c.title}</h2>
        </div>
        {/* Yeni soruda çizim ve cevap kutusu baştan kurulur. */}
        {!board && !busy && !worried && <><p className="board-empty">{c.boardEmpty}</p><div aria-hidden="true"><Tapes step={0} rows={[]} /></div></>}
        {board && (!worried || board.question) && <BoardView key={board.question} board={board} busy={busy} onAnswer={send} />}
        <p className="page-note"><strong>{c.private}</strong> {t.aiNote} {t.privacyNote}</p>
      </section>

      <section className="page page-right" aria-label={c.log}>
          <div className="chat" data-band={bandOf(chat.grade)}>
            <div role="status" className="sr-only">{busy ? c.thinking : spoken}</div>
            {/* Kaydırma alanı klavyeyle de gezilebilsin diye odak alır. */}
            <div
              className="chat-log" ref={logRef} tabIndex={0} role="region" aria-label={c.log}
              onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollTop > Math.min(placed.current, el.scrollHeight - el.clientHeight) - 40; }}
            >
              <p className="chat-note"><strong>{c.private}</strong> {t.aiNote}</p>
              <ol>
                {chat.topic && <li data-from="tutor"><p>{c.greeting[bandOf(chat.grade)](chat.topic)}</p></li>}
                {turns.map((turn) => (
                  <li key={turn.id} data-from={turn.role} data-care={turn.role === "tutor" && turn.kind === "care" || undefined}>
                    <span className="sr-only">{turn.role === "student" ? c.you : c.title}: </span>
                    {turn.role === "tutor" && turn.kind === "hint" && <small>{c.hintLabel(turn.board.step)}</small>}
                    <p>{turn.role === "tutor" ? <Marked text={turn.text} picture={turn.board.picture} /> : turn.text}</p>
                    {turn.role === "tutor" && turn.kind === "care" && (
                      <div className="chat-calls"><a className="btn" href="tel:183">{c.call183}</a><a className="btn quiet" href="tel:112">{c.call112}</a></div>
                    )}
                  </li>
                ))}
                {busy && turns[turns.length - 1]?.role === "student" && <li data-from="tutor" className="chat-wait" aria-hidden="true"><i /><i /><i /></li>}
              </ol>
              {error && (
                <div className="alert" role="alert">
                  <p>{t.errors[error]}</p>
                  <button type="button" className="btn small" onClick={() => ask(chat, turns)}>{t.retry}</button>
                </div>
              )}
            </div>
            <div className="chat-write">
              <div className="chat-chips">
                {working && !worried && (
                  <button type="button" className="btn" disabled={busy || board.step >= HINT_STEPS} onClick={() => { send(c.hint); draftRef.current?.focus({ preventScroll: true }); }}>
                    {board.step >= HINT_STEPS ? c.hintsGone : <>{c.hint} <small>({board.step + 1}/{HINT_STEPS})</small></>}
                  </button>
                )}
                {chips.map((chip) => <button key={chip} type="button" className="btn quiet" disabled={busy} onClick={() => { send(chip); draftRef.current?.focus({ preventScroll: true }); }}>{chip}</button>)}
                {planReady && <button type="button" className="btn quiet" disabled={busy} onClick={openPlan}>{plan?.data ? c.plan.open : c.plan.make}</button>}
              </div>
              <form onSubmit={(e) => { e.preventDefault(); sendDraft(); }}>
                <label htmlFor="chat-draft" className="sr-only">{c.write}</label>
                <textarea
                  id="chat-draft" ref={draftRef} rows={1} value={draft} maxLength={CHAT_LIMITS.message} placeholder={c.write} enterKeyHint="send" autoComplete="off"
                  aria-describedby={left <= 80 ? "chat-left" : undefined} onChange={(e) => setDraft(e.target.value)} onKeyDown={onDraftKey}
                />
                {busy
                  ? <button type="button" className="btn" onClick={() => abort.current?.abort()}>{c.stop}</button>
                  : <button type="submit" className="btn">{c.send}</button>}
              </form>
              {left <= 80 && <p className="chat-left" id="chat-left">{c.left(left)}</p>}
            </div>
          </div>
      </section>
      </>)}
    </div>
    </div>
  );
}
