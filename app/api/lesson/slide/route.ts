import { handleJson } from "@/lib/api";
import { CHART_SLIDE, chartFigure, slideJsonSchema, slideRequestSchema, slideSchema } from "@/lib/lesson";
import { slideMessages } from "@/lib/lesson-prompts";
import { chartOf } from "@/lib/levha";
import { generateJson } from "@/lib/openrouter";

export const maxDuration = 120;

export function POST(request: Request) {
  return handleJson(request, slideRequestSchema, async (req, signal) => {
    const chart = req.index === CHART_SLIDE ? chartOf(req.input.topic) : null;
    const slide = await generateJson({
      messages: slideMessages(req, chart),
      schemaName: "slide",
      jsonSchema: slideJsonSchema,
      validator: slideSchema,
      maxTokens: 2000,
      signal,
    });
    return chart ? { ...slide, figure: chartFigure(chart, req.input.lang) } : slide;
  });
}
