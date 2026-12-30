"use client";

import { useState, type FormEvent } from "react";
import { isArt, THINGS } from "@/lib/art";
import { HINT_STEPS, type Board, type Plan } from "@/lib/chat";
import type { ErrorCode } from "@/lib/errors";
import type { Sheet } from "@/lib/sheet";
import { useLang } from "@/lib/i18n";
import { dayName, downloadPlan, homeworkThings } from "@/lib/plan-pdf";
import { guessPicture, thingOf, type Picture } from "@/lib/picture";
import { Icon } from "./Art";
import { HintPicture } from "./HintPicture";
import { SheetPaper } from "./SheetPaper";

type Color = "r" | "y" | "b";
/** Sayılan şeylerde işaret nesnenin kendisidir: [b] ilk tür, [r] ikinci tür ya da üstü çizilen. */
const counted = (p: Picture | null) => (p?.type === "dots" || p?.type === "groups" ? p : null);

/** Cevaptaki [r:x] gibi işaretler, sözcük yerine çizimdeki parçanın kendisi olur. */
export function Marked({ text, picture }: { text: string; picture: Picture | null }) {
  const { lang, t } = useLang();
  const things = counted(picture);
  // Akış sırasında yarım gelen işaret görünmez.
  const clean = text.replace(/\[[^\]]{0,12}$/, "").replace(/ = /g, "\u00a0=\u00a0").replace(/(\d) (?=\[[br]\])/g, "$1\u00a0");
  return clean.split(/(\[[ryb](?::[^\]]{1,12})?\])/g).map((part, i) => {
    const m = /^\[([ryb])(?::([^\]]+))?\]$/.exec(part);
    if (!m) return part;
    const color = m[1] as Color;
    if (things && color !== "y") {
      const minus = things.type === "dots" && things.op === "-";
      return <span key={i} className="bit-thing">{m[2]}<Icon name={thingOf(things)} tone={minus ? "b" : color} crossed={minus && color === "r"} /><span className="sr-only">{THINGS[thingOf(things)][lang]}</span></span>;
    }
    return <span key={i} className="bit" data-color={color} data-look={(picture?.type === "fraction" && picture.look) || undefined}>{m[2] ?? <span className="sr-only">{t.chat.colors[color]}</span>}</span>;
  });
}

/** Ekran okuyucu için işaretsiz metin */
export const unmarked = (text: string, picture: Picture | null, lang: "tr" | "en", colors: Record<Color, string>) =>
  text.replace(/\[([ryb])(?::([^\]]+))?\]/g, (_, c: Color, label) => { const p = counted(picture); return p && c !== "y" ? [label, THINGS[thingOf(p)][lang]].filter(Boolean).join(" ") : label ?? colors[c]; });

/** Bir olayın basamakları (oklu) ya da bir şeyin türleri (yan yana). Resmi varsa resimle. */
function Chain({ picture: p }: { picture: Extract<Picture, { type: "chain" }> }) {
  return (
    <ol className="chain" data-loose={p.loose || undefined} data-icons={!!p.icons || undefined}>
      {p.items.map((item, i) => {
        const icon = p.icons?.[i];
        return <li key={i}>{p.icons && <span className="chain-art">{isArt(icon) && <Icon name={icon} />}</span>}<span>{item}</span></li>;
      })}
    </ol>
  );
}

/** Üç ipucu bandı; açılan bandın altındaki satır görünür. */
export function Tapes({ step, rows }: { step: number; rows: string[] }) {
  const c = useLang().t.chat;
  return (
    <ol className="tapes">
      {c.steps.map((name, i) => {
        const open = i < step;
        return (
          <li key={name} data-open={open || undefined}>
            <span className="tape-row">{open ? rows[i] || name : ""}</span>
            <span className="tape" aria-hidden={open || undefined}><span>{name}</span><span>{c.covered(i + 1)}</span></span>
          </li>
        );
      })}
    </ol>
  );
}

type BoardProps = { board: Board; busy: boolean; onAnswer: (text: string) => void };

/** Sol sayfa: sorunun çizimi ya da kapalı satırları, altında öğrencinin cevap kutusu. */
export function BoardView({ board, busy, onAnswer }: BoardProps) {
  const { t } = useLang();
  const c = t.chat;
  const [value, setValue] = useState("");
  const { picture, question, step, rows, solved } = board;

  if (!question) {
    return picture?.type === "chain"
      ? <Chain picture={picture} />
      : <p className="board-empty">{c.boardEmpty}</p>;
  }

  const equation = picture?.type === "bars";
  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = value.trim();
    if (!clean || busy) return;
    onAnswer(equation && !clean.includes("=") ? `x = ${clean}` : clean);
    setValue("");
  }

  return (
    <>
      {picture && picture.type !== "chain" ? (
        <HintPicture picture={picture} step={step} solved={solved} label={c.drawing(question, step)} />
      ) : <Tapes step={step} rows={rows} />}
      {solved ? (
        <p className="board-solved">{step ? c.solvedWith(step) : c.solvedAlone}</p>
      ) : (
        <form className="board-answer" onSubmit={submit}>
          <label htmlFor="chat-answer">{equation ? "x =" : c.answer}</label>
          <input id="chat-answer" value={value} maxLength={80} autoComplete="off" enterKeyHint="send" data-wide={!picture || undefined} onChange={(e) => setValue(e.target.value)} />
          <button type="submit" className="btn" disabled={busy}>{c.tryIt}</button>
        </form>
      )}
      {!solved && step === HINT_STEPS && <p className="board-teacher">{c.askTeacher}</p>}
    </>
  );
}

