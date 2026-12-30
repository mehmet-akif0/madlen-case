import "server-only";
import type { z } from "zod";
import { AppError } from "./errors";

const URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-6-luna";
const DEFAULT_FALLBACK = "google/gemini-2.5-flash-lite";
/** Sohbette küçük Gemini etiket satırını bozuyordu; bu model aynı fiyata kurallara uydu (30.12.2026 denemesi). */
const CHAT_FALLBACK = "anthropic/claude-haiku-5.5";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

type JsonRequest<T> = {
  messages: ChatMessage[];
  schemaName: string;
  jsonSchema: Record<string, unknown>;
  /** Modelin cevabı bu kuralla sunucuda yeniden doğrulanır. */
  validator: z.ZodType<T>;
  maxTokens: number;
  /** Öğrenciyle konuşan metinlerde sohbetin yedek modeli kullanılır. */
  forStudent?: boolean;
  /** Modelin cevaptan önce ne kadar düşüneceği. Az düşünmek hızlıdır, puanlama gibi tartma işleri orta ister. */
  effort?: "low" | "medium";
  /** Kullanıcı isteği iptal ederse modele giden istek de durur. */
  signal: AbortSignal;
};

function baseBody(messages: ChatMessage[], maxTokens: number, defaultFallback: string = DEFAULT_FALLBACK, effort: "low" | "medium" = "low") {
  const main = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
  const fallback = process.env.OPENROUTER_FALLBACK_MODEL || defaultFallback;
  return {
    // Ana model cevap veremezse OpenRouter sıradakini kendisi dener.
    models: main === fallback ? [main] : [main, fallback],
    messages,
    max_tokens: maxTokens,
    reasoning: { effort, exclude: true },
    provider: {
      // Yalnızca istediğimiz ayarların hepsini destekleyen ve
      // metinleri eğitim için saklamayan sağlayıcılar kullanılsın.
      require_parameters: true,
      data_collection: "deny",
    },
  };
}

async function callOpenRouter(body: unknown, signal: AbortSignal): Promise<Response> {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) throw new AppError("not_configured", 503);

  let res: Response;
  try {
    res = await fetch(URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(55_000)]),
      cache: "no-store",
    });
  } catch (err) {
    // Yalnızca hatanın teknik adı yazılır, içeriği değil.
    const cause = err instanceof Error ? (err.cause as { code?: string } | undefined)?.code : undefined;
    console.error(`[openrouter] ag hatasi: ${err instanceof Error ? err.name : "bilinmiyor"} ${cause ?? ""}`);
    throw toAppError(err);
  }

  if (!res.ok) {
    // Yalnızca durum kodu log'a yazılır; kullanıcının metni asla yazılmaz.
    console.error(`[openrouter] HTTP ${res.status}`);
    if (res.status === 401) throw new AppError("not_configured", 503);
    if (res.status === 402 || res.status === 403) throw new AppError("no_credit", 503);
    if (res.status === 408) throw new AppError("timeout", 504);
    throw new AppError("busy", 503);
  }
  return res;
}

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof Error && err.name === "TimeoutError") return new AppError("timeout", 504);
  return new AppError("busy", 503);
}

/** Şemaya uyan JSON ister. Cevap bozuksa bir kez daha dener. */
export async function generateJson<T>(req: JsonRequest<T>): Promise<T> {
  const body = {
    ...baseBody(req.messages, req.maxTokens, req.forStudent ? CHAT_FALLBACK : DEFAULT_FALLBACK, req.effort),
    response_format: {
      type: "json_schema",
      json_schema: { name: req.schemaName, strict: true, schema: req.jsonSchema },
    },
  };

  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await callOpenRouter(body, req.signal);
    let content: unknown;
    try {
      const data = await res.json();
      content = data?.choices?.[0]?.message?.content;
    } catch (err) {
      const e = toAppError(err);
      if (e.code === "timeout" || req.signal.aborted) throw e;
    }
    if (typeof content === "string") {
      try {
        const parsed = req.validator.safeParse(JSON.parse(content));
        if (parsed.success) return parsed.data;
      } catch {
        // JSON değil: aşağıda yeniden denenir.
      }
    }
    console.error(`[openrouter] gecersiz cevap, deneme ${attempt}`);
  }
  throw new AppError("bad_output", 502);
}

/** Cevabı parça parça verir. Bağlantı yarıda koparsa hata fırlatır. */
export async function* streamText(messages: ChatMessage[], maxTokens: number, signal: AbortSignal): AsyncGenerator<string> {
  const res = await callOpenRouter({ ...baseBody(messages, maxTokens, CHAT_FALLBACK), stream: true }, signal);
  if (!res.body) throw new AppError("bad_output", 502);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        // Boş satırlar ve ":" ile başlayan "hâlâ çalışıyorum" satırları atlanır.
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (!data || data === "[DONE]") continue;
        const json = JSON.parse(data);
        if (json.error) throw new AppError("busy", 503);
        const text = json.choices?.[0]?.delta?.content;
        if (text) yield text;
      }
    }
  } catch (err) {
    throw toAppError(err);
  } finally {
    // Yarıda bırakılırsa servis yazmayı sürdürmesin, bakiye boşa gitmesin.
    await reader.cancel().catch(() => {});
  }
}
