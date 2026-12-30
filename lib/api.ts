import "server-only";
import type { z } from "zod";
import { AppError } from "./errors";
import { checkRateLimit } from "./rate-limit";

const MAX_BODY_CHARS = 40_000;

/** Tek bir JSON cevabı dönen yollar. */
export function handleJson<I, O>(request: Request, validator: z.ZodType<I>, run: (input: I, signal: AbortSignal) => Promise<O>) {
  return handle(request, validator, { name: "lesson", max: 30 }, async (input) => Response.json(await run(input, request.signal)));
}

/** Her API yolu için ortak sıra: boyut, doğrulama, istek sınırı, iş, hata çevirisi. */
export async function handle<I>(
  request: Request,
  validator: z.ZodType<I>,
  limit: { name: string; max: number },
  run: (input: I) => Promise<Response>,
): Promise<Response> {
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) throw new AppError("bad_input", 413);

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      throw new AppError("bad_input", 400);
    }
    const parsed = validator.safeParse(json);
    if (!parsed.success) throw new AppError("bad_input", 400);

    checkRateLimit(request, limit);
    return await run(parsed.data);
  } catch (err) {
    const e = err instanceof AppError ? err : new AppError("busy", 500);
    if (!(err instanceof AppError)) {
      console.error("[api] beklenmeyen hata:", err instanceof Error ? err.name : "bilinmiyor");
    }
    return Response.json({ error: e.code }, { status: e.status });
  }
}
