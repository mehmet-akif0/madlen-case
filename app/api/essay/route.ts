import { handle } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { essayInputSchema, essayReplyJsonSchema, essayReplySchema } from "@/lib/essay";
import { essayMessages } from "@/lib/essay-prompts";
import { generateJson } from "@/lib/openrouter";

export const maxDuration = 120;

/** Yazı yalnızca bu istek sürerken bellekte durur; saklanmaz ve log'a yazılmaz. */
export function POST(request: Request) {
  return handle(request, essayInputSchema, { name: "essay", max: 40 }, async (input) => {
    const reply = await generateJson({
      messages: essayMessages(input),
      schemaName: "essay_report",
      jsonSchema: essayReplyJsonSchema,
      validator: essayReplySchema.refine((r) => r.status !== "ok" || r.report !== null),
      maxTokens: 6000,
      forStudent: true,
      effort: "medium",
      signal: request.signal,
    });
    if (reply.status === "not_essay" || !reply.report) throw new AppError("not_essay", 422);
    return Response.json(reply.report);
  });
}
