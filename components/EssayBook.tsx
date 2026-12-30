"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode, type Ref } from "react";
import { postJson } from "@/lib/client-api";
import type { ErrorCode } from "@/lib/errors";
import { CRITERIA, ESSAY_GRADES, ESSAY_LIMITS, LEVELS, countWords, pieces, place, type Criterion, type EssayInput, type Placed, type Report } from "@/lib/essay";
import { bandOf } from "@/lib/chat";
import { RUBRIC } from "@/lib/essay-rubric";
import { SAMPLES } from "@/lib/essay-samples";
import { useLang, type Dict } from "@/lib/i18n";
import { gradeName } from "@/lib/lesson-export";
import { Editable } from "./Editable";
import type { LessonTopic } from "./LessonBook";

type Form = { text: string; task: string; grade: string };
type Score = { score: number; suggested: number; reason: string };
/** Öğretmenin üzerinde çalıştığı rapor: puan, gerekçe, yorum ve not değiştirilebilir. */
type Result = Omit<Report, "scores" | "comments"> & { input: EssayInput; scores: Record<Criterion, Score>; comments: Placed[] };

type Props = {
  ref: Ref<HTMLDivElement>;
  /** Kamera sayfalara vardı: içerik görünür ve kullanılabilir. */
  on: boolean;
  /** Rafta yazılan konu; yönerge boşsa oraya geçer. */
  topic: string;
  onReady: (ready: boolean) => void;
  /** Bulunan eksikle Ders Hazırlığı'nı açar. */
  onLesson: (topic: LessonTopic) => void;
};

const totalOf = (r: Result) => CRITERIA.reduce((sum, c) => sum + r.scores[c].score, 0);

/**
 * Değerlendirme kitabının içi: sol sayfada öğrencinin kâğıdı, sağ sayfada öğretmenin notları.
 * Hiçbir yere kaydedilmez, sayfa yenilenince boş başlar.
 */
