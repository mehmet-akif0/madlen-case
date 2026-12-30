import "server-only";
// Kaynak: MEB, Türkiye Yüzyılı Maarif Modeli öğretim programları, tymm.meb.gov.tr. Alındığı tarih: 30.12.2026.
import data from "./units.json";

/** s: ders, g: sınıflar, t: tema, o: öğrenme çıktıları, u: MEB sayfası */
type Unit = { s: string; g: string[]; t: string; o: string[]; u: string };
const units = data as Record<string, Unit>;

/** Tarayıcı yalnızca temanın numarasını gönderir; resmî metin her zaman buradan okunur. */
export function findUnit(input: { unit: string | null; grade: string }): Unit | null {
  const unit = input.unit ? units[input.unit] : undefined;
  return unit?.g.includes(input.grade) ? unit : null;
}
