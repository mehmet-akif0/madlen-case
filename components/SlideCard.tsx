"use client";

import { useMemo, type CSSProperties } from "react";
import { useLang } from "@/lib/i18n";
import type { Figure, Slide } from "@/lib/lesson";
import type { Tier } from "@/lib/sheet";
import { FIGURE, layoutFigure } from "@/lib/slides/figure";
import { backdropUrl, INK, motifFile, PALETTES, roleOf, type World } from "@/lib/slides/worlds";
import { artFile } from "./Art";
import { Editable } from "./Editable";

type Props = { slide: Slide; index: number; world: World; tier: Tier; busy: boolean; onChange: (slide: Slide) => void };

/** Slaytın sınıfta görüneceği hâli. Her yazı yerinde düzenlenir. */
export function SlideCard({ slide: s, index, world, tier, busy, onChange }: Props) {
  const { t } = useLang();
  const l = t.lesson;
  const role = roleOf(index);
  const filled = role !== "inner";
  const c = PALETTES[world];
  const name = (part: string) => `${l.slideN(index + 1)}, ${part}`;
  const image = useMemo(() => backdropUrl(world, role), [world, role]);
  const style = {
    "--deck-bg": filled ? c.main : c.bg,
    "--deck-ink": filled ? "#ffffff" : INK,
    "--deck-title": filled ? "#ffffff" : c.main,
    "--deck-dot": filled ? c.pop : c.main,
    "--spark-bg": filled ? c.pop : c.main,
    "--spark-ink": filled ? INK : "#ffffff",
    "--deck-image": image,
    "--deck-motif": `url("${motifFile(world, role)}")`,
  } as CSSProperties;

  return (
    <div className="deck" data-tier={tier} data-role={role} data-figure={!!s.figure && role !== "cover"} style={style}>
      <Editable className="deck-title" disabled={busy} value={s.title} label={name(l.slideTitle)} onChange={(title) => onChange({ ...s, title })} />
      <div className="deck-main">
        <ul className="deck-bullets">
          {s.bullets.map((b, n) => (
            <li key={n}>
              <Editable disabled={busy} value={b} label={name(l.bulletN(n + 1))} onChange={(v) => onChange({ ...s, bullets: s.bullets.map((x, i) => (i === n ? v : x)) })} />
            </li>
          ))}
        </ul>
        {s.figure && role !== "cover" && (
          <FigureView figure={s.figure} world={world} busy={busy} label={name(l.figure)} onChange={(figure) => onChange({ ...s, figure })} />
        )}
      </div>
      <div className="deck-spark">
        <strong>{l.sparks[s.spark.kind]}</strong>
        <Editable disabled={busy} value={s.spark.text} label={name(l.sparks[s.spark.kind])} onChange={(text) => onChange({ ...s, spark: { ...s.spark, text } })} />
      </div>
    </div>
  );
}

type FigureProps = { figure: Figure; world: World; busy: boolean; label: string; onChange: (figure: Figure) => void };

function FigureView({ figure, world, busy, label, onChange }: FigureProps) {
  const { nodes, edges, pictures, stroke } = layoutFigure(figure, PALETTES[world]);
  const { w, h } = FIGURE;
  const edit = (i: number, part: "label" | "note") => (value: string) =>
    onChange({ ...figure, items: figure.items.map((item, n) => (n === i ? { ...item, [part]: value } : item)) });

  return (
    <div className="figure-scroll">
    <div className="figure" role="group" aria-label={label}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        {figure.kind === "chart" && pictures.map((p) => <image key={p.name} href={artFile(p.name)} x={p.x} y={p.y} width={p.w} height={p.h} preserveAspectRatio="none" />)}
        {edges.map((e, i) => {
          const angle = (Math.atan2(e.y2 - e.y1, e.x2 - e.x1) * 180) / Math.PI;
          return (
            <g key={i} stroke={stroke} strokeWidth={0.045} strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d={`M${e.x1} ${e.y1}L${e.x2} ${e.y2}`} />
              {e.arrow && <path d="M-.13-.09L0 0L-.13.09" transform={`translate(${e.x2} ${e.y2}) rotate(${angle})`} />}
            </g>
          );
        })}
      </svg>
      {nodes.map((n, i) => (
        <div
          key={i} className="node" data-shape={n.shape} data-align={n.align}
          style={{ left: `${(n.x / w) * 100}%`, top: `${(n.y / h) * 100}%`, width: `${(n.w / w) * 100}%`, height: `${(n.h / h) * 100}%`, background: n.fill, color: n.color, "--pt": n.size, "--note": n.noteSize ?? 14 } as CSSProperties}
        >
          {n.item === undefined ? (
            <b aria-hidden="true">{n.text}</b>
          ) : (
            <>
              <Editable className="node-label" disabled={busy} value={figure.items[n.item].label} label={`${label} ${n.item + 1}`} onChange={edit(n.item, "label")} />
              {n.note && figure.items[n.item].note && (
                <Editable className="node-note" disabled={busy} value={figure.items[n.item].note} label={`${label} ${n.item + 1}, ${figure.items[n.item].label}`} onChange={edit(n.item, "note")} />
              )}
            </>
          )}
        </div>
      ))}
      {figure.kind !== "chart" && pictures.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={p.name} src={artFile(p.name)} alt="" style={{ left: `${(p.x / w) * 100}%`, top: `${(p.y / h) * 100}%`, width: `${(p.w / w) * 100}%`, height: `${(p.h / h) * 100}%` }} />
      ))}
    </div>
    </div>
  );
}
