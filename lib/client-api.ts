import { ERROR_CODES, type ErrorCode } from "./errors";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ErrorCode | "aborted" };

export async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data) return { ok: true, data: data as T };
    const code = data?.error;
    return { ok: false, error: ERROR_CODES.includes(code) ? code : res.status === 504 ? "timeout" : "busy" };
  } catch {
    return { ok: false, error: signal?.aborted ? "aborted" : "network" };
  }
}
