"use client";

import type { CSSProperties, ReactNode } from "react";
import { HOLDER_ROOM } from "@/lib/art";
import { firstPart, lcm, lineMove, solve, thingOf, type Picture } from "@/lib/picture";
import { Item, artFile } from "./Art";

const W = 540;
const RED = "#e2401f";
const BLUE = "#2148c7";
const YELLOW = "#f3c11b";
const COCOA = "#6b3f22";
const BERRY = "#b8405a";
type Of<T extends Picture["type"]> = Extract<Picture, { type: T }>;
type Props<T extends Picture["type"]> = { p: Of<T>; step: number; solved: boolean };

const box = (x: number, y: number, width: number, height: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)`, width, height });
const at = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` });

function Label({ x, y, size, dark, hide, children }: { x: number; y: number; size: number; dark?: boolean; hide?: boolean; children: ReactNode }) {
  return <text className={dark ? "ink" : undefined} style={{ ...at(x, y), fontSize: size, opacity: hide ? 0 : 1 }}>{children}</text>;
}

/** Aynı uzunluktaki iki sıra parça: a·x + b = c */
function Bars({ p, step, solved }: Props<"bars">) {
  const H = 100;
  const Y = 142;
  const extra = p.b ? Math.min(W - 44 * p.a, Math.max(44, (Math.abs(p.b) / Math.max(p.c, p.c - p.b)) * W)) : 0;
  const each = (p.b > 0 ? W - extra : W) / p.a;
  const answer = solve(p)!;
  const value = answer[1] === 1 ? String(answer[0]) : `${answer[0]}/${answer[1]}`;
  const cut = (step > 2 && p.a > 1) || solved;
  const blue = p.b > 0 ? (step > 1 ? W - extra : W) : p.b < 0 && !cut ? W - extra : W;
  const size = Math.min(50, each * 0.42);
  const parts = Array.from({ length: p.a }, (_, i) => i);
  const twin = p.a === 1 && step > 2 && !solved;
  return (
    <svg preserveAspectRatio="xMinYMid meet" viewBox={`-4 -4 ${W + 8} ${Y + H + 8}`}>
      {p.b !== 0 && <rect className="gap" data-hot={(p.b < 0 && step === 1) || undefined} style={{ ...box(W - extra + 3, p.b > 0 ? 3 : Y + 3, extra - 6, H - 6), opacity: p.b > 0 ? +(step > 1) : 1 }} />}
      {p.b > 0 && <rect className="gap" style={{ ...box(W - extra + 3, Y + 3, extra - 6, H - 6), opacity: +(step > 1) }} />}
      {parts.map((i) => (
        <g key={i} style={{ opacity: step === 1 && p.b !== 0 ? 0.3 : 1 }}>
          <rect data-hot={(step === 1 && p.b === 0) || twin || undefined} style={box(i * each + 2, 0, each - 4, H)} fill={RED} />
          <Label x={(i + 0.5) * each} y={H / 2} size={size}>{solved ? value : "x"}</Label>
        </g>
      ))}
      {p.b > 0 && (
        <g style={step > 1 ? { transform: "translate(40px, -150px) rotate(9deg)", opacity: 0 } : undefined}>
          <rect data-hot={step === 1 || undefined} style={box(W - extra + 2, 0, extra - 4, H)} fill={YELLOW} />
          <Label x={W - extra / 2} y={H / 2} size={Math.min(44, extra * 0.45)} dark>{p.b}</Label>
        </g>
      )}
      <g style={{ opacity: step === 1 && p.b !== 0 ? 0.3 : 1 }}>
        <rect data-hot={twin || undefined} style={box(2, Y, blue - 4, H)} fill={BLUE} />
        <Label x={blue / 2} y={Y + H / 2} size={Math.min(48, blue / (p.b > 0 && step > 1 ? 3.6 : 2))} hide={cut}>{p.b > 0 && step > 1 ? `${p.c} − ${p.b}` : p.c}</Label>
        {cut && parts.map((i) => <Label key={i} x={(i + 0.5) * each} y={Y + H / 2} size={size}>{solved ? value : "?"}</Label>)}
      </g>
      {p.b < 0 && (
        <g style={step > 1 && !cut ? undefined : { transform: "translateY(60px)", opacity: 0 }}>
          <rect style={box(W - extra + 2, Y, extra - 4, H)} fill={YELLOW} />
          <Label x={W - extra / 2} y={Y + H / 2} size={Math.min(44, extra * 0.45)} dark>{-p.b}</Label>
        </g>
      )}
      {parts.slice(1).map((i) => <line key={i} className={cut ? "slit" : "dash"} x1={i * each} x2={i * each} y1={Y - 4} y2={Y + H + 4} style={{ opacity: cut || (p.b === 0 && step > 1) ? 1 : 0 }} />)}
    </svg>
  );
}

