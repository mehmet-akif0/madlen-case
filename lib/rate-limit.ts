import "server-only";
import { AppError } from "./errors";

/**
 * Kişi başı basit istek sınırı.
 *
 * SINIRI: Sayaç bellekte durur. Vercel aynı anda birden çok sunucu kopyası
 * çalıştırabildiği için bu, kaba bir frendir, kesin bir garanti değildir.
 * Asıl güvence OpenRouter key'ine konan harcama limitidir.
 */
const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();

/** Her araç grubu ayrı sayılır. Okulda bir internet hattını birçok kişi paylaşır. */
export function checkRateLimit(request: Request, { name, max }: { name: string; max: number }) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  const id = `${name} ${ip}`;
  const now = Date.now();

  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (now - times[times.length - 1] > WINDOW_MS) hits.delete(key);
    }
  }

  const recent = (hits.get(id) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) throw new AppError("rate_limit", 429);
  recent.push(now);
  hits.set(id, recent);
}
