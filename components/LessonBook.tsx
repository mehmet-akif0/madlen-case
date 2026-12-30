"use client";

import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { postJson } from "@/lib/client-api";
import type { ErrorCode } from "@/lib/errors";
import { useLang } from "@/lib/i18n";
import { DURATIONS, GRADES, LIMITS, type Lesson, type LessonInput, type Slide } from "@/lib/lesson";
import { downloadPptx, gradeName, lessonToText } from "@/lib/lesson-export";
import { WORLDS, type World } from "@/lib/slides/worlds";
import { Contents } from "./Contents";
import { Editable } from "./Editable";
import type { ChatTopic } from "./ChatBook";
import { tierOf } from "@/lib/sheet";
import { SlideCard } from "./SlideCard";
import { SubjectSelect, useSubjects } from "./SubjectSelect";

/** subject: müfredattaki dersin adı. unit: konu listeden seçildiyse temanın numarası. */
type Form = { topic: string; unit: string | null; grade: string; subject: string; duration: number };
/** subject: dersin müfredattaki adı; input.subject İngilizce olabilir. */
type Result = { input: LessonInput; subject: string; lesson: Lesson };
/** Değerlendirme kitabından gelen telafi dersi konusu */
export type LessonTopic = { topic: string; grade: string };
type Props = {
  ref: Ref<HTMLDivElement>;
  /** Kamera sayfalara vardı: içerik görünür ve kullanılabilir. */
  on: boolean;
  /** Rafta yazılan konu */
  topic: string;
  from: LessonTopic | null;
  onReady: (ready: boolean) => void;
  /** Hazır dersin konusuyla Soru Defteri'ni açar. */
  onChat: (topic: ChatTopic) => void;
};

/**
 * Ders Hazırlığı kitabının içi: sol sayfada form, sağ sayfada ders.
 * Kitaptan çıkınca sayfadan kaldırılmaz, yalnızca gizlenir; bu yüzden geri dönünce her şey yerindedir.
 * Hiçbir yere kaydedilmez, sayfa yenilenince boş başlar.
 */
