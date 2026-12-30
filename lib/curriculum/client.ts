/** Bir sınıfın müfredatı. Dosyalar public/mufredat içinde, sınıf seçilince iner. */
export type CurriculumUnit = { id: string; title: string; topics: string[] };
export type CurriculumSubject = { id: string; name: string; en: string; elective: boolean; units: CurriculumUnit[] };

const cache = new Map<string, Promise<CurriculumSubject[]>>();

export function loadCurriculum(grade: string): Promise<CurriculumSubject[]> {
  // Okul öncesi programı konu değil etkinlik planı verir, listesi yoktur.
  if (grade === "K") return Promise.resolve([]);
  let found = cache.get(grade);
  if (!found) {
    found = fetch(`/mufredat/${grade}.json`).then((r) => {
      if (!r.ok) throw new Error("mufredat");
      return r.json();
    });
    found.catch(() => cache.delete(grade));
    cache.set(grade, found);
  }
  return found;
}
