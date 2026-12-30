import { z } from "zod";
import { HOLDERS, HOLDER_NAMES, THINGS, THING_NAMES, findHolder, findThing, isArt, type Holder, type Thing } from "./art";

/**
 * Sol sayfadaki ipucu çizimleri. Model çizim yapmaz: yalnızca türü ve sorudaki sayıları seçer.
 * Çizimi site yapar, doğru cevabı da buradaki hesap verir. thing, holder ve look: sorudaki sözden bulunan nesneler, sunucu ekler.
 */
const thing = z.enum(THING_NAMES as [Thing, ...Thing[]]).optional();
const n = (min: number, max: number) => z.number().int().min(min).max(max);
export const pictureSchema = z.discriminatedUnion("type", [
  /** a·x + b = c, uzunlukları karşılaştırılan parçalarla */
  z.object({ type: z.literal("bars"), a: n(1, 6), b: n(-200, 200), c: n(-200, 500) }),
  /** Sayılacak nesneler */
  z.object({ type: z.literal("dots"), a: n(1, 20), op: z.enum(["+", "-"]), b: n(1, 20), thing }),
  /** Eşit gruplar: çarpma ve kalansız bölme */
  z.object({ type: z.literal("groups"), a: n(1, 60), op: z.enum(["×", "÷"]), b: n(1, 12), thing, holder: z.enum(HOLDER_NAMES as [Holder, ...Holder[]]).optional() }),
  z.object({ type: z.literal("fraction"), n1: n(1, 12), d1: n(2, 12), op: z.enum(["+", "-"]), n2: n(1, 12), d2: n(2, 12), look: z.literal("chocolate").optional() }),
  /** Sayı doğrusunda ilerleme */
  z.object({ type: z.literal("line"), a: n(-20, 20), op: z.enum(["+", "-"]), b: n(-20, 20), look: z.literal("frog").optional() }),
  /** Bir olayın basamakları ya da (loose) bir şeyin türleri ve parçaları; alıştırmada değil açıklamada kullanılır */
  z.object({ type: z.literal("chain"), items: z.array(z.string().trim().min(1).max(60)).min(2).max(5), icons: z.array(z.string().max(20)).max(5).nullish(), loose: z.boolean().nullish() }),
]);
export type Picture = z.infer<typeof pictureSchema>;
type Of<T extends Picture["type"]> = Extract<Picture, { type: T }>;

export const thingOf = (p: Of<"dots"> | Of<"groups">): Thing => p.thing ?? "button";
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
/** Sayı doğrusunda gidilen yol: çıkarma ve eksi sayı ekleme sola gider. */
export const lineMove = (p: Of<"line">) => (p.op === "+" ? p.b : -p.b);
/** Çıkarmada önce giden düğmeler: 15 − 7'de 15'in fazlalığı olan 5, yoksa yarısı. */
export const firstPart = (p: Of<"dots">) => (p.a > 10 && p.b > p.a - 10 ? p.a - 10 : Math.ceil(p.b / 2));

/** Her sınıfın kullandığı çizimler ayrıdır; 12. sınıfa düğme saydırılmaz. */
const GRADES: Record<Picture["type"], [number, number]> = { dots: [1, 3], groups: [2, 5], fraction: [3, 8], line: [5, 9], bars: [5, 10], chain: [1, 12] };

function drawable(p: Picture): boolean {
  switch (p.type) {
    case "bars": return (p.a > 1 || p.b !== 0) && p.c - p.b > 0 && p.c > 0 && p.c > p.b;
    case "dots": return p.op === "-" ? p.b < p.a : p.a + p.b <= 20;
    case "groups": return p.op === "×" ? p.a >= 2 && p.a <= 10 && p.b >= 2 : p.b >= 2 && p.b <= 10 && p.a % p.b === 0 && p.a / p.b >= 2 && p.a / p.b <= 10;
    case "fraction": return p.n1 <= p.d1 && p.n2 <= p.d2 && lcm(p.d1, p.d2) <= 24 && (p.op === "+" || p.n1 / p.d1 > p.n2 / p.d2);
    case "line": return p.b !== 0 && Math.max(0, p.a, p.a + lineMove(p)) - Math.min(0, p.a, p.a + lineMove(p)) <= 24;
    case "chain": return true;
  }
}

