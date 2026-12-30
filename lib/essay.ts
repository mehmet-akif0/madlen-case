import { z } from "zod";

export const ESSAY_GRADES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] as const;
export const ESSAY_LIMITS = { min: 60, text: 8000, task: 400 } as const;
export const CRITERIA = ["argument", "clarity", "structure", "language"] as const;
export type Criterion = (typeof CRITERIA)[number];
export const LEVELS = [1, 2, 3, 4, 5] as const;

export const essayInputSchema = z.object({
  text: z.string().trim().min(ESSAY_LIMITS.min).max(ESSAY_LIMITS.text),
  /** Ödev yönergesi, boş olabilir */
  task: z.string().trim().max(ESSAY_LIMITS.task),
  grade: z.enum(ESSAY_GRADES),
  lang: z.enum(["tr", "en"]),
});
export type EssayInput = z.infer<typeof essayInputSchema>;

const text = (max: number) => z.string().trim().min(1).max(max);
const score = z.object({ reason: text(500), score: z.number().int().min(1).max(5) });
const comment = z.object({
  quote: text(600),
  kind: z.enum(["strength", "improve"]),
  criterion: z.enum(CRITERIA),
  note: text(500),
  /** Cümlenin daha iyi yazılmış örneği; güçlü yerlerde boştur. */
  example: z.string().trim().max(600),
});

export const reportSchema = z.object({
  scores: z.object({ argument: score, clarity: score, structure: score, language: score }),
  comments: z.array(comment).min(1).max(8),
  summary: text(1200),
  /** Bir sonraki dersin konusu olabilecek tek eksik */
  gap: z.object({ topic: text(120), why: text(300) }),
  /** Metinde öğrencinin iyiliğiyle ilgili endişe verici bir ifade var */
  care: z.boolean(),
});
export type Report = z.infer<typeof reportSchema>;
export type Comment = Report["comments"][number];

/** Metin bir öğrenci yazısı değilse rapor yerine durum döner. */
// Beş basamakta model hep ortadakini seçiyordu. On üzerinden düşünür, iki puan bir basamağa çevrilir.
const wide = z.object({ reason: text(500), score: z.number().int().min(1).max(10).transform((n) => Math.ceil(n / 2)) });
// Model bazen aynı yeri iki kez alıntılar; ilki kalır.
const once = z.array(comment).min(1).transform((list) => list.filter((c, i) => list.findIndex((o) => plain(o.quote).out === plain(c.quote).out) === i).slice(0, 8));
const modelReport = reportSchema.extend({ comments: once, scores: z.object({ argument: wide, clarity: wide, structure: wide, language: wide }) });
export const essayReplySchema = z.object({ status: z.enum(["ok", "not_essay"]), report: modelReport.nullable() });

const str = { type: "string" };
const oneOf = (values: readonly string[]) => ({ type: "string", enum: values });
const obj = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
// Gerekçe puandan önce yazılır: model önce düşünür, sonra puan verir.
const scoreJson = obj({ reason: str, score: { type: "integer", enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] } });

export const essayReplyJsonSchema = obj({
  status: oneOf(["ok", "not_essay"]),
  report: {
    anyOf: [
      obj({
        care: { type: "boolean" },
        comments: { type: "array", minItems: 1, maxItems: 7, items: obj({ quote: str, kind: oneOf(["strength", "improve"]), criterion: oneOf(CRITERIA), note: str, example: str }) },
        // Puan yorumlardan sonra gelir: model önce metindeki yerleri görür, sonra puan verir. Ters sırada öğretmen puanlarıyla uyum düştü.
        scores: obj({ argument: scoreJson, clarity: scoreJson, structure: scoreJson, language: scoreJson }),
        summary: str,
        gap: obj({ topic: str, why: str }),
      }),
      { type: "null" },
    ],
  },
});

/** Tırnak, boşluk ve büyük harf farklarını yok sayar; at[i], i. harfin asıl metindeki yeridir. */
function plain(source: string) {
  let out = "";
  const at: number[] = [];
  for (let i = 0; i < source.length; i++) {
    let c = source[i];
    if (/\s/.test(c)) {
      if (out.endsWith(" ")) continue;
      c = " ";
    } else if (/[“”„«»"]/.test(c)) c = '"';
    else if (/[‘’`´]/.test(c)) c = "'";
    else if (/[–—]/.test(c)) c = "-";
    else {
      const low = c.toLocaleLowerCase("tr");
      if (low.length === 1) c = low;
    }
    out += c;
    at.push(i);
  }
  return { out, at };
}

/** Alıntının metindeki yeri. Bulunamazsa null: yorum yine gösterilir, yalnızca metinde işareti olmaz. */
export function locate(essay: string, quote: string): [number, number] | null {
  const page = plain(essay);
  const wanted = plain(quote.trim().replace(/^[“”„«»"'‘’.…\s]+|[“”„«»"'‘’…\s]+$/g, "").replace(/\.{3}$/, "")).out.trim();
  if (wanted.length < 2) return null;
  const letter = /[\p{L}\p{N}]/u;
  for (let i = page.out.indexOf(wanted); i >= 0; i = page.out.indexOf(wanted, i + 1)) {
    const end = i + wanted.length;
    // Kelimenin ortasından başlayan rastlantı sayılmaz.
    if (letter.test(wanted[0]) && i > 0 && letter.test(page.out[i - 1])) continue;
    if (letter.test(wanted[wanted.length - 1]) && end < page.out.length && letter.test(page.out[end])) continue;
    return [page.at[i], page.at[end - 1] + 1];
  }
  return null;
}

export type Placed = Comment & { id: number; range: [number, number] | null; off?: boolean };

/** Yorumları metindeki sıraya dizer ve numaralar; yeri bulunamayanlar sona kalır. */
export function place(essay: string, comments: Comment[]): Placed[] {
  return comments
    .map((c) => ({ ...c, range: locate(essay, c.quote) }))
    .sort((a, b) => (a.range?.[0] ?? Infinity) - (b.range?.[0] ?? Infinity) || 0)
    .map((c, i) => ({ ...c, id: i + 1 }));
}

export type Piece = { text: string; mark: Placed | null; ends: Placed[] };

/** Metni işaretli ve işaretsiz parçalara böler. Üst üste binen işaretlerde parça ilk başlayanındır. */
export function pieces(essay: string, comments: Placed[]): Piece[] {
  const shown = comments.filter((c) => c.range && !c.off);
  const cuts = [...new Set([0, essay.length, ...shown.flatMap((c) => c.range!)])].sort((a, b) => a - b);
  return cuts.slice(1).map((end, i) => ({
    text: essay.slice(cuts[i], end),
    mark: shown.find((c) => c.range![0] <= cuts[i] && c.range![1] >= end) ?? null,
    ends: shown.filter((c) => c.range![1] === end),
  }));
}

export const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
