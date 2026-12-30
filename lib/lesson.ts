import { withIcons } from "./icon-match";
import { LEVHA, type Chart } from "./levha";
import { z } from "zod";
import { WORLDS } from "./slides/worlds";

export const GRADES = ["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] as const;
export const DURATIONS = [20, 30, 40, 60, 80] as const;
export const LIMITS = { topic: 220, subject: 80 } as const;

export const lessonInputSchema = z.object({
  topic: z.string().trim().min(2).max(LIMITS.topic),
  /** Konu müfredattan seçildiyse temanın numarası */
  unit: z.string().regex(/^\d{1,6}$/).nullable(),
  grade: z.enum(GRADES),
  subject: z.string().trim().max(LIMITS.subject),
  duration: z.number().refine((n) => (DURATIONS as readonly number[]).includes(n)),
  lang: z.enum(["tr", "en"]),
});
export type LessonInput = z.infer<typeof lessonInputSchema>;

const text = (max: number) => z.string().trim().min(1).max(max);

/** Slayttaki sade şema. parts türünde ilk öğe ortadaki bütündür. */
export const FIGURES = ["cycle", "steps", "timeline", "compare", "parts", "big"] as const;
/** Öğrenciyi işin içine katan tek satırlık çağrı. */
export const SPARKS = ["predict", "try", "discuss", "spot", "recall", "connect"] as const;

const MIN_ITEMS = { cycle: 3, steps: 2, timeline: 2, compare: 2, parts: 3, big: 1 };
export const figureSchema = z
  .object({ kind: z.enum(FIGURES), items: z.array(z.object({ label: text(80), note: z.string().trim().max(200) })).min(1).max(5) })
  .refine((f) => f.items.length >= MIN_ITEMS[f.kind])
  .transform((f) => ({ ...f, items: withIcons(f.items) }));
/** chart: elle hazırlanmış levha. Konu uyuyorsa sunucu ikinci slayta asar, öğelerin yazıları levhanın etiketleridir. */
export type Figure = Omit<z.infer<typeof figureSchema>, "kind"> & { kind: (typeof FIGURES)[number] | "chart"; chart?: Chart };
/** Levhanın asıldığı slayt (0'dan sayılır) */
export const CHART_SLIDE = 1;
export const chartFigure = (chart: Chart, lang: "tr" | "en"): Figure => ({ kind: "chart", chart, items: LEVHA[chart].labels.map((l) => ({ label: l[lang], note: "", icon: "" })) });

export const slideSchema = z.object({
  title: text(200),
  bullets: z.array(text(500)).min(2).max(6),
  visual: text(700),
  // Şema bozuk gelirse bütün ders atılmaz, slayt şemasız gösterilir.
  figure: figureSchema.nullable().catch(null),
  // Tür adı kutunun başlığında yazar; model onu cümlenin başında yinelerse atılır.
  spark: z.object({ kind: z.enum(SPARKS), text: text(300).transform((v) => v.replace(/^(tahmin et|dene|eşinle konuş|bul|hatırla|hayatınla bağla|predict|try it|try|discuss|spot it|spot|recall|connect)\s*:\s*/i, "")) }),
});
export type Slide = Omit<z.infer<typeof slideSchema>, "figure"> & { figure: Figure | null };

export const conceptSchema = z.object({ idea: text(160), world: z.enum(WORLDS) });
export type Concept = z.infer<typeof conceptSchema>;

export const lessonSchema = z.object({
  title: text(200),
  concept: conceptSchema,
  objectives: z.array(text(400)).min(2).max(5),
  keyConcepts: z.array(z.object({ term: text(120), meaning: text(500) })).min(2).max(7),
  flow: z.array(z.object({ phase: text(120), minutes: z.number().int().min(1).max(80), activity: text(700) })).min(3).max(6),
  slides: z.array(slideSchema).length(5),
  questions: z.array(text(500)).min(2).max(3),
});
/** curriculum: sunucunun resmî listeden eklediği tema ve kazanımlar. Elle yazılan konularda boştur. */
export type Lesson = Omit<z.infer<typeof lessonSchema>, "slides"> & { slides: Slide[] } & { curriculum: { unit: string; outcomes: string[]; url: string } | null };

/** Model konuyu anlamadıysa veya konu sınıfa uygun değilse plan yerine durum döner. */
export const lessonReplySchema = z.object({
  status: z.enum(["ok", "unclear", "unsuitable"]),
  lesson: lessonSchema.nullable(),
  outcomes: z.array(z.number().int()).max(40),
});

/** Tek slayt yenilenirken modele giden bağlam. Metinler öğretmence düzenlenmiş olabilir. */
export const slideRequestSchema = z.object({
  input: lessonInputSchema,
  lessonTitle: z.string().max(400),
  concept: z.object({ idea: z.string().max(400), world: z.enum(WORLDS) }),
  slides: z
    .array(z.object({ title: z.string().max(600), bullets: z.array(z.string().max(1200)).max(12), visual: z.string().max(1500), spark: z.object({ kind: z.enum(SPARKS), text: z.string().max(900) }) }))
    .length(5),
  index: z.number().int().min(0).max(4),
});
export type SlideRequest = z.infer<typeof slideRequestSchema>;

/** Etkinlik sürelerinin toplamını ders süresine eşitler (model toplamada yanılabilir). */
export function fitMinutes<T extends Pick<Lesson, "flow">>(lesson: T, duration: number): T {
  const flow = lesson.flow.map((step) => ({ ...step }));
  let diff = duration - flow.reduce((sum, s) => sum + s.minutes, 0);
  while (diff !== 0) {
    const longest = flow.reduce((a, b) => (b.minutes > a.minutes ? b : a));
    const step = diff > 0 ? diff : Math.max(diff, -Math.max(1, Math.floor(longest.minutes / 4)));
    if (longest.minutes + step < 1) break;
    longest.minutes += step;
    diff -= step;
  }
  return { ...lesson, flow };
}

const str = { type: "string" };
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const arr = (items: unknown, minItems: number, maxItems: number) => ({ type: "array", items, minItems, maxItems });

const oneOf = (values: readonly string[]) => ({ type: "string", enum: values });

export const slideJsonSchema = obj({
  title: str,
  bullets: arr(str, 2, 4),
  visual: str,
  figure: { anyOf: [obj({ kind: oneOf(FIGURES), items: arr(obj({ label: str, note: str }), 1, 5) }), { type: "null" }] },
  spark: obj({ kind: oneOf(SPARKS), text: str }),
});

const lessonJsonSchema = obj({
  title: str,
  concept: obj({ idea: str, world: oneOf(WORLDS) }),
  objectives: arr(str, 3, 4),
  keyConcepts: arr(obj({ term: str, meaning: str }), 3, 6),
  flow: arr(obj({ phase: str, minutes: { type: "integer" }, activity: str }), 3, 5),
  slides: arr(slideJsonSchema, 5, 5),
  questions: arr(str, 2, 3),
});

export const lessonReplyJsonSchema = obj({
  status: { type: "string", enum: ["ok", "unclear", "unsuitable"] },
  outcomes: { type: "array", items: { type: "integer" } },
  lesson: { anyOf: [lessonJsonSchema, { type: "null" }] },
});