/** Çizime sorudaki nesneyi koyar; küçük sınıflarda kesirler çikolata, sayı doğrusu kurbağa olur. */
function dress(p: Picture, question: string, grade: string): Picture {
  switch (p.type) {
    case "dots": return { ...p, thing: findThing(question, p.a + p.b) };
    case "groups": {
      const thing = findThing(question, p.a + p.b);
      return p.op === "×" ? { ...p, thing, holder: undefined } : { ...p, thing, holder: findHolder(question, thing) };
    }
    case "fraction": return { ...p, look: Number(grade) <= 5 ? "chocolate" : undefined };
    case "line": return { ...p, look: Number(grade) <= 6 ? "frog" : undefined };
    // Resimler 8. sınıfa kadar. Aynı resim iki kez kullanılmaz; yarısından çoğu resimsiz kalan sıra yazıyla gösterilir.
    case "chain": {
      const icons = p.items.map((_, i) => (isArt(p.icons?.[i]) && p.icons!.indexOf(p.icons![i]) === i ? p.icons![i] : ""));
      return { type: "chain", items: p.items, loose: p.loose || undefined, icons: Number(grade) <= 8 && icons.filter(Boolean).length * 2 > icons.length ? icons : undefined };
    }
    default: return p;
  }
}

/** Modelin seçtiği çizim ancak sayıları soruda geçiyorsa ve sınıfa uygunsa kullanılır. */
export function readPicture(raw: unknown, question: string, grade: string): Picture | null {
  const parsed = pictureSchema.safeParse(raw);
  if (!parsed.success) return null;
  const p = parsed.data;
  const [from, to] = GRADES[p.type];
  if (Number(grade) < from || Number(grade) > to || !drawable(p)) return null;
  const asked: string[] = question.match(/\d+/g) ?? [];
  const used = Object.entries(p).filter(([key, v]) => typeof v === "number" && v !== 0 && !(p.type === "bars" && key === "a" && v === 1));
  return used.every(([, v]) => asked.includes(String(Math.abs(v as number)))) ? dress(p, question, grade) : null;
}

