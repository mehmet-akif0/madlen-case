import type { PDFFont, PDFImage, PDFPage } from "pdf-lib";
import { THINGS, findThing, type Thing } from "./art";
import type { Plan } from "./chat";
import type { Dict } from "./i18n";
import { gradeName } from "./lesson-export";
import { guessPicture, thingOf } from "./picture";
import { pictureOf } from "./png";
import type { Sheet } from "./sheet";
import { SHEET, SHEET_FACES, drawSheet, type Face } from "./sheet-draw";

/** Planda günün adı: "Bugün", "Yarın", "Cumartesi". */
export function dayName(day: number, lang: "tr" | "en", t: Dict): string {
  if (day < 2) return day ? t.chat.plan.tomorrow : t.chat.plan.today;
  return dateOf(day, lang, day < 7 ? { weekday: "long" } : { day: "numeric", month: "long" });
}
function dateOf(day: number, lang: "tr" | "en", options: Intl.DateTimeFormatOptions): string {
  const date = new Date();
  date.setDate(date.getDate() + day);
  return date.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-GB", options);
}

/** Ödev sorusunun yanına çizilecek nesneler: yalın işlemde sayısı kadar, yoksa soruda adı geçenden bir tane. Yalnızca 1-4. sınıf. */
export function homeworkThings(question: string, grade: string): { thing: Thing; groups: [number, "b" | "r"][]; rows: number } | null {
  if (Number(grade) > 4) return null;
  const p = guessPicture(question, grade);
  if (p?.type === "dots") return { thing: thingOf(p), groups: p.op === "+" ? [[p.a, "b"], [p.b, "r"]] : [[p.a, "b"]], rows: 1 };
  if (p?.type === "groups") return { thing: thingOf(p), groups: [[p.op === "×" ? p.b : p.a, "b"]], rows: p.op === "×" ? p.a : 1 };
  const thing = findThing(question, 0);
  // Sayılmayan yumurta kelebeğin ya da kurbağanınki olabilir; tavuk yumurtası çizilmez.
  return thing !== "egg" && THINGS[thing].find.test(question) ? { thing, groups: [[1, "b"]], rows: 1 } : null;
}

const A4 = [595.28, 841.89] as const;
const EDGE = 48;
const WIDTH = A4[0] - EDGE * 2;

/**
 * Çalışma planını tarayıcıda gerçek bir PDF dosyasına çevirir; sunucuya bir şey gönderilmez.
 * Dosyada tarih de yazar: "Yarın" ertesi gün anlamını yitirir. Sıra: plan, çalışma kâğıdı (küçük sınıflarda kesme sayfasıyla), çözüm satırlarıyla ödev.
 */
