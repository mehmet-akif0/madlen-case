import { withIcons } from "./icon-match";
import { z } from "zod";
import { ART } from "./art";
import type { Chart } from "./levha";

/** Çalışma kâğıdının üç kalıbı: 1-4, 5-8 ve 9-12. sınıf. */
export const TIERS = ["ilk", "orta", "lise"] as const;
export type Tier = (typeof TIERS)[number];
export const tierOf = (grade: string): Tier => (grade === "K" || Number(grade) <= 4 ? "ilk" : Number(grade) <= 8 ? "orta" : "lise");

const line = (max: number) => z.string().trim().min(1).max(max);
/** Çizim adı; listede olmayan ad resimsiz gösterilir. */
export const SHEET_ICONS = [...Object.keys(ART), "eggs"];
const icon = z.string().transform((v) => (SHEET_ICONS.includes(v) ? v : "")).catch("");
const pic = z.object({ label: line(40), icon });
const low = (s: string) => s.toLocaleLowerCase("tr");
/** Boşluk doldurma: her cümlede tek "___". Cevabı kutuda olmayan ya da cümlede zaten yazan satır atılır; cevaplar kâğıda geçmez. */
const fill = z.object({ words: z.array(line(30)).min(2).max(6), lines: z.array(z.object({ text: line(150), answer: line(30) })).min(2).max(5) })
  .transform((f) => ({
    words: [...new Set(f.words)],
    lines: f.lines.map((l) => ({ ...l, text: l.text.replace(/_{2,}/g, "___") }))
      .filter((l) => l.text.split("___").length === 2 && f.words.some((w) => low(w) === low(l.answer)) && !low(l.text).split(/[^\p{L}\d]+/u).includes(low(l.answer)))
      .map((l) => l.text),
  }))
  .refine((f) => f.lines.length >= 2 && f.words.length >= f.lines.length);

const ilk = z.object({
  tier: z.literal("ilk"),
  order: z.object({ items: z.array(pic).min(3).max(4).transform(withIcons) }).nullable().catch(null),
  pick: z.object({ question: line(110), options: z.array(pic).length(3).transform(withIcons), answer: line(40) })
    .refine((p) => p.options.filter((o) => low(o.label) === low(p.answer)).length === 1)
    .transform(({ question, options }) => ({ question, options })),
  match: z.array(z.object({ label: line(30), icon, text: line(45) })).length(3)
    .refine((m) => new Set(m.map((x) => low(x.text))).size === 3 && new Set(m.map((x) => low(x.label))).size === 3)
    .transform(withIcons),
  fill,
  draw: line(100),
});
const orta = z.object({
  tier: z.literal("orta"),
  icons: z.array(icon).max(2).transform((list) => [...new Set(list.filter(Boolean))]),
  fill,
  table: z.object({ columns: z.array(line(45)).min(3).max(4), example: z.array(line(45)).min(3).max(4), rows: z.array(line(30)).min(2).max(3) })
    .refine((t) => t.example.length === t.columns.length),
  life: line(280),
  deep: line(220),
  self: z.array(line(90)).length(3),
});
const lise = z.object({
  tier: z.literal("lise"),
  summary: z.array(z.object({ term: line(34), text: line(150) })).length(3),
  fill,
  explain: line(190),
  check: z.array(z.object({ text: line(130), isTrue: z.boolean() })).length(3)
    .refine((c) => c.some((x) => x.isTrue) && c.some((x) => !x.isTrue)).transform((c) => c.map((x) => x.text)),
  data: z.object({ text: line(280), a: line(130), b: line(130) }),
  claim: line(130),
  quiz: z.array(z.object({ question: line(140), answer: line(300) })).length(3).transform((q) => q.map((x) => x.question)),
});
const title = { title: line(50) };
/** Yapay zekânın doldurduğu kısım. Levhayı sunucu konuya bakarak ekler. */
export const sheetReply = { ilk: ilk.extend(title), orta: orta.extend(title), lise: lise.extend(title) };
export type SheetReply = z.infer<(typeof sheetReply)[Tier]>;
export type Sheet = SheetReply & SheetExtra;
type SheetExtra = { chart: Chart | null; lang: "tr" | "en" };
export type SheetOf<T extends Tier> = Extract<SheetReply, { tier: T }> & SheetExtra;