export function LessonBook({ ref, on, topic, from, onReady, onChat }: Props) {
  const { lang, t } = useLang();
  const l = t.lesson;
  const [form, setForm] = useState<Form>({ topic: "", unit: null, grade: "", subject: "", duration: 40 });
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const lastTopic = useRef("");
  const lastFrom = useRef<LessonTopic | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const topicRef = useRef<HTMLInputElement>(null);
  const gradeRef = useRef<HTMLSelectElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => onReady(!!result), [result, onReady]);

  // Yeni sınıfta bu ders yoksa seçim boşalır.
  const { subjects, failed } = useSubjects(form.grade, (list) =>
    setForm((f) => (f.subject && !list.some((s) => s.id === f.subject) ? { ...f, subject: "" } : f)),
  );
  const subject = subjects.find((s) => s.id === form.subject);

  // İçeri girince: rafta yeni bir konu yazıldıysa forma geçer. Hazır ders ve diğer alanlar durur.
  useEffect(() => {
    if (!on) return;
    if (from && from !== lastFrom.current) {
      // Telafi dersi: sayfa boşsa hemen hazırlanır. Hazır bir ders varsa silinmesin diye yalnızca form dolar.
      lastFrom.current = from;
      lastTopic.current = topic;
      const values: Form = { ...form, topic: from.topic.slice(0, LIMITS.topic), grade: from.grade, subject: "", unit: null };
      setForm(values);
      setBrowsing(false);
      if (!result && !loading) run(values);
      else submitRef.current?.focus({ preventScroll: true });
      return;
    }
    let next = form.topic;
    if (topic && topic !== lastTopic.current) {
      next = topic;
      setForm((f) => (f.topic === topic ? f : { ...f, topic, unit: null }));
    }
    lastTopic.current = topic;
    (form.grade && !next ? topicRef : gradeRef).current?.focus({ preventScroll: true });
    // Yalnızca giriş anında çalışır; formdaki her değişiklikte değil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  /** Dersin yazıldığı sayfanın başını gösterir. Telefonda sayfalar alt altadır, oraya kayar. */
  function showSheet() {
    requestAnimationFrame(() => {
      if (!sheetRef.current || !scrollRef.current) return;
      sheetRef.current.scrollTop = 0;
      scrollRef.current.scrollTop = sheetRef.current.offsetTop;
    });
  }

  // Listeden seçilen konu o derse ve sınıfa aittir; ders veya sınıf değişince düşer. Elle yazılan konu kalır.
  const cleared = { topic: form.unit ? "" : form.topic, unit: null };

  const topicError = touched && form.topic.trim().length < 2;
  const gradeError = touched && !form.grade;

  async function run(values: Form) {
    setTouched(true);
    if (values.topic.trim().length < 2) return topicRef.current?.focus();
    if (!values.grade) return gradeRef.current?.focus();

    const input: LessonInput = {
      topic: values.topic.trim(),
      grade: values.grade as LessonInput["grade"],
      unit: values.unit,
      subject: (lang === "en" && subjects.find((s) => s.id === values.subject)?.en) || values.subject,
      duration: values.duration,
      lang,
    };
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setError(null);
    setBrowsing(false);
    setLoading(true);
    showSheet();

    const res = await postJson<Lesson>("/api/lesson", input, controller.signal);
    if (abort.current !== controller) return;
    setLoading(false);
    if (res.ok) {
      setResult({ input, subject: values.subject, lesson: res.data });
      sheetRef.current?.focus({ preventScroll: true });
      showSheet();
    } else if (res.error !== "aborted") {
      setError(res.error);
    }
  }

  function browse() {
    setBrowsing(true);
    showSheet();
  }

  /** Konu forma geçer. Telefonda form üstte kaldığı için oraya dönülür. */
  function pick(unit: string, topic: string) {
    setForm((f) => ({ ...f, unit, topic: topic.slice(0, LIMITS.topic) }));
    scrollRef.current?.scrollTo({ top: 0 });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(form);
  }

  function tryExample() {
    setForm(l.sample);
    run(l.sample);
  }

  return (
    <div className="pages" ref={ref} data-on={on} inert={!on}>
    <div className="pages-scroll" ref={scrollRef}>
      <section className="page page-left">
        <h2>{l.title}</h2>
        <form onSubmit={submit} noValidate>
          <div className="fields">
            <div className="field-pair">
              <div className="field">
                <label htmlFor="grade">{l.grade}</label>
                <select
                  id="grade" ref={gradeRef} value={form.grade} aria-invalid={gradeError}
                  aria-describedby={gradeError ? "grade-error" : undefined}
                  onChange={(e) => setForm({ ...form, ...cleared, grade: e.target.value })}
                >
                  <option value="" disabled>{l.gradePick}</option>
                  {GRADES.map((g) => <option key={g} value={g}>{gradeName(t, g)}</option>)}
                </select>
                {gradeError && <p className="field-error" id="grade-error">{l.needGrade}</p>}
              </div>
              <div className="field">
                <label htmlFor="duration">{l.duration}</label>
                <select id="duration" value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}>
                  {DURATIONS.map((d) => <option key={d} value={d}>{l.minutes(d)}</option>)}
                </select>
              </div>
            </div>
            <SubjectSelect
              id="subject" grade={form.grade} subjects={subjects} failed={failed} value={form.subject}
              onChange={(value) => {
                setForm({ ...form, ...cleared, subject: value });
                if (value) browse();
                else setBrowsing(false);
              }}
            />
            <div className="field">
              <div className="field-top">
                <label htmlFor="topic">{l.topic}</label>
                {subject && <button type="button" className="btn text" onClick={browse}>{l.browse}</button>}
              </div>
              <input
                id="topic" ref={topicRef} value={form.topic} maxLength={LIMITS.topic} placeholder={l.topicPlaceholder}
                autoComplete="off" aria-invalid={topicError} aria-describedby={topicError ? "topic-error" : undefined}
                onChange={(e) => setForm({ ...form, topic: e.target.value, unit: null })}
              />
              {topicError && <p className="field-error" id="topic-error">{l.needTopic}</p>}
            </div>
          </div>
          <div className="page-buttons">
            {loading ? (
              <button type="button" className="btn" onClick={() => abort.current?.abort()}>{l.cancel}</button>
            ) : (
              <>
                <button type="submit" className="btn" ref={submitRef}>{result ? l.submitAgain : l.submit}</button>
                <button type="button" className="btn quiet" onClick={tryExample}>{l.example}</button>
              </>
            )}
          </div>
        </form>
        <p className="page-note"><strong>{t.aiNote}</strong> {t.privacyNote}</p>
      </section>

      <section className="page page-right" ref={sheetRef} tabIndex={-1} aria-label={result?.lesson.title ?? l.title} aria-busy={loading}>
        <div role="status" className="sr-only">{loading ? l.loadingTitle : result ? l.ready : ""}</div>
        {error && !loading && (
          <div className="alert" role="alert">
            <p>{t.errors[error]}</p>
            <button type="button" className="btn small" onClick={() => run(form)}>{t.retry}</button>
          </div>
        )}
        {browsing && subject && !loading ? (
          <Contents
            subject={subject} grade={form.grade} gradeLabel={gradeName(t, form.grade)} picked={form.unit ? { unit: form.unit, topic: form.topic } : null}
            onPick={pick} onClose={result ? () => setBrowsing(false) : undefined}
          />
        ) : loading ? (
          <div className="blank">
            <h3>{l.loadingTitle}</h3>
            <p>{l.loadingText}</p>
            <div className="writing" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          </div>
        ) : result ? (
          <LessonSheet result={result} onChat={onChat} onChange={(lesson) => setResult((r) => r && { ...r, lesson: lesson(r.lesson) })} />
        ) : !error ? (
          <div className="blank">
            <h3>{l.emptyTitle}</h3>
            <p>{l.emptyText}</p>
          </div>
        ) : null}
      </section>
    </div>
    </div>
  );
}

