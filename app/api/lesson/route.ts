import { handleJson } from "@/lib/api";
import { findUnit } from "@/lib/curriculum/server";
import { AppError } from "@/lib/errors";
import { chartOf } from "@/lib/levha";
import { CHART_SLIDE, chartFigure, fitMinutes, lessonInputSchema, lessonReplyJsonSchema, lessonReplySchema } from "@/lib/lesson";
import { lessonMessages } from "@/lib/lesson-prompts";
import { generateJson } from "@/lib/openrouter";

export const maxDuration = 120;

export function POST(request: Request) {
  return handleJson(request, lessonInputSchema, async (input, signal) => {
    const unit = findUnit(input);
    const chart = chartOf(input.topic);
    const reply = await generateJson({
      messages: lessonMessages(input, unit, chart),
      schemaName: "lesson",
      jsonSchema: lessonReplyJsonSchema,
      validator: lessonReplySchema.refine((r) => r.status !== "ok" || r.lesson !== null),
      maxTokens: 6000,
      signal,
    });
    if (reply.status === "unclear") throw new AppError("unclear_topic", 422);
    if (reply.status === "unsuitable" || !reply.lesson) throw new AppError("unsuitable_topic", 422);
    // Model yalnızca numara seçer; kazanımların metni resmî listeden gelir.
    const outcomes = unit ? [...new Set(reply.outcomes)].map((n) => unit.o[n - 1]).filter(Boolean).slice(0, 3) : [];
    return {
      ...fitMinutes(reply.lesson, input.duration),
      slides: reply.lesson.slides.map((s, i) => (chart && i === CHART_SLIDE ? { ...s, figure: chartFigure(chart, input.lang) } : s)),
      curriculum: unit && outcomes.length ? { unit: unit.t, outcomes, url: unit.u } : null,
    };
  });
}