export async function planPdf(plan: Plan, sheet: Sheet | null, grade: string, lang: "tr" | "en", t: Dict): Promise<Uint8Array> {
  const [{ PDFDocument, rgb }, { default: fontkit }] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit")]);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  // Her yazı tipi ve resim dosyaya bir kez girer.
  const fonts = new Map<string, Promise<PDFFont>>();
  const fontOf = (name: string) => {
    // Andika küçültülünce harfleri kayboluyor (fontkit hatası), bu yüzden bütünüyle gömülür.
    if (!fonts.has(name)) fonts.set(name, fetch(`/yazi/${name}.ttf`).then((res) => { if (!res.ok) throw new Error("font"); return res.arrayBuffer(); }).then((file) => doc.embedFont(file, { subset: !name.startsWith("andika") })));
    return fonts.get(name)!;
  };
  const images = new Map<string, Promise<PDFImage>>();
  const imageOf = (name: string) => {
    if (!images.has(name)) images.set(name, pictureOf(name).then(async ({ blob, jpeg }) => { const file = await blob.arrayBuffer(); return jpeg ? doc.embedJpg(file) : doc.embedPng(file); }));
    return images.get(name)!;
  };
  const [display, body, bold] = await Promise.all(["besley-900", "schibsted-400", "schibsted-700"].map(fontOf));
  const paint = (hex: string) => rgb(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255);
  const INK = paint("#15161a"), SOFT = paint("#4b4e57"), BLUE = paint("#2148c7"), RED = paint("#e2401f"), YELLOW = paint("#f3c11b"), LINE = paint("#9aa8d8");
  const p = t.chat.plan;
  doc.setTitle(plan.title);
  doc.setLanguage(lang);

  // Yazı tipinde olmayan bir işaret kutu olarak basılmasın.
  const known = new Map<PDFFont, Set<number>>();
  const has = (font: PDFFont) => known.get(font) ?? known.set(font, new Set(font.getCharacterSet())).get(font)!;
  const clean = (text: string, font: PDFFont) => [...text.replace(/\s+/g, " ").normalize("NFC")].map((ch) => (has(font).has(ch.codePointAt(0)!) ? ch : ch === "−" ? "-" : ch === "√" ? "kök " : "")).join("");
  const wrap = (text: string, font: PDFFont, size: number, width: number) => {
    const lines = [""];
    const wide = (s: string) => font.widthOfTextAtSize(s, size) > width;
    for (let word of clean(text, font).split(" ")) {
      const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
      if (!wide(next)) { lines[lines.length - 1] = next; continue; }
      if (lines[lines.length - 1]) lines.push("");
      // Satıra sığmayan tek sözcük bölünür.
      while (wide(word)) {
        let cut = word.length - 1;
        while (cut > 1 && wide(word.slice(0, cut))) cut--;
        lines[lines.length - 1] = word.slice(0, cut);
        lines.push("");
        word = word.slice(cut);
      }
      lines[lines.length - 1] = word;
    }
    return lines;
  };

  let page: PDFPage;
  /** Sayfanın üstünden aşağı ölçülen yer */
  let y = 0;
  const newPage = () => {
    page = doc.addPage([...A4]);
    // Defterin kapağından bir şerit
    page.drawRectangle({ x: 0, y: 0, width: 14, height: A4[1], color: BLUE });
    y = 44;
  };
  const room = (height: number) => { if (y + height > A4[1] - 44) newPage(); };
  const write = (lines: string[], x: number, top: number, font: PDFFont, size: number, leading: number, color = INK) =>
    lines.forEach((text, i) => page.drawText(text, { x, y: A4[1] - top - size * 0.95 - i * leading, size, font, color }));
  const things = new Map<string, PDFImage>();
  const art = (name: Thing, tone: "b" | "r", x: number, top: number, size: number) =>
    page.drawImage(things.get(`${name}-${tone}`)!, { x, y: A4[1] - top - size, width: size, height: size });
  const heading = (text: string, below: number) => { room(40 + below); y += 20; write([clean(text, display)], EDGE, y, display, 20, 24); y += 38; };

  newPage();
  const title = wrap(plan.title, display, 34, WIDTH);
  write(title, EDGE, y, display, 34, 39);
  y += title.length * 39 + 8;
  write([clean([gradeName(t, grade), dateOf(0, lang, { day: "numeric", month: "long", year: "numeric" })].join(", "), body)], EDGE, y, body, 13, 16, SOFT);
  y += 40;

  for (const k of plan.known) {
    const lines = wrap(k.text, body, 13, WIDTH - 28);
    const height = 19 + lines.length * 18 + 13;
    room(height);
    page!.drawRectangle({ x: EDGE, y: A4[1] - y - 15, width: 15, height: 15, color: k.ok ? BLUE : YELLOW });
    write([clean(k.ok ? p.ok : p.notYet, bold)], EDGE + 28, y, bold, 13, 17);
    write(lines, EDGE + 28, y + 19, body, 13, 18);
    y += height;
  }

  heading(p.days, 50);
  const most = Math.max(...plan.days.map((d) => d.minutes));
  for (const d of plan.days) {
    const lines = wrap(d.task, body, 13, WIDTH - 176);
    const height = Math.max(66, 32 + lines.length * 18 + 14);
    room(height);
    page!.drawLine({ start: { x: EDGE, y: A4[1] - y }, end: { x: EDGE + WIDTH, y: A4[1] - y }, thickness: 1.2, color: INK });
    const left = wrap(`${dateOf(d.day, lang, { day: "numeric", month: "long" })} ${dateOf(d.day, lang, { weekday: "long" })}`, bold, 13, 124);
    write(left, EDGE, y + 11, bold, 13, 16.5);
    write([clean(p.minutes(d.minutes), body)], EDGE, y + 12 + left.length * 16.5, body, 12, 15, SOFT);
    page!.drawRectangle({ x: EDGE + 136, y: A4[1] - y - 21, width: Math.max(16, (d.minutes / most) * (WIDTH - 176)), height: 8, color: RED });
    write(lines, EDGE + 136, y + 28, body, 13, 18);
    // Bitince işaretlenecek kutu
    page!.drawRectangle({ x: EDGE + WIDTH - 22, y: A4[1] - y - 34, width: 21, height: 21, borderColor: INK, borderWidth: 1.4 });
    y += Math.max(height, left.length * 16.5 + 38);
  }

  const plain = doc.getPageCount();
  if (sheet) await addSheet(sheet);
  const after = doc.getPageCount();

  const young = Number(grade) <= 4;
  const size = young ? 16 : 14;
  const cards = plan.homework.map((h) => {
    const things = homeworkThings(h.question, grade);
    const single = things && things.rows === 1 && things.groups.length === 1 && things.groups[0][0] === 1;
    const question = wrap(h.question, bold, size, WIDTH - (single ? 92 : 34));
    const tip = wrap(h.tip, body, 12, WIDTH - 34);
    const count = things && !single ? things.groups.reduce((sum, [n]) => sum + n, 0) : 0;
    const perRow = count > 20 ? 20 : count;
    const unit = count ? Math.min(26, (WIDTH - 60) / perRow, things!.rows > 5 ? 17 : 26) : 0;
    const artHeight = count ? Math.ceil(count / perRow) * things!.rows * unit + 8 : 0;
    const text = Math.max(question.length * (size + 4) + 5 + tip.length * 16, single ? 46 : 0);
    return { things, single, question, tip, count, perRow, unit, artHeight, text, height: text + artHeight + 6 };
  });
  for (const c of cards) for (const [, tone] of c.things?.groups ?? []) things.set(`${c.things!.thing}-${tone}`, await imageOf(`${c.things!.thing}-${tone}`));
  newPage();
  write([clean(p.homework, display)], EDGE, y, display, 34, 39);
  y += 62;
  // Kalan yer sorular arasında çözüm satırı olarak eşit bölünür.
  const free = (A4[1] - 52 - y - cards.reduce((sum, c) => sum + c.height + 26, 0)) / cards.length;
  const rules = Math.min(7, Math.max(2, Math.floor(free / 27)));
  cards.forEach((c, n) => {
    room(c.height + rules * 27);
    write([String(n + 1)], EDGE, y - 5, display, 28, 28, BLUE);
    write(c.question, EDGE + 34, y, bold, size, size + 4);
    write(c.tip, EDGE + 34, y + c.question.length * (size + 4) + 5, body, 12, 16, SOFT);
    if (c.single) art(c.things!.thing, "b", EDGE + WIDTH - 46, y - 2, 46);
    y += c.text + 6;
    if (c.count) {
      const tones = c.things!.groups.flatMap(([count, tone]) => Array.from({ length: count }, () => tone));
      for (let r = 0; r < c.things!.rows; r++) tones.forEach((tone, i) => art(c.things!.thing, tone, EDGE + 34 + (i % c.perRow) * c.unit + (tone === "r" ? 14 : 0), y + (r * Math.ceil(c.count / c.perRow) + Math.floor(i / c.perRow)) * c.unit, c.unit * 0.92));
      y += c.artHeight;
    }
    for (let line = 27; line <= rules * 27; line += 27) page.drawLine({ start: { x: EDGE + 34, y: A4[1] - y - line }, end: { x: EDGE + WIDTH, y: A4[1] - y - line }, thickness: 0.8, color: LINE });
    y += rules * 27 + 26;
  });

  // Çalışma kâğıdı kenarına kadar dolu; not yalnızca plan ve ödev sayfalarına yazılır.
  doc.getPages().forEach((each, i) => { if (i >= plain && i < after) return; page = each; write([clean(t.aiNote, body)], EDGE, A4[1] - 30, body, 9, 12, SOFT); });
  return doc.save();

  /** Ekranda görünen kâğıdın aynısı: aynı çizim listesi, bu kez PDF'e. */
  async function addSheet(paper: Sheet) {
    const names = SHEET_FACES[paper.tier];
    const face: Record<Face, PDFFont> = { body: await fontOf(names.body.file), bold: await fontOf(names.bold.file), title: await fontOf(names.title.file) };
    const pages = drawSheet(paper, (text, f, s) => face[f].widthOfTextAtSize(clean(text, face[f]), s));
    const used = [...new Set(pages.flat().flatMap((o) => (o.k === "img" ? [o.name] : [])))];
    const pictures = new Map(await Promise.all(used.map(async (name) => [name, await imageOf(name)] as const)));
    const z = A4[0] / SHEET.w;
    for (const ops of pages) {
      const each = doc.addPage([...A4]);
      for (const o of ops) {
        if (o.k === "text") each.drawText(clean(o.s, face[o.face]), { x: o.x * z, y: A4[1] - o.y * z, size: o.size * z, font: face[o.face], color: paint(o.fill) });
        else if (o.k === "img") each.drawImage(pictures.get(o.name)!, { x: o.x * z, y: A4[1] - (o.y + o.h) * z, width: o.w * z, height: o.h * z });
        else each.drawSvgPath(o.d, { x: 0, y: A4[1], scale: z, color: o.fill ? paint(o.fill) : undefined, borderColor: o.stroke ? paint(o.stroke) : undefined, borderWidth: o.stroke ? o.w : undefined, borderDashArray: o.dash });
      }
    }
  }
}

export async function downloadPlan(plan: Plan, sheet: Sheet | null, grade: string, lang: "tr" | "en", t: Dict) {
  const bytes = await planPdf(plan, sheet, grade, lang, t);
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${plan.title.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "plan"}.pdf`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
