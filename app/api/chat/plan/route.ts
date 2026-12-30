import { z } from "zod";
import { handle } from "@/lib/api";
import { planRequestSchema, planSchema } from "@/lib/chat";
import { boardOf, planJsonSchema, planMessages } from "@/lib/chat-prompts";
import { givesAway } from "@/lib/chat-reply";
import { generateJson } from "@/lib/openrouter";

export const maxDuration = 120;

/** Ödevin gizli cevabı yalnızca burada durur: cevabı söyleyen yardım silinir, cevap tarayıcıya gitmez. */
const replySchema = planSchema.extend({
  homework: z.array(z.object({ question: z.string().trim().min(1).max(300), tip: z.string().trim().max(200), answer: z.string() })).min(2).max(4)
    .transform((list) => list.map(({ question, tip, answer }) => ({ question, tip: givesAway(tip, [answer]) ? "" : tip }))),
});

export function POST(request: Request) {
  return handle(request, planRequestSchema, { name: "plan", max: 60 }, async (req) => {
    const plan = await generateJson({
      messages: planMessages(req),
      schemaName: "study_plan",
      jsonSchema: planJsonSchema,
      validator: replySchema.refine((p) => !givesAway(JSON.stringify(p), boardOf(req))),
      maxTokens: 2500,
      forStudent: true,
      signal: request.signal,
    });
    return Response.json({ ...plan, days: plan.days.sort((a, b) => a.day - b.day) });
  });
}