/** Ödev sorusunun nesneleri: küçük sınıflar sayarak başlasın diye. */
function HomeworkArt({ question, grade }: { question: string; grade: string }) {
  const art = homeworkThings(question, grade);
  if (!art) return null;
  return (
    <span className="homework-art" data-single={(art.rows === 1 && art.groups.length === 1 && art.groups[0][0] === 1) || undefined} aria-hidden="true">
      {Array.from({ length: art.rows }, (_, row) => (
        <span key={row}>{art.groups.map(([count, tone]) => <span key={tone}>{Array.from({ length: count }, (_, i) => <Icon key={i} name={art.thing} tone={tone} />)}</span>)}</span>
      ))}
    </span>
  );
}

type PlanProps = {
  plan: Plan | null;
  /** Çalışma kâğıdı planla aynı anda ama ayrı gelir. */
  sheet: { data: Sheet | null; error: ErrorCode | null };
  onSheet: () => void;
  grade: string;
  error: ErrorCode | null;
  /** Plandan sonra sohbet ilerlediyse yenilenebilir. */
  stale: boolean;
  onRenew: () => void;
  onBack: () => void;
  onSolve: (question: string) => void;
};

/** Çalışma planı: solda durum ve günler, sağda ödev. */
export function PlanPages({ plan, sheet, onSheet, grade, error, stale, onRenew, onBack, onSolve }: PlanProps) {
  const { lang, t } = useLang();
  const p = t.chat.plan;
  const [file, setFile] = useState<"" | "busy" | "failed">("");
  async function download() {
    if (!plan || file === "busy") return;
    setFile("busy");
    try {
      await downloadPlan(plan, sheet.data, grade, lang, t);
      setFile("");
    } catch {
      setFile("failed");
    }
  }

  if (!plan) {
    return (
      <>
        <section className="page page-left">
          <h2 tabIndex={-1} id="plan-title">{error ? p.open : p.loading}</h2>
          {error ? (
            <div className="alert" role="alert"><p>{t.errors[error]}</p><button type="button" className="btn small" onClick={onRenew}>{t.retry}</button></div>
          ) : (
            <><p className="plan-wait" role="status">{p.loadingText}</p><div className="writing" aria-hidden="true"><i /><i /><i /><i /></div></>
          )}
        </section>
        <section className="page page-right"><div className="page-buttons"><button type="button" className="btn quiet" onClick={onBack}>{p.back}</button></div></section>
      </>
    );
  }
  return (
    <>
      <section className="page page-left" aria-labelledby="plan-title">
        <h2 tabIndex={-1} id="plan-title">{plan.title}</h2>
        <ul className="known">
          {plan.known.map((k, i) => <li key={i}><i data-ok={k.ok} aria-hidden="true" /><span><strong>{k.ok ? p.ok : p.notYet}</strong>{k.text}</span></li>)}
        </ul>
        <h3>{p.days}</h3>
        <ol className="days">
          {plan.days.map((d, i) => (
            <li key={i}>
              <div><b>{dayName(d.day, lang, t)}</b><span>{p.minutes(d.minutes)}</span></div>
              <div><i style={{ width: `${Math.min(100, Math.max(8, (d.minutes / Math.max(...plan.days.map((x) => x.minutes))) * 100))}%` }} aria-hidden="true" />{d.task}</div>
            </li>
          ))}
        </ol>
      </section>
      <section className="page page-right" aria-labelledby="plan-homework">
        <h2 id="plan-homework">{p.homework}</h2>
        <ol className="homework">
          {plan.homework.map((h, i) => (
            <li key={i}><p>{h.question}</p><HomeworkArt question={h.question} grade={grade} />{h.tip && <small>{h.tip}</small>}<button type="button" className="btn text" onClick={() => onSolve(h.question)}>{p.solve}</button></li>
          ))}
        </ol>
        <h2 className="sheet-title">{p.sheet}</h2>
        {sheet.data ? <SheetPaper sheet={sheet.data} />
        : sheet.error ? <div className="alert" role="alert"><p>{t.errors[sheet.error]}</p><button type="button" className="btn small" onClick={onSheet}>{t.retry}</button></div>
        : <><p className="plan-wait" role="status">{p.sheetLoading}</p><div className="writing" aria-hidden="true"><i /><i /></div></>}
        <div className="page-buttons">
          <button type="button" className="btn" disabled={file === "busy" || (!sheet.data && !sheet.error)} onClick={download}>{file === "busy" ? p.saving : p.save}</button>
          <button type="button" className="btn quiet" onClick={onBack}>{p.back}</button>
          {stale && <button type="button" className="btn quiet" onClick={onRenew}>{p.renew}</button>}
        </div>
        {file === "failed" && <p className="field-error" role="alert">{p.saveFailed}</p>}
        <p className="page-note">{t.aiNote} <span className="plan-screen">{p.note}</span></p>
      </section>
    </>
  );
}
