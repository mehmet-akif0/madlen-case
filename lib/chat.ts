import { z } from "zod";
import { GRADES, LIMITS } from "./lesson";
import { pictureSchema, type Picture } from "./picture";

/** Okul öncesi yok: o yaştaki çocuk yazışarak soru soramaz. */
export const CHAT_GRADES = GRADES.filter((g) => g !== "K") as Exclude<(typeof GRADES)[number], "K">[];
export const CHAT_LIMITS = { message: 600, reply: 4000, history: 16, question: 300, row: 90 } as const;
export const HINT_STEPS = 3;

/**
 * explain: bilgi sorusuna açıklama. open: öğrencinin getirdiği alıştırma. ask: öğrenciye sorulan alıştırma.
 * hint: ipucu. good: doğru ara adım. wrong / right: denemeye dönüt. back: derse dönüş. care: kaygı verici bir şey.
 */
export const REPLY_KINDS = ["explain", "open", "ask", "hint", "good", "wrong", "right", "back", "care"] as const;
export type ReplyKind = (typeof REPLY_KINDS)[number];

/** Sol sayfanın o andaki hâli. Her cevap kendi hâlini taşır, sunucu hiçbir şey saklamaz. */
const boardSchema = z.object({
  topic: z.string().max(LIMITS.topic),
  /** Üzerinde çalışılan alıştırma; açıklama sohbetinde boş */
  question: z.string().max(CHAT_LIMITS.question),
  /** Gelinen ipucu basamağı, 0-3 */
  step: z.number().int().min(0).max(HINT_STEPS),
  picture: pictureSchema.nullable(),
  /** Çizim yoksa her ipucunda açılan satır */
  rows: z.array(z.string().max(CHAT_LIMITS.row)).max(HINT_STEPS),
  solved: z.boolean(),
});
export type Board = z.infer<typeof boardSchema>;
export type { Picture };

export type StudentTurn = { role: "student"; text: string };
export type TutorTurn = { role: "tutor"; text: string; kind: ReplyKind; board: Board };
export type Turn = StudentTurn | TutorTurn;

const base = {
  /** Dersten gelindiyse konu bellidir; yoksa boş kalır ve sorudan anlaşılır. */
  topic: z.string().trim().max(LIMITS.topic),
  unit: z.string().regex(/^\d{1,6}$/).nullable(),
  grade: z.enum(CHAT_GRADES),
  subject: z.string().trim().max(LIMITS.subject),
  lang: z.enum(["tr", "en"]),
};
const turnSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("student"), text: z.string().trim().min(1).max(CHAT_LIMITS.message) }),
  z.object({ role: z.literal("tutor"), text: z.string().max(CHAT_LIMITS.reply), kind: z.enum(REPLY_KINDS), board: boardSchema }),
]);
const turns = z.array(turnSchema).min(1).max(CHAT_LIMITS.history);

export const chatRequestSchema = z.object({ ...base, turns: turns.refine((t) => t[t.length - 1].role === "student") });
export type ChatRequest = z.infer<typeof chatRequestSchema>;

/** Çalışma planı, en az bir cevap aldıktan sonra istenebilir. */
export const planRequestSchema = z.object({ ...base, turns: turns.refine((t) => t.some((x) => x.role === "tutor")) });
export type PlanRequest = z.infer<typeof planRequestSchema>;

const line = (max: number) => z.string().trim().min(1).max(max);
export const planSchema = z.object({
  title: line(80),
  known: z.array(z.object({ ok: z.boolean(), text: line(220) })).min(1).max(4),
  days: z.array(z.object({ day: z.number().int().min(0).max(14), minutes: z.number().int().min(3).max(60), task: line(300) })).min(1).max(4),
  /** tip boş olabilir: cevabı ele veren yardım sunucuda silinir. */
  homework: z.array(z.object({ question: line(300), tip: z.string().trim().max(200) })).min(2).max(4),
});
export type Plan = z.infer<typeof planSchema>;

/** Yaş grupları: üslup, yazı boyu, defter çizgisi ve hazır metinler buna göre değişir. */
export const BANDS = ["1-2", "3-4", "5-6", "7-8", "9-10", "11-12"] as const;
export type Band = (typeof BANDS)[number];
export const bandOf = (grade: string): Band => BANDS[Math.min(5, Math.max(0, Math.ceil(Number(grade) / 2) - 1))];

/** Sunucudan satır satır gelen olaylar. start yeniden gelirse önceki metin silinir. */
export type ChatEvent =
  | { type: "start"; kind: ReplyKind; board: Board }
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; error: string };
