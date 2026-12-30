import type { z } from "zod";
import { handle } from "@/lib/api";
import { planRequestSchema } from "@/lib/chat";
import { boardOf, sheetJsonSchemas, sheetMessages } from "@/lib/chat-prompts";
import { givesAway } from "@/lib/chat-reply";
import { chartOf } from "@/lib/levha";
import { generateJson } from "@/lib/openrouter";
import { sheetReply, tierOf, type Sheet, type SheetReply } from "@/lib/sheet";

export const maxDuration = 120;

/** Çalışma kâğıdı planla aynı anda ama ayrı istenir: plan beklemeden açılır, biri bozulursa öbürü durur. */
export function POST(request: Request) {
  return handle(request, planRequestSchema, { name: "sheet", max: 60 }, async (req) => {
    const tier = tierOf(req.grade);
    const board = boardOf(req);
    const sheet = await generateJson({
      messages: sheetMessages(req),
      schemaName: "worksheet",
      jsonSchema: sheetJsonSchemas[tier],
      validator: (sheetReply[tier] as z.ZodType<SheetReply>).refine((s) => !givesAway(JSON.stringify(s), board)),
      maxTokens: 3500,
      forStudent: true,
      signal: request.signal,
    });
    return Response.json({ ...sheet, chart: chartOf(board?.topic || req.topic), lang: req.lang } satisfies Sheet);
  });
}
