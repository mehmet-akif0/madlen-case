import { handle } from "@/lib/api";
import { chatRequestSchema, type ChatEvent } from "@/lib/chat";
import { reply } from "@/lib/chat-reply";
import { findUnit } from "@/lib/curriculum/server";
import { AppError } from "@/lib/errors";

export const maxDuration = 120;

/** Cevap satır satır akar: her satır bir ChatEvent. İlk olay gelmeden çıkan hatalar normal hata cevabıdır. */
export function POST(request: Request) {
  // Bir sınıf tek internet hattını paylaşır: sohbetin sınırı ayrı ve daha yüksektir.
  return handle(request, chatRequestSchema, { name: "chat", max: 300 }, async (req) => {
    const stop = new AbortController();
    const events = reply(req, findUnit(req)?.o.slice(0, 12) ?? [], AbortSignal.any([request.signal, stop.signal]));
    const first = await events.next();
    const encoder = new TextEncoder();
    const line = (e: ChatEvent) => encoder.encode(`${JSON.stringify(e)}\n`);

    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        if (first.value) controller.enqueue(line(first.value));
      },
      async pull(controller) {
        try {
          const next = await events.next();
          if (next.done) controller.close();
          else controller.enqueue(line(next.value));
        } catch (err) {
          controller.enqueue(line({ type: "error", error: err instanceof AppError ? err.code : "busy" }));
          controller.close();
        }
      },
      cancel() {
        stop.abort();
      },
    });
    return new Response(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform" } });
  });
}
