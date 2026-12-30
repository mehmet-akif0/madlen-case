import type { ChatEvent, ChatRequest } from "./chat";
import { ERROR_CODES, type ErrorCode } from "./errors";

/** Cevabı parça parça okur. Dönen değer: hata yoksa null. */
export async function streamChat(body: ChatRequest, onEvent: (e: ChatEvent) => void, signal: AbortSignal): Promise<ErrorCode | "aborted" | null> {
  const known = (code: unknown): ErrorCode => (ERROR_CODES.includes(code as ErrorCode) ? (code as ErrorCode) : "busy");
  try {
    const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
    if (!res.ok || !res.body) return res.status === 504 ? "timeout" : known((await res.json().catch(() => null))?.error);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { done, value } = await reader.read();
      // Sunucu "done" demeden biten akış yarım kalmıştır.
      if (done) return "network";
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const event = JSON.parse(line) as ChatEvent;
        if (event.type === "done") return null;
        if (event.type === "error") return known(event.error);
        onEvent(event);
      }
    }
  } catch {
    return signal.aborted ? "aborted" : "network";
  }
}