export function EssayBook({ ref, on, topic, onReady, onLesson }: Props) {
  const { lang, t } = useLang();
  const e = t.essay;
  const [form, setForm] = useState<Form>({ text: "", task: "", grade: "" });
  const [touched, setTouched] = useState(false);
  const [full, setFull] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [editing, setEditing] = useState(true);
  const [active, setActive] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  const lastTopic = useRef("");
  const gradeRef = useRef<HTMLSelectElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const reportRef = useRef<HTMLElement>(null);
  const paperRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => onReady(!!result), [result, onReady]);

  useEffect(() => {
    if (!on) return;
    if (topic && topic !== lastTopic.current) setForm((f) => (f.task ? f : { ...f, task: topic }));
    lastTopic.current = topic;
    if (editing) (form.grade ? textRef : gradeRef).current?.focus({ preventScroll: true });
    else paperRef.current?.focus({ preventScroll: true });
    // Yalnızca giriş anında çalışır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  const gradeError = touched && !form.grade;
  const textError = touched && form.text.trim().length < ESSAY_LIMITS.min;

  async function run(values: Form) {
    setTouched(true);
    if (!values.grade) return gradeRef.current?.focus();
    if (values.text.trim().length < ESSAY_LIMITS.min) return textRef.current?.focus();

    const input: EssayInput = { text: values.text.trim(), task: values.task.trim(), grade: values.grade as EssayInput["grade"], lang };
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setError(null);
    setLoading(true);
    requestAnimationFrame(toReport);

    const res = await postJson<Report>("/api/essay", input, controller.signal);
    if (abort.current !== controller) return;
    setLoading(false);
    if (!res.ok) {
      if (res.error !== "aborted") setError(res.error);
      return;
    }
    const { scores, comments, ...rest } = res.data;
    const withSuggestion = Object.fromEntries(CRITERIA.map((c) => [c, { ...scores[c], suggested: scores[c].score }])) as Result["scores"];
    setResult({ ...rest, input, scores: withSuggestion, comments: place(input.text, comments) });
    setActive(null);
    setEditing(false);
    requestAnimationFrame(() => {
      if (paperRef.current) paperRef.current.scrollTop = 0;
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      paperRef.current?.focus({ preventScroll: true });
    });
  }

  /** Rapor sayfasının başını gösterir. Telefonda sayfalar alt altadır, oraya kayar. */
  function toReport() {
    if (!reportRef.current || !scrollRef.current) return;
    reportRef.current.scrollTop = 0;
    scrollRef.current.scrollTop = reportRef.current.offsetTop;
    if (!loading) reportRef.current.focus({ preventScroll: true });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(form);
  }

  // Örnek seçilen sınıfa göre değişir. Öğretmenin kendi yapıştırdığı yazının üzerine örnek yazılmaz.
  const band = form.grade ? bandOf(form.grade as EssayInput["grade"]) : "7-8";
  const sample = { ...(band === "7-8" ? e.sample : SAMPLES[lang][band]), ...(form.grade && { grade: form.grade }) };
  const canTry = !form.text.trim() || [t.essay.sample, ...Object.values(SAMPLES[lang])].some((s) => s.text === form.text);

  function tryExample() {
    setForm(sample);
    setFull(false);
    run(sample);
  }

  function openForm() {
    setEditing(true);
    requestAnimationFrame(() => textRef.current?.focus({ preventScroll: true }));
  }

  /** Metindeki işaret ile yorumu birbirine bağlar: seçileni karşı sayfada ortaya getirir. */
  function show(id: number, where: "note" | "mark") {
    setActive(id);
    const target = document.getElementById(`essay-${where}-${id}`);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ block: "center", behavior: calm ? "instant" : "smooth" });
    target?.focus({ preventScroll: true });
  }

  const change = (update: (r: Result) => Result) => setResult((r) => r && update(r));

  return (
    <div className="pages essay-pages" ref={ref} data-on={on} inert={!on}>
      <div className="pages-scroll" ref={scrollRef}>
        {editing || !result ? (
          <section className="page page-left">
            <h2>{e.title}</h2>
            <form className="essay-form" onSubmit={submit} noValidate>
              <div className="essay-top">
                <div className="field">
                  <label htmlFor="essay-grade">{e.grade}</label>
                  <select
                    id="essay-grade" ref={gradeRef} value={form.grade} aria-invalid={gradeError} aria-describedby={gradeError ? "essay-grade-error" : undefined}
                    onChange={(ev) => setForm({ ...form, grade: ev.target.value })}
                  >
                    <option value="" disabled>{t.lesson.gradePick}</option>
                    {ESSAY_GRADES.map((g) => <option key={g} value={g}>{gradeName(t, g)}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="essay-task">{e.task} <span className="hint">({t.lesson.optional})</span></label>
                  <input
                    id="essay-task" value={form.task} maxLength={ESSAY_LIMITS.task} placeholder={e.taskPlaceholder} autoComplete="off"
                    onChange={(ev) => setForm({ ...form, task: ev.target.value })}
                  />
                </div>
              </div>
              {gradeError && <p className="field-error" id="essay-grade-error">{e.needGrade}</p>}
              <div className="field essay-text">
                <div className="field-top">
                  <label htmlFor="essay-text">{e.text}</label>
                  {form.text.trim() && <span className="hint">{e.words(countWords(form.text))}</span>}
                </div>
                <textarea
                  id="essay-text" ref={textRef} value={form.text} maxLength={ESSAY_LIMITS.text} placeholder={e.textPlaceholder} autoComplete="off" spellCheck={false}
                  aria-invalid={textError} aria-describedby={`essay-name${textError ? " essay-text-error" : ""}`}
                  onPaste={(ev) => setFull(form.text.length + ev.clipboardData.getData("text").length > ESSAY_LIMITS.text)}
                  onChange={(ev) => { setForm({ ...form, text: ev.target.value }); if (ev.target.value.length < ESSAY_LIMITS.text) setFull(false); }}
                />
                {textError && <p className="field-error" id="essay-text-error">{e.needText(ESSAY_LIMITS.min)}</p>}
                {full && <p className="field-error" role="alert">{e.tooLong(ESSAY_LIMITS.text)}</p>}
              </div>
              <p className="essay-name" id="essay-name">{e.noName}</p>
              <div className="page-buttons">
                {loading ? (
                  <button type="button" className="btn" onClick={() => abort.current?.abort()}>{t.lesson.cancel}</button>
                ) : (
                  <>
                    <button type="submit" className="btn">{result ? e.submitAgain : e.submit}</button>
                    {canTry && <button type="button" className="btn quiet" onClick={tryExample}>{form.grade ? e.exampleFor(gradeName(t, form.grade)) : t.lesson.example}</button>}
                    {result && <button type="button" className="btn quiet" onClick={() => setEditing(false)}>{e.toPaper}</button>}
                  </>
                )}
              </div>
            </form>
            <p className="page-note"><strong>{t.aiNote}</strong> {t.privacyNote}</p>
          </section>
        ) : (
          <section className="page page-left" ref={paperRef} tabIndex={-1} aria-label={e.paper}>
            <Paper result={result} active={active} onPick={(id) => show(id, "note")} onEdit={openForm} onScores={toReport} />
          </section>
        )}

        <section className="page page-right" ref={reportRef} tabIndex={-1} aria-label={e.title} aria-busy={loading}>
          <div role="status" className="sr-only">{loading ? e.loadingTitle : result ? e.ready : ""}</div>
          {error && !loading && (
            <div className="alert" role="alert">
              <p>{t.errors[error]}</p>
              {error !== "not_essay" && <button type="button" className="btn small" onClick={() => run(form)}>{t.retry}</button>}
            </div>
          )}
          {loading ? (
            <div className="blank">
              <h3>{e.loadingTitle}</h3>
              <p>{e.loadingText}</p>
              <div className="writing" aria-hidden="true"><i /><i /><i /><i /><i /></div>
            </div>
          ) : result ? (
            <ReportSheet
              result={result} active={active} onChange={change}
              onSee={editing ? undefined : (id) => show(id, "mark")}
              onLesson={() => onLesson({ topic: result.gap.topic, grade: result.input.grade })}
            />
          ) : !error ? (
            <div className="blank">
              <h3>{e.emptyTitle}</h3>
              <p>{e.emptyText}</p>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

/** Öğrencinin metni, kalemle işaretlenmiş hâliyle. Numaralar karşı sayfadaki yorumlara götürür. */
function Paper({ result, active, onPick, onEdit, onScores }: { result: Result; active: number | null; onPick: (id: number) => void; onEdit: () => void; onScores: () => void }) {
  const { t } = useLang();
  const e = t.essay;
  return (
    <div className="paper">
      <div className="paper-head">
        <p>{[gradeName(t, result.input.grade), e.words(countWords(result.input.text))].join(", ")}</p>
        <button type="button" className="btn text" onClick={onEdit}>{e.edit}</button>
        <button type="button" className="btn text paper-skip" onClick={onScores}>{e.toScores}</button>
      </div>
      {result.input.task && <p className="paper-task">{result.input.task}</p>}
      <p className="paper-text">
        {pieces(result.input.text, result.comments).map((piece, i) => {
          const ink = (part: string) => part && (piece.mark
            ? <mark data-kind={piece.mark.kind} data-on={active === piece.mark.id || undefined} onClick={() => onPick(piece.mark!.id)}>{part}</mark>
            : part);
          if (!piece.ends.length) return <span key={i}>{ink(piece.text)}</span>;
          // Son kelime ile numara birlikte durur; numara tek başına alt satıra düşmez.
          const cut = piece.text.search(/\S+\s*$/);
          return (
            <span key={i}>
              {ink(piece.text.slice(0, cut))}
              <span className="stick">
                {ink(piece.text.slice(cut))}
                {piece.ends.map((c) => (
                  <button
                    key={c.id} id={`essay-mark-${c.id}`} type="button" className="pin" data-kind={c.kind} data-on={active === c.id || undefined}
                    aria-label={e.seeComment(c.id)} onClick={() => onPick(c.id)}
                  >
                    {c.id}
                  </button>
                ))}
              </span>
            </span>
          );
        })}
      </p>
      <p className="paper-legend">
        <span><mark data-kind="improve">{e.legendImprove}</mark></span>
        <span><mark data-kind="strength">{e.legendStrength}</mark></span>
      </p>
    </div>
  );
}

type SheetProps = { result: Result; active: number | null; onChange: (update: (r: Result) => Result) => void; onSee?: (id: number) => void; onLesson: () => void };

function ReportSheet({ result, active, onChange, onSee, onLesson }: SheetProps) {
  const { t, lang } = useLang();
  const e = t.essay;
  const total = totalOf(result);
  const shown = result.comments.filter((c) => !c.off);
  const removed = result.comments.length - shown.length;
  const setScore = (c: Criterion, next: Partial<Score>) => onChange((r) => ({ ...r, scores: { ...r.scores, [c]: { ...r.scores[c], ...next } } }));
  const setComment = (id: number, next: Partial<Placed>) => onChange((r) => ({ ...r, comments: r.comments.map((c) => (c.id === id ? { ...c, ...next } : c)) }));

  return (
    <article className="report">
      {result.care && <p className="report-care" role="alert">{e.care}</p>}
      <section>
        <div className="report-head">
          <h3>{e.scores}</h3>
          <p aria-live="polite"><strong>{e.total(total)}</strong> {e.percent(total * 5)}</p>
        </div>
        <p className="report-hint"><strong>{t.aiNote}</strong> {e.scoresHint}</p>
        <ul className="scores">
          {CRITERIA.map((c) => {
            const { score, suggested, reason } = result.scores[c];
            return (
              <li key={c}>
                <fieldset>
                  <legend>{e.criteria[c]}</legend>
                  <div className="score-row">
                    {LEVELS.map((n) => (
                      <label key={n}>
                        <input type="radio" name={`score-${c}`} value={n} checked={score === n} onChange={() => setScore(c, { score: n })} aria-label={`${n}, ${e.levels[n - 1]}. ${RUBRIC[lang][c][n - 1]}`} />
                        <b aria-hidden="true">{n}</b>
                        {score === n && <svg viewBox="0 0 100 80" aria-hidden="true"><path pathLength={1} d="M71 13C52 3 17 9 9 34C2 58 27 75 52 73C79 71 95 52 90 32C86 15 66 7 45 11" /></svg>}
                      </label>
                    ))}
                  </div>
                  <p className="score-word">{e.levels[score - 1]}{score !== suggested && <span> {e.suggested(suggested)}</span>}</p>
                </fieldset>
                <p className="score-step">{RUBRIC[lang][c][score - 1]}</p>
                <Editable value={reason} label={e.reasonOf(e.criteria[c])} onChange={(v) => setScore(c, { reason: v })} />
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h3>{e.comments}</h3>
        {shown.length === 0 && <p className="report-hint">{e.noComments}</p>}
        <ol className="notes">
          {shown.map((c) => (
            <li key={c.id} id={`essay-note-${c.id}`} tabIndex={-1} data-kind={c.kind} data-on={active === c.id || undefined}>
              {c.range && onSee ? (
                <button type="button" className="pin" data-kind={c.kind} aria-label={e.seeText(c.id)} onClick={() => onSee(c.id)}>{c.id}</button>
              ) : (
                <span className="pin" data-kind={c.kind}>{c.id}</span>
              )}
              <div>
                <p className="note-top">
                  <span>{e.criteria[c.criterion]}, {(c.kind === "strength" ? e.legendStrength : e.legendImprove).toLocaleLowerCase()}</span>
                  <button type="button" className="btn text" onClick={() => setComment(c.id, { off: true })} aria-label={`${e.commentN(c.id)}, ${e.remove}`}>{e.remove}</button>
                </p>
                <blockquote>{c.quote}</blockquote>
                <Editable value={c.note} label={e.commentN(c.id)} onChange={(note) => setComment(c.id, { note })} />
                {c.example && (
                  <div className="note-better">
                    <strong>{e.better}</strong>
                    <Editable value={c.example} label={`${e.commentN(c.id)}, ${e.better}`} onChange={(example) => setComment(c.id, { example })} />
                  </div>
                )}
                {!c.range && <p className="report-hint">{e.notFound}</p>}
              </div>
            </li>
          ))}
        </ol>
        {removed > 0 && (
          <button type="button" className="btn text" onClick={() => onChange((r) => ({ ...r, comments: r.comments.map((c) => ({ ...c, off: false })) }))}>{e.restore(removed)}</button>
        )}
      </section>

      <section className="handout">
        <h3>{e.summary}</h3>
        <p className="report-hint">{e.summaryHint}</p>
        <Editable value={result.summary} label={e.summary} onChange={(summary) => onChange((r) => ({ ...r, summary }))} />
        <div className="actions">
          <CopyButton text={() => result.summary}>{e.copySummary}</CopyButton>
          <CopyButton quiet text={() => reportText(result, t)}>{e.copyAll}</CopyButton>
        </div>
      </section>

      <section className="gap">
        <h3>{e.gap}</h3>
        <Editable className="term" value={result.gap.topic} label={e.gap} onChange={(topic) => onChange((r) => ({ ...r, gap: { ...r.gap, topic } }))} />
        <p>{result.gap.why}</p>
        <button type="button" className="btn" disabled={result.gap.topic.trim().length < 2} onClick={onLesson}>{e.toLesson}</button>
      </section>
    </article>
  );
}

function CopyButton({ text, quiet, children }: { text: () => string; quiet?: boolean; children: ReactNode }) {
  const { t } = useLang();
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text());
      setState("done");
      setTimeout(() => setState("idle"), 2500);
    } catch {
      setState("failed");
    }
  }
  return (
    <>
      <button type="button" className={quiet ? "btn quiet" : "btn"} onClick={copy}><span aria-live="polite">{state === "done" ? t.lesson.copied : children}</span></button>
      {state === "failed" && <p className="field-error" role="alert">{t.lesson.copyFailed}</p>}
    </>
  );
}

/** Öğretmenin son hâliyle bütün rapor, düz metin. */
function reportText(r: Result, t: Dict): string {
  const e = t.essay;
  const total = totalOf(r);
  return [
    e.title,
    [gradeName(t, r.input.grade), r.input.task].filter(Boolean).join(", "),
    "",
    `${e.scores}: ${e.total(total)}, ${e.percent(total * 5)}`,
    ...CRITERIA.map((c) => `${e.criteria[c]} ${r.scores[c].score}/5 (${e.levels[r.scores[c].score - 1]}): ${r.scores[c].reason}`),
    "",
    e.comments,
    ...r.comments.filter((c) => !c.off).map((c) => `${c.id}. “${c.quote}”: ${c.note}${c.example ? ` ${e.better}: ${c.example}` : ""}`),
    "",
    e.summary,
    r.summary,
    "",
    `${e.gap}: ${r.gap.topic}`,
  ].join("\n");
}