type SheetProps = { result: Result; onChat: (topic: ChatTopic) => void; onChange: (update: (lesson: Lesson) => Lesson) => void };

function LessonSheet({ result, onChat, onChange }: SheetProps) {
  const { t } = useLang();
  const l = t.lesson;
  const { lesson, input } = result;
  const [busySlide, setBusySlide] = useState<number | null>(null);
  const [slideError, setSlideError] = useState<{ index: number; code: ErrorCode } | null>(null);
  const [previous, setPrevious] = useState<Record<number, Slide>>({});
  const [copyState, setCopyState] = useState<"idle" | "done" | "failed">("idle");
  const [fileState, setFileState] = useState<"idle" | "busy" | "failed">("idle");
  const [message, setMessage] = useState("");
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const replace = <T,>(list: T[], i: number, value: T) => list.map((x, n) => (n === i ? value : x));
  const setSlide = (i: number, slide: Slide) => onChange((cur) => ({ ...cur, slides: replace(cur.slides, i, slide) }));

  async function regenerate(index: number) {
    const controller = new AbortController();
    abort.current = controller;
    setBusySlide(index);
    setSlideError(null);
    const old = lesson.slides[index];
    const res = await postJson<Slide>("/api/lesson/slide", { input, lessonTitle: lesson.title, concept: lesson.concept, slides: lesson.slides, index }, controller.signal);
    if (controller.signal.aborted) return;
    setBusySlide(null);
    if (res.ok) {
      setPrevious((p) => ({ ...p, [index]: old }));
      setSlide(index, res.data);
      setMessage(l.regenerated(index + 1));
    } else if (res.error !== "aborted") {
      setSlideError({ index, code: res.error });
    }
  }

  function undo(index: number) {
    setSlide(index, previous[index]);
    setPrevious(({ [index]: _, ...rest }) => rest);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(lessonToText(lesson, input, t));
      setCopyState("done");
      setTimeout(() => setCopyState("idle"), 2500);
    } catch {
      setCopyState("failed");
    }
  }

  async function download() {
    setFileState("busy");
    try {
      await downloadPptx(lesson, input.grade, t);
      setFileState("idle");
    } catch {
      setFileState("failed");
    }
  }

  return (
    <article className="lesson">
      <header className="lesson-head">
        <h3 className="sr-only">{lesson.title}</h3>
        <Editable className="lesson-title" value={lesson.title} label={l.lessonTitle} onChange={(title) => onChange((c) => ({ ...c, title }))} />
        <p className="lesson-meta">{[gradeName(t, input.grade), input.subject, l.minutes(input.duration)].filter(Boolean).join(", ")}</p>
        <div className="actions">
          <button type="button" className="btn" onClick={download} disabled={fileState === "busy"}>{fileState === "busy" ? l.downloading : l.download}</button>
          <button type="button" className="btn quiet" onClick={copy}>{copyState === "done" ? l.copied : l.copyAll}</button>
          {input.grade !== "K" && (
            <button type="button" className="btn quiet" onClick={() => onChat({ topic: input.topic, unit: input.unit, grade: input.grade, subject: result.subject })}>{l.toChat}</button>
          )}
        </div>
        <p className="edit-hint">{l.editHint}</p>
        {copyState === "failed" && <p className="field-error" role="alert">{l.copyFailed}</p>}
        {fileState === "failed" && <p className="field-error" role="alert">{l.downloadFailed}</p>}
        <div role="status" className="sr-only">{copyState === "done" ? l.copied : message}</div>
      </header>

      {lesson.curriculum && (
        <section className="curriculum">
          <h4>{l.curriculum}</h4>
          <p>{lesson.curriculum.unit}. <a href={lesson.curriculum.url} target="_blank" rel="noreferrer">{l.curriculumLink}</a></p>
          <ul className="lines">{lesson.curriculum.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
        </section>
      )}

      <section>
        <h4>{l.objectives}</h4>
        <ul className="lines">
          {lesson.objectives.map((o, i) => (
            <li key={i}><Editable value={o} label={l.itemN(l.objectives, i + 1)} onChange={(v) => onChange((c) => ({ ...c, objectives: replace(c.objectives, i, v) }))} /></li>
          ))}
        </ul>
      </section>

      <section>
        <h4>{l.concepts}</h4>
        <ul className="concepts">
          {lesson.keyConcepts.map((k, i) => (
            <li key={i}>
              <Editable className="term" value={k.term} label={l.itemN(l.concepts, i + 1)} onChange={(term) => onChange((c) => ({ ...c, keyConcepts: replace(c.keyConcepts, i, { ...c.keyConcepts[i], term }) }))} />
              <Editable value={k.meaning} label={l.meaningOf(k.term)} onChange={(meaning) => onChange((c) => ({ ...c, keyConcepts: replace(c.keyConcepts, i, { ...c.keyConcepts[i], meaning }) }))} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h4>{l.flow}</h4>
        <ol className="flow">
          {lesson.flow.map((f, i) => (
            <li key={i}>
              <span className="flow-min">{l.minutes(f.minutes)}</span>
              <div>
                <Editable className="term" value={f.phase} label={l.itemN(l.flow, i + 1)} onChange={(phase) => onChange((c) => ({ ...c, flow: replace(c.flow, i, { ...c.flow[i], phase }) }))} />
                <Editable value={f.activity} label={l.meaningOf(f.phase)} onChange={(activity) => onChange((c) => ({ ...c, flow: replace(c.flow, i, { ...c.flow[i], activity }) }))} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h4>{l.slides}</h4>
        <div className="concept">
          <div className="concept-idea">
            <strong id="concept-label">{l.concept}</strong>
            <Editable value={lesson.concept.idea} label={l.concept} onChange={(idea) => onChange((c) => ({ ...c, concept: { ...c.concept, idea } }))} />
          </div>
          <div className="field">
            <label htmlFor="world">{l.backdrop}</label>
            <select id="world" value={lesson.concept.world} onChange={(e) => onChange((c) => ({ ...c, concept: { ...c.concept, world: e.target.value as World } }))}>
              {WORLDS.map((w) => <option key={w} value={w}>{l.worlds[w]}</option>)}
            </select>
          </div>
        </div>
        <ol className="slides">
          {lesson.slides.map((s, i) => {
            const busy = busySlide === i;
            return (
              <li key={i} className="slide" aria-busy={busy}>
                <div className="slide-bar">
                  <h5>{l.slideN(i + 1)}</h5>
                  <div>
                    {previous[i] && !busy && <button type="button" className="btn text" onClick={() => undo(i)}>{l.undo}</button>}
                    <button type="button" className="btn text" disabled={busySlide !== null} onClick={() => regenerate(i)}>{busy ? l.regenerating : l.regenerate}</button>
                  </div>
                </div>
                {slideError?.index === i && <p className="slide-error" role="alert">{t.errors[slideError.code]}</p>}
                <SlideCard slide={s} index={i} world={lesson.concept.world} tier={tierOf(input.grade)} busy={busy} onChange={(slide) => setSlide(i, slide)} />
                <div className="visual">
                  <strong>{l.visual}</strong>
                  <Editable disabled={busy} value={s.visual} label={`${l.slideN(i + 1)}, ${l.visual}`} onChange={(visual) => setSlide(i, { ...s, visual })} />
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <h4>{l.questions}</h4>
        <ol className="lines numbered">
          {lesson.questions.map((q, i) => (
            <li key={i}><Editable value={q} label={l.itemN(l.questions, i + 1)} onChange={(v) => onChange((c) => ({ ...c, questions: replace(c.questions, i, v) }))} /></li>
          ))}
        </ol>
      </section>
    </article>
  );
}