function Dots({ p, step, solved }: Props<"dots">) {
  const total = p.op === "+" ? p.a + p.b : p.a;
  const cols = total > 15 ? 10 : 5;
  const cell = W / cols;
  const size = Math.min(cell * 0.9, 88);
  const thing = thingOf(p);
  const rowHeight = Math.min(cell, 96);
  const big = Math.max(p.a, p.b);
  const gone = p.op === "-" ? [0, 0, firstPart(p), p.b][step] : 0;
  return (
    <svg preserveAspectRatio="xMinYMid meet" viewBox={`0 0 ${W} ${Math.ceil(total / cols) * rowHeight}`}>
      {Array.from({ length: total }, (_, i) => {
        const x = ((i % cols) + 0.5) * cell;
        const y = (Math.floor(i / cols) + 0.5) * rowHeight;
        if (p.op === "+") {
          const inBig = i < big;
          const first = inBig === p.a >= p.b;
          return <Item key={i} name={thing} tone={first ? "b" : "r"} x={x} y={y} size={size} faded={!inBig && (step === 1 || step === 2) && !solved} number={solved || (inBig && step > 1) ? i + 1 : undefined} />;
        }
        const taken = i >= p.a - p.b;
        const left = i >= p.a - gone;
        return (
          <g key={i}>
            <circle className="gap" cx={x} cy={y} r={size * 0.42} style={{ opacity: +left }} />
            <g style={left ? { transform: "translate(180px, 60px)", opacity: 0 } : undefined}>
              <Item name={thing} x={x} y={y} size={size} crossed={taken && step > 0} number={solved && !left ? i + 1 : undefined} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function Rows({ p, step, solved }: Props<"groups">) {
  // Beşten büyükse 5'li tablodan yararlanılır, değilse satırlar ikiye ayrılır.
  const byCols = p.b > 5;
  const cutAt = byCols ? 5 : p.a > 5 ? 5 : Math.ceil(p.a / 2);
  const cell = Math.min((byCols ? W : W - 130) / p.b, 330 / p.a, 82);
  const height = p.a * cell + (byCols ? 52 : 8);
  const width = p.b * cell;
  const shift = step > 1 ? 14 : 0;
  const labels = byCols
    ? [[(cutAt / 2) * cell, p.a * cell + 28, `${p.a} × ${cutAt}`], [((cutAt + p.b) / 2) * cell + shift, p.a * cell + 28, `${p.a} × ${p.b - cutAt}`]] as const
    : [[width + 70, (cutAt / 2) * cell, `${cutAt} × ${p.b}`], [width + 70, ((cutAt + p.a) / 2) * cell + shift, `${p.a - cutAt} × ${p.b}`]] as const;
  return (
    <svg preserveAspectRatio="xMinYMid meet" viewBox={`0 0 ${W} ${height + 16}`}>
      {Array.from({ length: p.a * p.b }, (_, i) => {
        const row = Math.floor(i / p.b);
        const col = i % p.b;
        const second = (byCols ? col : row) >= cutAt;
        return (
          <Item
            key={i} name={thingOf(p)} tone={second && step > 1 ? "r" : "b"} size={cell * 0.92} faded={step === 1 && row > 0}
            x={(col + 0.5) * cell + (byCols && second ? shift : 0)} y={(row + 0.5) * cell + (!byCols && second ? shift : 0)}
          />
        );
      })}
      {step === 1 && !byCols && <Label x={width + 40} y={cell / 2} size={30} dark>{p.b}</Label>}
      {labels.map(([x, y, label]) => <Label key={`${x}-${y}`} x={x} y={y} size={28} dark hide={step < 3 && !solved}>{label}</Label>)}
    </svg>
  );
}

function Share({ p, step, solved }: Props<"groups">) {
  const each = p.a / p.b;
  const cols = p.b > 5 ? Math.ceil(p.b / 2) : p.b;
  const cw = W / cols;
  // Önce ortada duran nesneler
  const heap = p.a > 48 ? 27 : 41.5;
  const inRow = Math.floor(W / heap);
  const loose = Math.ceil(p.a / inRow) * heap + 10;
  const friend = p.holder === "friend";
  const holder = !p.holder || p.holder === "friend" ? "plate" : p.holder;
  const side = Math.min(cw - 10, 142);
  const head = friend ? side * 0.5 : 0;
  const tall = side + head + 12;
  const room = HOLDER_ROOM[holder].map((v) => (v / 100) * side);
  // Kabın içine en büyük sığan dizilim
  const k = Array.from({ length: each }, (_, i) => i + 1).reduce((best, n) => (fit(n) > fit(best) + 0.01 ? n : best), 1);
  function fit(n: number) { return Math.min(room[2] / n, room[3] / Math.ceil(each / n)); }
  const size = Math.min(fit(k), side * 0.36);
  const lines = Math.ceil(each / k);
  const dealt = solved ? p.a : p.b * [0, 1, Math.ceil(each / 2), each][step];
  const corner = (i: number) => [(i % cols) * cw + (cw - side) / 2, loose + Math.floor(i / cols) * tall + head];
  return (
    <svg preserveAspectRatio="xMinYMid meet" viewBox={`0 0 ${W} ${loose + Math.ceil(p.b / cols) * tall}`}>
      {Array.from({ length: p.b }, (_, i) => {
        const [x, y] = corner(i);
        return (
          <g key={i}>
            {friend && <Item name="person" tone={i % 2 ? "r" : "b"} x={x + side / 2} y={y - head * 0.36} size={head * 1.25} />}
            <image className="art" href={artFile(`kap-${holder}`)} x={x} y={y} width={side} height={side} />
          </g>
        );
      })}
      {Array.from({ length: p.a }, (_, i) => {
        const cup = i % p.b;
        const slot = Math.floor(i / p.b);
        const [x, y] = corner(cup);
        const inLine = Math.floor(slot / k) === lines - 1 ? each - k * (lines - 1) : k;
        const place = i < dealt
          ? { x: x + room[0] + room[2] / 2 + ((slot % k) - (inLine - 1) / 2) * size, y: y + room[1] + room[3] / 2 + (Math.floor(slot / k) - (lines - 1) / 2) * size, size: size * 0.94 }
          : { x: (((i - dealt) % inRow) + 0.5) * heap, y: loose - 10 - (Math.floor((p.a - 1 - dealt) / inRow) - Math.floor((i - dealt) / inRow) + 0.5) * heap, size: heap * 0.94 };
        return <Item key={i} name={thingOf(p)} {...place} number={solved && cup === 0 ? slot + 1 : undefined} />;
      })}
    </svg>
  );
}

function Fractions({ p, step }: Props<"fraction">) {
  const H = 92;
  const Y = 128;
  const alike = p.d1 === p.d2;
  const choc = p.look === "chocolate";
  const all = lcm(p.d1, p.d2);
  const joined = alike && step > 2 && p.op === "+" && p.n1 + p.n2 <= p.d1;
  const crossed = alike && step > 2 && p.op === "-";
  const row = (n: number, d: number, y: number, color: string) => {
    const pieces = !alike && step > 1 ? all : d;
    const on = (n * pieces) / d;
    const w = W / pieces;
    const move = joined && y > 0;
    return (
      <g>
        <rect className="cup" x={0} y={y} width={W} height={H} />
        <g style={{ ...(move ? at(p.n1 * w, -Y) : at(0, 0)), opacity: crossed && y > 0 ? 0.28 : 1 }}>
          <rect x={0} y={y} width={on * w} height={H} fill={color} />
          {choc && Array.from({ length: on }, (_, i) => {
            const m = Math.min(9, w * 0.16);
            const [l, r, t, b] = [i * w + m, (i + 1) * w - m, y + m, y + H - m];
            return <g key={i}><path d={`M${i * w} ${y}H${(i + 1) * w}L${r} ${t}H${l}V${b}L${i * w} ${y + H}Z`} fill="#fff" opacity={0.24} /><path d={`M${(i + 1) * w} ${y}V${y + H}H${i * w}L${l} ${b}H${r}V${t}Z`} fill="#000" opacity={0.24} /></g>;
          })}
          {Array.from({ length: on - 1 }, (_, i) => <line key={i} className="slit thin" x1={(i + 1) * w} x2={(i + 1) * w} y1={y} y2={y + H} />)}
          {alike && step === 2 && Array.from({ length: on }, (_, i) => <Label key={i} x={(i + 0.5) * w} y={y + H / 2} size={Math.min(26, w * 0.4)}>1/{d}</Label>)}
          {!(alike && step >= 2) && step !== 2 && on > 1 && <rect x={(on * w) / 2 - 34} y={y + H / 2 - 24} width={68} height={48} fill={color} />}
          {!(alike && step >= 2) && step !== 2 && <Label x={(on * w) / 2} y={y + H / 2} size={Math.min(40, on * w * 0.38)}>{on}/{pieces}</Label>}
        </g>
        {Array.from({ length: pieces - 1 }, (_, i) => i + 1).filter((i) => i >= on).map((i) => <line key={i} className="grid" x1={i * w} x2={i * w} y1={y} y2={y + H} />)}
        {step === 1 && <rect className="ring" x={0} y={y} width={w} height={H} />}
        {crossed && y === 0 && Array.from({ length: p.n2 }, (_, i) => p.n1 - 1 - i).map((i) => <path key={i} className="cross" d={`M${i * w + w * 0.2} ${H * 0.2}L${(i + 0.8) * w} ${H * 0.8}M${(i + 0.8) * w} ${H * 0.2}L${i * w + w * 0.2} ${H * 0.8}`} />)}
      </g>
    );
  };
  return <svg preserveAspectRatio="xMinYMid meet" viewBox={`-4 -4 ${W + 8} ${Y + H + 8}`}>{row(p.n1, p.d1, 0, choc ? COCOA : BLUE)}{row(p.n2, p.d2, Y, choc ? BERRY : RED)}</svg>;
}

function NumberLine({ p, step, solved }: Props<"line">) {
  const move = lineMove(p);
  const end = p.a + move;
  const lo = Math.min(0, p.a, end) - 1;
  const hi = Math.max(0, p.a, end) + 1;
  const u = W / (hi - lo + 1);
  const x = (v: number) => (v - lo + 0.5) * u;
  const dir = Math.sign(move);
  const jumps = [0, 0, Math.ceil(Math.abs(move) / 2), Math.abs(move)][step];
  const every = hi - lo > 13 ? 5 : 1;
  const Y = 130;
  return (
    <svg preserveAspectRatio="xMinYMid meet" viewBox={`0 0 ${W} 190`}>
      <line className="axis" x1={0} x2={W} y1={Y} y2={Y} />
      {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((v) => {
        const landed = v === end && step > 2;
        const named = landed || v === p.a || v === 0 || (v % every === 0 && (every === 1 || Math.abs(v - p.a) > 1));
        return (
          <g key={v}>
            <line className="axis" x1={x(v)} x2={x(v)} y1={Y - (v === 0 ? 14 : 8)} y2={Y + (v === 0 ? 14 : 8)} />
            {named && <Label x={x(v)} y={Y + 36} size={Math.min(26, Math.max(18, u * 0.55))} dark>{landed && !solved ? "?" : v}</Label>}
          </g>
        );
      })}
      {Array.from({ length: jumps }, (_, i) => p.a + dir * i).map((v) => <path key={v} className="jump" d={`M${x(v)} ${Y - 14}Q${x(v + dir / 2)} ${Y - 14 - Math.min(46, u * 1.4)} ${x(v + dir)} ${Y - 14}`} />)}
      <path className="jump" style={{ opacity: step > 0 ? 1 : 0 }} d={`M${x(p.a)} 40h${dir * 74}m${-dir * 16} -13l${dir * 16} 13l${-dir * 16} 13`} />
      <circle cx={x(p.a)} cy={Y} r={13} fill={BLUE} />
      {step > 2 && <circle className="gap" cx={x(end)} cy={Y} r={13} />}
      {p.look === "frog" && <Item name="frog" x={x(p.a + dir * jumps)} y={Y - 32} size={44} />}
    </svg>
  );
}

/** Sorunun çizimi. step 0 sorunun kendisi, 1-3 ipuçları; aynı parçalar yer değiştirir. */
export function HintPicture({ picture: p, step: given, solved, label }: { picture: Exclude<Picture, { type: "chain" }>; step: number; solved: boolean; label: string }) {
  const step = solved ? 3 : given;
  return (
    <div className="hint-picture" role="img" aria-label={label} data-type={p.type}>
      {p.type === "bars" && <Bars p={p} step={step} solved={solved} />}
      {p.type === "dots" && <Dots p={p} step={step} solved={solved} />}
      {p.type === "groups" && (p.op === "×" ? <Rows p={p} step={step} solved={solved} /> : <Share p={p} step={step} solved={solved} />)}
      {p.type === "fraction" && <Fractions p={p} step={step} solved={solved} />}
      {p.type === "line" && <NumberLine p={p} step={step} solved={solved} />}
    </div>
  );
}
