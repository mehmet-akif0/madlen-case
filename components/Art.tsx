import type { CSSProperties } from "react";
import type { ArtName } from "@/lib/art";

/** Basılmış çizimler public/cizim içindedir (tools/cizim/bas.mjs üretir). Site, PDF ve PowerPoint aynı dosyayı kullanır. */
export const artFile = (name: string) => `/cizim/${name}.webp`;

/** Bir çizimin içindeki nesne; ortası verilen noktaya gelir. crossed: kalemle üstü çizilmiş, number: sayılmış. */
export function Item({ name, tone = "b", x, y, size, faded, crossed, number, style }: { name: ArtName; tone?: "b" | "r"; x: number; y: number; size: number; faded?: boolean; crossed?: boolean; number?: number; style?: CSSProperties }) {
  return (
    <g className="art" style={{ transform: `translate(${x}px, ${y}px) scale(${size / 48})`, opacity: faded ? 0.28 : 1, ...style }}>
      <image href={artFile(`${name}-${tone}`)} x={-24} y={-24} width={48} height={48} />
      {crossed && <Strike />}
      {number !== undefined && <g transform="translate(9 11)"><circle r={12} fill="#fffdf6" stroke="#15161a" strokeWidth={1.5} /><text className="ink" fontSize={number > 9 ? 14 : 17}>{number}</text></g>}
    </g>
  );
}

const Strike = () => <><path d="M-21 17L21 -17" stroke="#fffdf6" strokeWidth={8} strokeLinecap="round" /><path d="M-21 17L21 -17" stroke="#15161a" strokeWidth={3.8} strokeLinecap="round" /></>;

/** Tek başına duran resim: yazının içinde, şemada, planda. */
export function Icon({ name, tone = "b", crossed, className }: { name: ArtName; tone?: "b" | "r"; crossed?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <image href={artFile(`${name}-${tone}`)} width={48} height={48} />
      {crossed && <g transform="translate(24 24)"><Strike /></g>}
    </svg>
  );
}