/** Model çizim seçmeyi unutursa: soru yalın bir işlemse çizimi sunucu kendisi bulur. */
export function guessPicture(question: string, grade: string): Picture | null {
  const q = question.replace(/[−–]/g, "-");
  const op = (s: string) => (s === "+" ? "+" : "-");
  const only = (m: RegExpExecArray | null) => (m && (q.match(/\d+/g) ?? []).length === (m[0].match(/\d+/g) ?? []).length ? m : null);
  let m = only(/(?<![\d/*×.,)-])(\d*)\s*[a-z]\s*(?:([+-])\s*(\d+)\s*)?=\s*(\d+)(?!\d|[.,/]\d|\s*[a-z]\s*[+\-=])/i.exec(q));
  if (m) return readPicture({ type: "bars", a: Number(m[1] || 1), b: Number(`${m[2] ?? ""}${m[3] ?? 0}`), c: Number(m[4]) }, question, grade);
  m = only(/(\d+)\/(\d+)\s*([+-])\s*(\d+)\/(\d+)/.exec(q));
  if (m) return readPicture({ type: "fraction", n1: +m[1], d1: +m[2], op: op(m[3]), n2: +m[4], d2: +m[5] }, question, grade);
  m = only(/(\d+)\s*([x×*÷:])\s*(\d+)/i.exec(q));
  if (m) return readPicture({ type: "groups", a: +m[1], op: /[÷:]/.test(m[2]) ? "÷" : "×", b: +m[3] }, question, grade);
  m = only(/(-?\d+)\s*([+-])\s*\(?(-?\d+)\)?/.exec(q));
  if (!m) return null;
  const pair = { a: +m[1], op: op(m[2]), b: +m[3] };
  return readPicture({ type: "dots", ...pair }, question, grade) ?? readPicture({ type: "line", ...pair }, question, grade);
}

/** Çizilen alıştırmanın doğru cevabı: pay ve payda, sadeleşmiş. */
export function solve(p: Picture | null): [number, number] | null {
  if (!p || p.type === "chain") return null;
  const cut = (a: number, b: number): [number, number] => [a / gcd(a, b), b / gcd(a, b)];
  switch (p.type) {
    case "bars": return cut(p.c - p.b, p.a);
    case "dots": return [p.op === "+" ? p.a + p.b : p.a - p.b, 1];
    case "groups": return [p.op === "×" ? p.a * p.b : p.a / p.b, 1];
    case "line": return [p.a + lineMove(p), 1];
    case "fraction": return cut(p.n1 * p.d2 + (p.op === "+" ? 1 : -1) * p.n2 * p.d1, p.d1 * p.d2);
  }
}

/** Öğrencinin yazdığı kısa cevap ("x = 6", "3/4", "2,5"). Sayı değilse null. */
export function readValue(text: string): number | null {
  const m = /^(?:\p{L}+\s*=\s*)?([-−]?\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+))?[.!?]?$/u.exec(text.trim());
  return m && Number(m[2] ?? 1) ? Number(m[1].replace("−", "-").replace(",", ".")) / Number(m[2] ?? 1) : null;
}

/** Çizimin her basamakta ne gösterdiği; modelin sözü çizimle aynı şeyi anlatsın diye. Sıra: 0 başlangıç, 1-3 ipuçları. */
export function pictureSteps(p: Picture): string[] {
  switch (p.type) {
    case "chain": return [];
    case "bars": {
      const x = `${p.a === 1 ? "one red piece [r:x]" : `${p.a} equal red pieces [r:x]`}`;
      const last = p.a === 1 ? "the red [r:x] and the row below it are outlined as equal; the student works out the length below" : `the blue bar [b] is cut into ${p.a} equal parts, each marked ?, one under each [r:x]`;
      if (p.b === 0) return [`${x} on top, one blue bar [b:${p.c}] below, both the same length`, "the red pieces are outlined: how many equal pieces share the blue bar", "dashed cut lines appear on the blue bar under the edges of the red pieces", last];
      if (p.b > 0) return [`${x} and one yellow piece [y:${p.b}] on top, one blue bar [b:${p.c}] below, both rows the same length`, `the yellow piece [y:${p.b}] is outlined: it is what stands next to the red`, `[y:${p.b}] is gone from the top and the same length is gone from blue; blue now reads ${p.c} − ${p.b}, not worked out`, last];
      return [`${x} on top; below, a blue bar [b:${p.c}] that is ${-p.b} shorter, the gap is dashed`, "the dashed gap is outlined: it is what was taken away from the red pieces", `a yellow piece [y:${-p.b}] fills the gap, so both rows are the same length; the bottom is now [b:${p.c}] and [y:${-p.b}] together, not added up`, last];
    }
    case "dots": {
      const [one, other] = THINGS[thingOf(p)].as;
      const many = THINGS[thingOf(p)].en;
      if (p.op === "-") {
        const first = firstPart(p);
        return [`${p.a} times ${many} [b], in rows of ${p.a > 15 ? 10 : 5}`, `the ${p.b} to take away are crossed out with a pencil line [r]`, `the first ${first} crossed-out ones [r] are gone${p.b > first ? `, ${p.b - first} crossed-out ones [r] still have to go` : ""}`, "all crossed-out ones are gone, only the ones that stay [b] are left to be counted"];
      }
      const big = Math.max(p.a, p.b);
      return [`${p.a} times ${one} [b] and ${p.b} times ${other} [r]`, `the group with more in it (${big}) stands out, the other group is pale: start counting from the group with more (the things themselves are all the same size)`, `the group with more is numbered from 1 to ${big}`, "the other group is bright again and waits to be counted on from there"];
    }
    case "groups": {
      const [one, other] = THINGS[thingOf(p)].as;
      const place = HOLDERS[p.holder ?? "plate"].as;
      return p.op === "×"
        ? [`${p.a} rows with ${p.b} times ${one} [b] in each row`, `one row stands out: it has ${p.b}`, `the ${p.b > 5 ? "columns" : "rows"} are split into two parts, ${one} [b] and ${other} [r], two easier multiplications`, "each colour has its own multiplication written next to it, not worked out"]
        : [`${p.a} times ${one} [b], not shared yet, and ${p.b} empty places (${place})`, `one [b] has gone to each ${place}`, "about half of them are shared out, always the same number in each place", `all are shared out; count the ones in one place (${place})`];
    }
    case "fraction": {
      const both = p.look === "chocolate" ? `two chocolate bars of the same length: [b:${p.n1}/${p.d1}] is left of the first, brown one, [r:${p.n2}/${p.d2}] of the second, pink strawberry one` : `two bars of the same length: [b:${p.n1}/${p.d1}] is coloured on the first, [r:${p.n2}/${p.d2}] on the second`;
      const all = lcm(p.d1, p.d2);
      if (p.d1 === p.d2) return [both, "one piece on each bar is outlined: the pieces are the same size", `each coloured piece is labelled 1/${all}`, p.op === "+" ? p.n1 + p.n2 > p.d1 ? "both bars stay as they are; the coloured pieces of both are to be counted together" : "the pieces of the second bar have moved next to those of the first, count them together" : "the pieces that are taken away are crossed out on the first bar"];
      return [both, "one piece on each bar is outlined: the pieces are not the same size, so they cannot be counted together yet", `both bars are cut again into pieces of the same size, ${all} in a whole`, `the new names are written: ${(p.n1 * all) / p.d1}/${all} and ${(p.n2 * all) / p.d2}/${all}`];
    }
    case "line": {
      const move = lineMove(p);
      return [p.look === "frog" ? `a number line, a frog sits on its start point [b:${p.a}] and wants to jump` : `a number line with a blue point [b:${p.a}] at the start`, `a red arrow [r] shows the direction: to the ${move > 0 ? "right" : "left"}`, `the first ${Math.ceil(Math.abs(move) / 2)} jumps are drawn`, `all ${Math.abs(move)} jumps are drawn${p.look === "frog" ? ", the frog has landed" : ""}, the landing point is not named`];
    }
  }
}
