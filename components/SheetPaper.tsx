"use client";

import { useEffect, useState } from "react";
import type { Sheet } from "@/lib/sheet";
import { SHEET, SHEET_FACES, drawSheet, type Page } from "@/lib/sheet-draw";
import { artFile } from "./Art";

/** Çalışma kâğıdının ekrandaki hâli. PDF ile aynı çizim listesinden gelir. */
export function SheetPaper({ sheet }: { sheet: Sheet }) {
  const [pages, setPages] = useState<Page[]>([]);
  const faces = SHEET_FACES[sheet.tier];
  useEffect(() => {
    let on = true;
    // Satırlar yazı tipinin gerçek genişliğine göre bölünür, bu yüzden önce yazı tipi beklenir.
    Promise.allSettled(Object.values(SHEET_FACES[sheet.tier]).map((f) => document.fonts.load(`${f.weight} 20px "${f.family}"`, "ağış"))).then(() => {
      if (!on) return;
      const pen = document.createElement("canvas").getContext("2d")!;
      setPages(drawSheet(sheet, (text, face, size) => {
        const f = SHEET_FACES[sheet.tier][face];
        pen.font = `${f.weight} 100px "${f.family}"`;
        return (pen.measureText(text).width * size) / 100;
      }));
    });
    return () => { on = false; };
  }, [sheet]);
  if (!pages.length) return <div className="sheet-paper" aria-hidden="true" />;
  return pages.map((ops, n) => (
    <svg key={n} className="sheet-paper" viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} lang={sheet.lang}>
      {ops.map((o, i) =>
        o.k === "text" ? <text key={i} x={o.x} y={o.y} fill={o.fill} fontFamily={`"${faces[o.face].family}"`} fontWeight={faces[o.face].weight} fontSize={o.size}>{o.s}</text>
        : o.k === "img" ? <image key={i} href={artFile(o.name)} x={o.x} y={o.y} width={o.w} height={o.h} preserveAspectRatio="none" />
        : <path key={i} d={o.d} fill={o.fill ?? "none"} stroke={o.stroke} strokeWidth={o.w} strokeDasharray={o.dash?.join(" ")} />)}
    </svg>
  ));
}
