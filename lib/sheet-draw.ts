/**
 * Çalışma kâğıdını tek bir çizim listesine çevirir. Ekrandaki SVG ve indirilen PDF aynı listeyi çizer,
 * bu yüzden ikisi birbirinden farklı olamaz. Ölçüler 794 x 1123 piksellik A4 sayfasınadır.
 */
import { LEVHA, LEVHA_BOX } from "./levha";
import type { Sheet, SheetOf, Tier } from "./sheet";

export type Face = "body" | "bold" | "title";
export type Op =
  | { k: "text"; x: number; y: number; s: string; face: Face; size: number; fill: string; turn?: number }
  | { k: "path"; d: string; fill?: string; stroke?: string; w?: number; dash?: [number, number] }
  | { k: "img"; name: string; x: number; y: number; w: number; h: number };
export type Page = Op[];
export type Measure = (text: string, face: Face, size: number) => number;

export const SHEET = { w: 794, h: 1123 };
/** Yazı tipi, ağırlık ve public/yazi içindeki dosya */
export const SHEET_FACES: Record<Tier, Record<Face, { family: string; weight: number; file: string }>> = {
  ilk: { body: { family: "Andika Kagit", weight: 400, file: "andika-400" }, bold: { family: "Andika Kagit", weight: 700, file: "andika-700" }, title: { family: "Grandstander Kagit", weight: 900, file: "grandstander-900" } },
  orta: { body: { family: "Schibsted Kagit", weight: 400, file: "schibsted-400" }, bold: { family: "Schibsted Kagit", weight: 700, file: "schibsted-700" }, title: { family: "Besley Kagit", weight: 900, file: "besley-900" } },
  lise: { body: { family: "Source Kagit", weight: 400, file: "source-serif-4-400" }, bold: { family: "Source Kagit", weight: 700, file: "source-serif-4-700" }, title: { family: "Besley Kagit", weight: 900, file: "besley-900" } },
};

const INK = "#15161a", RULE = "#8f8c84", PAPER = "#ffffff";
const T = {
  tr: {
    name: ["Adım soyadım", "Ad soyad", "Sınıf"], order: "Kesme sayfasındaki resimleri sırayla yapıştır.", match: "Eşini bul, okları aynı renge boya.", colors: ["kırmızı", "mavi", "sarı"], fill: "Kutudan seç, boşluğa yaz.", label: "Resimdeki numaraların adını yaz.",
    cut: "Kesme sayfası", cards: "Kartları kes. İlk sayfadaki kutulara yapıştır.", wheel: "İki daireyi kes. Beyaz olanı üste koy, ortadan raptiye tak.", tell: "Çarkı çevir, gördüklerini sırasıyla yaz.", tellCards: "Kartlarda ne olduğunu sırasıyla yaz.", here: "burayı kes", mine: ["Benim", "çarkım"], steps: ["Önce", "Sonra", "Daha sonra", "En son"],
    grown: "Büyüklere: Maşalı raptiye kullanın. Daire keserken yardım gerekebilir. Tek yüzlü yazdırın.", grownCards: "Büyüklere: Keserken yardım gerekebilir. Tek yüzlü yazdırın.",
    orta: ["Hatırla", "Uygula", "Günlük yaşama bağla", "Derinleş"], bank: "Kutudaki sözcüklerle boşlukları doldur.", bankLabel: "Numaralı yerlerin adını yaz.", table: "Tabloyu tamamla. İlk satır örnek.", think: ["Bildiğim", "Tahminim", "Kanıtım"], self: ["Kendine", "bak"], marks: ["Evet", "Kısmen", "Hayır"],
    glance: ["Tek", "bakışta"], lise: ["Şemayı oku", "Kavramları sına", "Veriyle düşün", "Savun"], recall: "Kavramları yerleştir", tf: "Doğruysa D, yanlışsa Y yaz. Yanlışı düzelt.", claim: ["İddia", "Kanıt", "Açıklama"], quiz: ["Kendini", "sına"], stuck: "Takılırsan Soru Defteri’ne yaz, birlikte ipucu bulalım.",
  },
  en: {
    name: ["My name", "Name", "Class"], order: "Glue the pictures from the cutting page in order.", match: "Find the pairs. Colour the arrows the same.", colors: ["red", "blue", "yellow"], fill: "Pick a word from the box. Write it.", label: "Write the names for the numbers.",
    cut: "Cutting page", cards: "Cut out the cards. Glue them on the first page.", wheel: "Cut out both circles. Put the white one on top and pin the middle.", tell: "Turn the wheel. Write what you see in order.", tellCards: "Write what happens on the cards in order.", here: "cut here", mine: ["My", "wheel"], steps: ["First", "Next", "Then", "Last"],
    grown: "For grown-ups: use a split pin. Children may need help cutting circles. Print on one side.", grownCards: "For grown-ups: children may need help cutting. Print on one side.",
    orta: ["Remember", "Apply", "Link to daily life", "Go deeper"], bank: "Fill the gaps with words from the box.", bankLabel: "Name the numbered places.", table: "Complete the table. The first row is an example.", think: ["I know", "I think", "My evidence"], self: ["Check", "yourself"], marks: ["Yes", "Partly", "No"],
    glance: ["At a", "glance"], lise: ["Read the diagram", "Test the ideas", "Think with data", "Defend it"], recall: "Place the terms", tf: "Write T for true, F for false. Correct the false ones.", claim: ["Claim", "Evidence", "Reasoning"], quiz: ["Quiz", "yourself"], stuck: "Stuck? Write it in the Question Notebook and we will look for a hint together.",
  },
};

export const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const byName = <X>(list: X[], key: (x: X) => string): X[] => {
  const sorted = [...list].sort((a, b) => key(a).localeCompare(key(b), "tr"));
  // Alfabe sırası doğru sırayla aynı çıkarsa cevap ele verilmesin.
  return sorted.every((x, i) => x === list[i]) ? [...sorted.slice(1), sorted[0]] : sorted;
};
const picture = (icon: string) => `${icon}-b`;

type Style = { face?: Face; size: number; lead?: number; fill?: string; align?: "left" | "center" };

class Pen {
  ops: Op[] = [];
  constructor(private measure: Measure) {}
  width(s: string, face: Face, size: number) { return this.measure(s, face, size); }
  /** "___" yazılacak boşluktur. Dönen değer: kapladığı yükseklik. */
  text(s: string, x: number, y: number, width: number, { face = "body", size, lead = 1.36, fill = INK, align = "left" }: Style, gap = 150): number {
    type Bit = { s: string; w: number; gap?: boolean };
    const space = this.measure(" ", face, size);
    const rows: { words: Bit[][]; w: number }[] = [{ words: [], w: 0 }];
    for (const raw of s.replace(/([\p{L}\d])'(?=\p{L})/gu, "$1’").replace(/\s+/g, " ").trim().split(" ")) {
      // Satırdan uzun tek sözcük bölünür.
      const parts: string[] = [];
      let rest = raw;
      while (!rest.includes("___") && rest.length > 3 && this.measure(rest, face, size) > width) {
        let cut = rest.length - 1;
        while (cut > 1 && this.measure(rest.slice(0, cut), face, size) > width) cut--;
        parts.push(rest.slice(0, cut)); rest = rest.slice(cut);
      }
      for (const word of [...parts, rest]) {
        const bits = word.split(/(___)/).filter(Boolean).map((b): Bit => (b === "___" ? { s: "", w: gap, gap: true } : { s: b, w: this.measure(b, face, size) }));
        const w = bits.reduce((sum, b) => sum + b.w, 0);
        let row = rows[rows.length - 1];
        if (row.words.length && row.w + space + w > width) rows.push((row = { words: [], w: 0 }));
        row.w += (row.words.length ? space : 0) + w;
        row.words.push(bits);
      }
    }
    rows.forEach((row, i) => {
      let at = x + (align === "center" ? (width - row.w) / 2 : 0);
      const base = y + i * size * lead + (size * lead - size) / 2 + size * 0.82;
      let run = "", from = at;
      const flush = () => { if (run.trim()) this.ops.push({ k: "text", x: from, y: base, s: run, face, size, fill }); run = ""; };
      row.words.forEach((bits, n) => {
        if (n) { run += " "; at += space; }
        for (const b of bits) {
          if (b.gap) { flush(); this.ops.push({ k: "path", d: `M${at + 2} ${base + 3}H${at + b.w - 2}`, stroke: INK, w: size > 18 ? 2.2 : 1.4 }); at += b.w; from = at; }
          else { if (!run.trim()) { from = at; run = ""; } run += b.s; at += b.w; }
        }
      });
      flush();
    });
    return rows.length * size * lead;
  }
  /** Verilen yere en çok `most` satırda sığan yazı boyu */
  fit(s: string, face: Face, size: number, width: number, most: number): number {
    for (; size > 15; size -= 2) {
      let rows = 1, w = 0;
      for (const word of s.split(" ")) { const n = this.measure(word, face, size); if (n > width) rows = 99; if (w && w + this.measure(" ", face, size) + n > width) { rows++; w = n; } else w += (w ? this.measure(" ", face, size) : 0) + n; }
      if (rows <= most) return size;
    }
    return size;
  }
  path(d: string, o: { fill?: string; stroke?: string; w?: number; dash?: [number, number] }) { this.ops.push({ k: "path", d, ...o }); }
  img(name: string, x: number, y: number, w: number, h = w) { this.ops.push({ k: "img", name, x, y, w, h }); }
  rules(x: number, y: number, w: number, n: number, gap: number, stroke = RULE) { for (let i = 1; i <= n; i++) this.path(`M${x} ${y + i * gap}H${x + w}`, { stroke, w: 1.2 }); return n * gap; }
  arrow(x: number, y: number) { this.path(`M${x} ${y}H${x + 24}M${x + 15} ${y - 8}L${x + 24} ${y}L${x + 15} ${y + 8}`, { stroke: INK, w: 3.4 }); }
  /** Resim yoksa kartın içine adı yazılır. */
  card(item: { label: string; icon: string }, x: number, y: number, w: number, h: number, size: number) {
    if (item.icon) {
      const side = Math.min(w - 16, h - size * 1.5 - 10);
      this.img(picture(item.icon), x + (w - side) / 2, y + 4, side);
      const s = this.fit(item.label, "body", size, w - 8, 1);
      this.text(item.label, x + 4, y + h - s * 1.5 - 2, w - 8, { size: s, align: "center" });
    } else {
      const s = this.fit(item.label, "bold", size + 3, w - 16, 3);
      const rows = new Pen(this.measure).text(item.label, 0, 0, w - 16, { face: "bold", size: s });
      this.text(item.label, x + 8, y + (h - rows) / 2, w - 16, { face: "bold", size: s, align: "center" });
    }
  }
  /** Numaralı levha: solda resim, sağda sözcük kutusu ve yazma satırları */
  chart(chart: NonNullable<Sheet["chart"]>, lang: "tr" | "en", x: number, y: number, w: number, k: number, size: number): number {
    const { labels } = LEVHA[chart];
    const pw = w * 0.68 * Math.min(1, k * 1.04), z = pw / LEVHA_BOX.w, ph = LEVHA_BOX.h * z, cx = x + pw + 18, cw = w - pw - 18;
    this.img(`levha-${chart}`, x, y, pw, ph);
    labels.forEach((l, i) => {
      if (Math.hypot(l.x - l.a, l.y - l.b) > 14) this.path(`M${x + l.x * z} ${y + l.y * z}L${x + l.a * z} ${y + l.b * z}`, { stroke: INK, w: 1.6 });
      this.path(circle(x + l.a * z, y + l.b * z, 12), { fill: PAPER, stroke: INK, w: 1.6 });
      this.text(String(i + 1), x + l.a * z - 12, y + l.b * z - 10.5, 24, { face: "bold", size: 14.5, lead: 1.4, align: "center" });
    });
    const at = this.ops.length;
    const h = this.text(byName(labels, (l) => l[lang]).map((l) => l[lang]).join(", "), cx + 9, y + 6, cw - 18, { size });
    this.ops.splice(at, 0, { k: "path", d: box(cx, y, cw, h + 12), fill: "#f6e3b8" });
    const gap = Math.min(34, Math.max(size * 1.5, (ph - h - 18) / labels.length));
    labels.forEach((_, i) => { this.text(`${i + 1}.`, cx, y + h + 14 + i * gap, 24, { size }); this.path(`M${cx + 22} ${y + h + 14 + i * gap + size * 1.2}H${cx + cw}`, { stroke: RULE, w: 1.2 }); });
    return Math.max(ph, h + 14 + labels.length * gap);
  }
  words(words: string[], x: number, y: number, w: number, size: number): number {
    let at = x, top = y;
    for (const word of byName(words, (v) => v)) {
      const n = this.measure(word, "body", size) + 28;
      if (at > x && at + n > x + w) { at = x; top += size * 1.9 + 6; }
      this.path(box(at, top, n, size * 1.9), { fill: PAPER, stroke: INK, w: 1.8 });
      this.text(word, at + 14, top + size * 0.27, n, { size });
      at += n + 12;
    }
    return top - y + size * 1.9;
  }
}

/* ---------- 1-4. sınıf ---------- */
const PANEL = ["#fbdc6a", "#a9d3ee", "#f7b7a3", "#b9dca4", "#d5c4ea"];
/** Elle kesilmiş kâğıt kenarı */
const torn = (x: number, y: number, w: number, h: number) => `M${[[0, 4], [w * 0.34, 0], [w * 0.68, 3], [w, 0], [w - 3, h * 0.48], [w, h], [w * 0.58, h - 4], [w * 0.22, h], [3, h - 3], [4, h * 0.52]].map(([a, b]) => `${(x + a).toFixed(1)} ${(y + b).toFixed(1)}`).join("L")}Z`;

function young(sheet: SheetOf<"ilk">, lang: "tr" | "en", measure: Measure, k: number): { pages: Page[]; free: number } {
  const t = T[lang], p = new Pen(measure), size = 21 * k;
  p.img("serit-baslik", 0, 0, SHEET.w, 172);
  p.img("cloud-b", 58, 8, 52); p.img("tree-b", 12, 58, 92); p.img("sun-b", 688, 12, 76); p.img("flower-r", 101, 119, 46); p.img("flower-r", 647, 105, 58); p.img("flower-b", 714, 118, 48);
  const h2 = p.fit(sheet.title, "title", 43, 520, 2), two = p.width(sheet.title, "title", h2) > 520;
  p.text(sheet.title, 128, two ? 8 : 28, 530, { face: "title", size: two ? Math.min(34, h2) : h2, lead: 1.12 });
  p.path("M158 106L560 104L564 145L162 147Z", { fill: PAPER });
  const nameWidth = p.width(t.name[0], "body", 21);
  p.text(t.name[0], 174, 111, 220, { size: 21 }); p.path(`M${184 + nameWidth} 136H546`, { stroke: INK, w: 1.5 });

  let y = 184, n = 0;
  const section = (x: number, w: number, title: string, body: (x: number, y: number, w: number) => number, i = n++) => {
    const at = p.ops.length, top = y;
    const th = Math.max(38, p.text(title, x + 66, top + 13, w - 84, { face: "bold", size, lead: 1.28 }));
    p.path(circle(x + 36, top + 12 + th / 2, 18), { fill: INK });
    p.text(String(i + 1), x + 18, top + 12 + th / 2 - 13, 36, { face: "title", size: 21, lead: 1.36, align: "center", fill: PAPER });
    const bottom = body(x + 18, top + th + 20, w - 36);
    return { bottom, close: (h: number) => p.ops.splice(at, 0, { k: "path", d: torn(x, top, w, h), fill: PANEL[i % PANEL.length] }) };
  };
  const full = (title: string, body: (x: number, y: number, w: number) => number) => { const s = section(18, 758, title, body); s.close(s.bottom + 14 - y); y = s.bottom + 26; };

  const chart = sheet.chart && sheet.chart !== "cycle" ? sheet.chart : null;
  if (chart) full(t.label, (x, top, w) => top + p.chart(chart, lang, x, top, w, k * 0.86, 18 * k));
  else if (sheet.order) full(t.order, (x, top, w) => {
    const count = sheet.order!.items.length, fw = 142, gap = (w - fw * count) / (count - 1), fh = 122 * k;
    sheet.order!.items.forEach((_, i) => {
      p.path(box(x + i * (fw + gap), top, fw, fh), { fill: PAPER, stroke: INK, w: 2.4, dash: [8, 6] });
      p.text(String(i + 1), x + i * (fw + gap) + 9, top + 3, 30, { face: "title", size: 24 });
      if (i < count - 1) p.arrow(x + i * (fw + gap) + fw + gap / 2 - 12, top + fh / 2);
    });
    return top + fh;
  });

  // Yan yana iki etkinlik: önce sağdaki çizilir, soldaki onun boyuna uyar.
  const right = section(374, 402, t.match, (x, top, w) => {
    const COLORS = ["#e2401f", "#2148c7", "#f3c11b"], row = 62 * k;
    const sign = (ax: number, ay: number, fill: string) => p.path(`M${ax} ${ay + 9}H${ax + 27}V${ay}L${ax + 48} ${ay + 15}L${ax + 27} ${ay + 30}V${ay + 21}H${ax}Z`, { fill, stroke: INK, w: 2.2 });
    sheet.match.forEach((m, i) => {
      const at = top + i * row;
      p.path(box(x, at, 66, row - 6), { fill: PAPER });
      // İşlem ya da sayı resmin arkasında kalmaz.
      if (m.icon && !/\d/.test(m.label)) p.img(picture(m.icon), x + 33 - (row - 10) / 2, at + 2, row - 10);
      else { const s = p.fit(m.label, "bold", 17 * k, 60, 2); const rows = new Pen(measure).text(m.label, 0, 0, 60, { face: "bold", size: s, lead: 1.15 }); p.text(m.label, x + 3, at + (row - 6 - rows) / 2, 60, { face: "bold", size: s, lead: 1.15, align: "center" }); }
      sign(x + 74, at + 2, COLORS[i]); p.text(t.colors[i], x + 66, at + 32, 64, { size: 14.5, align: "center" });
    });
    byName(sheet.match, (m) => m.text).forEach((m, i) => {
      const at = top + i * row, s = p.fit(m.text, "body", 18.5 * k, w - 194, 2), rows = new Pen(measure).text(m.text, 0, 0, w - 194, { size: s, lead: 1.18 });
      sign(x + 138, at + 10, PAPER); p.text(m.text, x + 194, at + (row - rows) / 2 - 2, w - 194, { size: s, lead: 1.18 });
    });
    return top + row * 3;
  }, n + 1);
  const left = section(18, 344, sheet.pick.question, (x, top, w) => {
    const h = Math.max(118 * k, right.bottom - top), one = w / 3;
    p.path(box(x, top, w, h), { fill: PAPER });
    // Üç seçenek de aynı resimse ayıran şey yazıdır; resim yerine yazı büyür.
    const same = new Set(sheet.pick.options.map((o) => o.icon)).size < 3;
    byName(sheet.pick.options, (o) => o.label).forEach((o, i) => p.card(same ? { ...o, icon: "" } : o, x + i * one + 3, top + 4, one - 6, h - 8, 16.5 * k));
    return top + h;
  });
  n++;
  const bottom = Math.max(left.bottom, right.bottom);
  left.close(bottom + 12 - y); right.close(bottom + 12 - y); y = bottom + 24;

  full(t.fill, (x, top, w) => {
    let at = top + p.words(sheet.fill.words, x + 48, top, w - 48, size) + 10;
    for (const l of sheet.fill.lines.slice(0, 3)) at += p.text(l, x + 48, at, w - 48, { size: 23 * k, lead: 1.75 }, 170 * k);
    return at;
  });
  const free = SHEET.h - 16 - y;
  full(sheet.draw, (x, top, w) => {
    const h = Math.max(60, SHEET.h - 30 - top);
    p.path(box(x, top, w, h), { fill: PAPER });
    p.img("serit-cimen", x + 1, top + h - 41, w - 2, 40);
    p.img("flower-r", x + w - 94, top + h - 72, 62); p.img("sprout-b", x + 18, top + h - 52, 44);
    p.path(box(x, top, w, h), { stroke: INK, w: 2.4 });
    return top + h;
  });
  const pages = [p.ops];
  if (!chart && sheet.order) pages.push(cutPage(sheet.order.items, lang, measure));
  return { pages, free: free - 170 };
}

/** Kes-yapıştır kartları ve resimler uygunsa dönen çark */
function cutPage(items: { label: string; icon: string }[], lang: "tr" | "en", measure: Measure): Page {
  const t = T[lang], p = new Pen(measure), wheel = items.every((i) => i.icon), n = items.length;
  let step = 0;
  const task = (s: string, y: number) => { p.path(circle(48, y + 18, 18), { fill: INK }); p.text(String(++step), 30, y + 4, 36, { face: "title", size: 21, align: "center", fill: PAPER }); p.text(s, 78, y + 4, 690, { face: "bold", size: 20 }); };
  p.text(t.cut, 30, 24, 700, { face: "title", size: 44, lead: 1.1 });
  task(t.cards, 88);
  const cw = 142, ch = 122, gap = (734 - cw * n) / Math.max(1, n - 1);
  byName(items, (i) => i.label).forEach((item, i) => {
    const x = 30 + i * (cw + gap);
    p.path(box(x, 146, cw, ch), { stroke: INK, w: 2.4, dash: [8, 6] });
    p.card(item, x + 4, 150, cw - 8, ch - 8, 17);
  });
  p.path(box(40, 134, 40, 24), { fill: PAPER });
  p.path(`${circle(49, 140, 4.4)}${circle(49, 152, 4.4)}M53 142.500L78 154M53 149.500L78 138`, { stroke: INK, w: 2.4 });
  let y = 294;
  if (wheel) {
    task(t.wheel, y);
    const cy = y + 218, turn = (Math.PI * 2) / n, spot = (cx: number, r: number, a: number) => `${(cx + Math.cos(a - Math.PI / 2) * r).toFixed(2)} ${(cy + Math.sin(a - Math.PI / 2) * r).toFixed(2)}`;
    items.forEach((item, i) => {
      p.path(`M206 ${cy}L${spot(206, 158, i * turn)}A158 158 0 0 1 ${spot(206, 158, (i + 1) * turn)}Z`, { fill: PANEL[(i + 3) % 4], stroke: INK, w: 2 });
      const m = (i + 0.5) * turn - Math.PI / 2;
      p.img(picture(item.icon), 206 + Math.cos(m) * 94 - 44, cy + Math.sin(m) * 94 - 44, 88);
    });
    p.path(circle(206, cy, 166), { stroke: INK, w: 2, dash: [9, 7] }); p.path(circle(206, cy, 6), { fill: PAPER, stroke: INK, w: 2 });
    p.path(circle(588, cy, 166), { stroke: INK, w: 2, dash: [9, 7] });
    p.path(`M${spot(588, 26, 0.18)}L${spot(588, 150, 0.05)}A150 150 0 0 1 ${spot(588, 150, turn - 0.05)}L${spot(588, 26, turn - 0.18)}Z`, { fill: "#ecebe6", stroke: INK, w: 2, dash: [9, 7] });
    const m = turn / 2 - Math.PI / 2;
    p.text(t.here, 588 + Math.cos(m) * 96 - 60, cy + Math.sin(m) * 96 - 12, 120, { size: 17, align: "center" });
    t.mine.forEach((s, i) => p.text(s, 488, cy + 52 + i * 34, 180, { face: "title", size: 30, lead: 1.1, align: "center" }));
    p.path(circle(588, cy, 6), { fill: PAPER, stroke: INK, w: 2 });
    y = cy + 192;
  }
  task(wheel ? t.tell : t.tellCards, y);
  y += 46;
  const row = Math.min(110, (1072 - y) / n), names = n === 3 ? [t.steps[0], t.steps[1], t.steps[3]] : t.steps;
  names.forEach((s, i) => { const by = y + (i + 1) * row - 14, w = p.width(s, "body", 24); p.text(s, 78, by - 27, 200, { size: 24 }); p.path(`M${92 + w} ${by}H760`, { stroke: INK, w: 2 }); if (row > 84) p.path(`M78 ${by - row / 2 + 4}H760`.replace("M78", `M${92 + w}`), { stroke: INK, w: 2 }); });
  p.path("M30 1080H764", { stroke: INK, w: 1.4 });
  p.text(wheel ? t.grown : t.grownCards, 30, 1085, 734, { size: 15.5 });
  return p.ops;
}

/* ---------- 5-8 ve 9-12. sınıf ---------- */
function header(p: Pen, title: string, lang: "tr" | "en", color: string, size: number): number {
  const t = T[lang], single = p.fit(title, "title", size, 372, 1), h2 = single > size * 0.75 ? single : p.fit(title, "title", size, 372, 2);
  const h = p.text(title, 20, 20, 380, { face: "title", size: h2, lead: 1.12, fill: color });
  const y = 20 + Math.max(h, 40), a = p.width(t.name[1], "body", 15), b = p.width(t.name[2], "body", 15);
  p.text(t.name[1], 414, y - 25, 90, { size: 15 }); p.path(`M${422 + a} ${y - 6}H648`, { stroke: INK, w: 1.3 });
  p.text(t.name[2], 660, y - 25, 60, { size: 15 }); p.path(`M${668 + b} ${y - 6}H774`, { stroke: INK, w: 1.3 });
  return y + 12;
}
function gaps(p: Pen, fill: { words: string[]; lines: string[] }, x: number, y: number, w: number, size: number): number {
  let at = y + p.words(fill.words, x, y, w, size) + 8;
  fill.lines.forEach((l, i) => { p.text(`${i + 1}.`, x, at, 24, { face: "bold", size, lead: 1.75 }); at += p.text(l, x + 24, at, w - 24, { size, lead: 1.75 }, size * 8.5); });
  return at - y;
}

function middle(sheet: SheetOf<"orta">, lang: "tr" | "en", measure: Measure, k: number, extra: number): { pages: Page[]; free: number } {
  const t = T[lang], p = new Pen(measure), size = 16 * k;
  let y = header(p, sheet.title, lang, "#2b2560", 40);
  const head = (n: number, color: string, hint: string, x: number, w: number, top: number) => {
    p.path(box(x, top, 38, 36), { fill: color }); p.text(String(n), x, top + 4, 38, { face: "title", size: 20, align: "center", fill: PAPER });
    p.text(t.orta[n - 1], x + 48, top + 5, w - 48, { face: "bold", size: 19, fill: color });
    if (hint) p.text(hint, x + 62 + p.width(t.orta[n - 1], "bold", 19), top + 8, w, { size: 15.5 });
    p.path(`M${x} ${top + 37.5}H${x + w}`, { stroke: color, w: 3 });
    return top + 50;
  };
  y = head(1, "#2148c7", sheet.chart ? t.bankLabel : t.bank, 20, 754, y);
  // Levhası olmayan konuda boşlukların yanına konunun çizimleri gelir.
  const shown = sheet.chart ? 0 : sheet.icons.length;
  sheet.icons.slice(0, shown).forEach((icon, i) => p.img(picture(icon), 774 - (shown - i) * 124, y + 22, 112));
  y += sheet.chart ? p.chart(sheet.chart, lang, 20, y, 754, k, 15.5 * k) : gaps(p, sheet.fill, 20, y, 754 - shown * 128, size);
  y = head(2, "#27733a", t.table, 20, 754, y + 16);
  const { columns, example, rows } = sheet.table, cols = columns.length, first = 754 * (cols === 3 ? 0.28 : 0.22), rest = (754 - first) / (cols - 1);
  const cell = (c: number) => ({ x: 20 + (c ? first + (c - 1) * rest : 0), w: c ? rest : first });
  const tallest = (cells: string[], face: Face, s: number) => Math.max(...cells.map((v, c) => new Pen(measure).text(v, 0, 0, cell(c).w - 18, { face, size: s, lead: 1.2 })));
  const table = [{ cells: columns, face: "bold" as Face, fill: INK }, { cells: example, face: "body" as Face, fill: "#27633a" }, ...rows.map((r) => ({ cells: [r], face: "body" as Face, fill: INK }))];
  table.forEach((r, i) => {
    const s = i ? 15.5 * k : 14.5 * k, h = tallest(r.cells, r.face, s) + 13 + (i > 1 ? extra * 0.12 : 0);
    if (!i) p.path(box(20, y, 754, h), { fill: "#dcebd9" });
    for (let c = 0; c < cols; c++) { const { x, w } = cell(c); p.path(box(x, y, w, h), { stroke: "#27733a", w: 1.2 }); if (r.cells[c]) p.text(r.cells[c], x + 9, y + 6, w - 18, { face: r.face, size: s, lead: 1.2, fill: r.fill }); }
    y += h;
  });
  y += 16;
  const half = 366, right = 408;
  const a = head(3, "#c2500a", "", 20, half, y), b = head(4, "#6a2c82", "", right, half, y);
  const ah = p.text(sheet.life, 20, a, half, { size: 15.5 * k }) + 10, bh = p.text(sheet.deep, right, b, half, { size: 15.5 * k }) + 10;
  const work = 96 + extra * 0.7, end = Math.max(a + ah, b + bh) + work;
  const grid = Math.max(4, Math.floor((end - a - ah) / 16.6)) * 16.6;
  const cut = 22;
  for (let i = 0; i <= cut; i++) p.path(`M${20 + (i * half) / cut} ${a + ah}V${a + ah + grid}`, { stroke: "#cfccc2", w: 0.9 });
  for (let i = 0; i <= Math.round(grid / 16.6); i++) p.path(`M20 ${a + ah + i * 16.6}H${20 + half}`, { stroke: "#cfccc2", w: 0.9 });
  t.think.forEach((s, i) => { const x = right + i * 125; p.path(box(x, b + bh, 104, end - b - bh - 2), { stroke: "#6a2c82", w: 1.7 }); p.text(s, x + 7, b + bh + 5, 96, { face: "bold", size: 13.5, fill: "#6a2c82" }); if (i < 2) p.path(`M${x + 107} ${(b + bh + end) / 2}H${x + 121}M${x + 116} ${(b + bh + end) / 2 - 5}L${x + 121} ${(b + bh + end) / 2}L${x + 116} ${(b + bh + end) / 2 + 5}`, { stroke: INK, w: 2.2 }); });
  y = end + 16;
  const selfRows = sheet.self.map((s) => new Pen(measure).text(s, 0, 0, 356, { size: 15 * k }));
  const selfH = 40 + selfRows.reduce((sum, h) => sum + Math.max(27, h + 6), 0), top = SHEET.h - 18 - selfH;
  p.path(box(20, top, 754, selfH), { fill: "#fbdc6a" });
  t.self.forEach((s, i) => p.text(s, 34, top + selfH / 2 - 24 + i * 24, 124, { face: "title", size: 21, lead: 1.1 }));
  t.marks.forEach((s, i) => p.text(s, 536 + i * 76, top + 8, 76, { face: "bold", size: 14, align: "center" }));
  let at = top + 32;
  sheet.self.forEach((s, i) => { const h = Math.max(27, selfRows[i] + 6); p.text(s, 166, at + 2, 356, { size: 15 * k }); for (let c = 0; c < 3; c++) p.path(box(564 + c * 76, at + 3, 19, 19), { fill: PAPER, stroke: INK, w: 1.9 }); at += h; });
  return { pages: [p.ops], free: top - y };
}

function high(sheet: SheetOf<"lise">, lang: "tr" | "en", measure: Measure, k: number, extra: number): { pages: Page[]; free: number } {
  const t = T[lang], p = new Pen(measure), size = 15 * k, C = ["#1d4f8c", "#27633a", "#b4500f", "#5b2f7d"];
  let y = header(p, sheet.title, lang, INK, 36);
  const cw = 222, tops = sheet.summary.map((s) => new Pen(measure).text(s.term, 0, 0, cw - 22, { face: "bold", size: 16 * k, lead: 1.25 }) + new Pen(measure).text(s.text, 0, 0, cw - 22, { size: 14 * k, lead: 1.3 }));
  const sh = Math.max(...tops) + 20;
  p.path(box(20, y, 88, sh), { fill: INK });
  t.glance.forEach((s, i) => p.text(s, 20, y + sh / 2 - 21 + i * 21, 88, { face: "title", size: 17, lead: 1.2, fill: PAPER, align: "center" }));
  sheet.summary.forEach((s, i) => { const x = 108 + i * cw; const h = p.text(s.term, x + 11, y + 9, cw - 22, { face: "bold", size: 16 * k, lead: 1.25 }); p.text(s.text, x + 11, y + 9 + h, cw - 22, { size: 14 * k, lead: 1.3 }); if (i) p.path(`M${x} ${y}V${y + sh}`, { stroke: INK, w: 1.2 }); });
  p.path(box(20, y, 754, sh), { stroke: INK, w: 2 });
  y += sh + 11;
  const frame = (n: number, title: string, x: number, w: number, top: number, body: (x: number, y: number, w: number) => number) => {
    p.path(box(x, top, w, 31), { fill: C[n - 1] }); p.text(`${n}   ${title}`, x + 12, top + 3.5, w - 20, { face: "title", size: 16.5, fill: PAPER });
    return { bottom: body(x + 12, top + 41, w - 24), close: (bottom: number) => p.path(box(x, top, w, bottom - top), { stroke: C[n - 1], w: 1.5 }) };
  };
  const one = frame(1, sheet.chart ? t.lise[0] : t.recall, 20, 754, y, (x, top, w) => {
    let at = top + (sheet.chart ? p.chart(sheet.chart, lang, x, top, w, k, 14 * k) : gaps(p, sheet.fill, x, top, w, size)) + 8;
    at += p.text(sheet.explain, x, at, w, { size });
    return at + p.rules(x, at, w, 2, 24 + extra * 0.06) + 12;
  });
  one.close(one.bottom); y = one.bottom + 11;
  const two = frame(2, t.lise[1], 20, 371, y, (x, top, w) => {
    let at = top + p.text(t.tf, x, top, w, { size: 14.5 * k }) + 3;
    for (const s of sheet.check) { p.text("(", x, at, 12, { size, lead: 1.3 }); p.text(")", x + 25, at, 12, { size, lead: 1.3 }); at += p.text(s, x + 38, at, w - 38, { size, lead: 1.3 }); at += p.rules(x, at, w, 1, 20 + extra * 0.05) + 5; }
    return at + 6;
  });
  const three = frame(3, t.lise[2], 403, 371, y, (x, top, w) => {
    let at = top + p.text(sheet.data.text, x, top, w, { size, lead: 1.3 }) + 4;
    for (const [i, s] of [sheet.data.a, sheet.data.b].entries()) { at += p.text(`${"ab"[i]}) ${s.replace(/^[ab][).]\s*/, "")}`, x, at, w, { size, lead: 1.3 }); at += p.rules(x, at, w, 1 + i, 23 + extra * 0.05) + 6; }
    return at + 5;
  });
  const both = Math.max(two.bottom, three.bottom);
  two.close(both); three.close(both); y = both + 11;
  const four = frame(4, t.lise[3], 20, 754, y, (x, top, w) => {
    const cols = [0, 0.27, 0.63, 1].map((v) => x + v * w), h = Math.max(74 + extra * 0.25, new Pen(measure).text(sheet.claim, 0, 0, cols[1] - x - 18, { size, lead: 1.3 }) + 14);
    p.path(box(x, top, w, 28), { fill: "#e9ddf1" });
    t.claim.forEach((s, i) => { p.text(s, cols[i] + 9, top + 3.5, 200, { face: "bold", size: 15 }); p.path(box(cols[i], top, cols[i + 1] - cols[i], 28 + h), { stroke: C[3], w: 1.2 }); });
    p.path(`M${x} ${top + 28}H${x + w}`, { stroke: C[3], w: 1.2 });
    p.text(sheet.claim, x + 9, top + 34, cols[1] - x - 18, { size, lead: 1.3 });
    p.text("1", cols[1] + 9, top + 34, 20, { face: "bold", size }); p.text("2", cols[1] + 9, top + 34 + h / 2, 20, { face: "bold", size });
    return top + 28 + h + 11;
  });
  four.close(four.bottom); y = four.bottom + 11;
  const rows = sheet.quiz.map((q) => new Pen(measure).text(q, 0, 0, 432, { size, lead: 1.3 }));
  const qh = Math.max(80, rows.reduce((a, b) => a + b + 3, 0)) + 14, top = SHEET.h - 16 - qh;
  p.path(`M20 ${top}H774`, { stroke: INK, w: 3 });
  t.quiz.forEach((s, i) => p.text(s, 20, top + qh / 2 - 18 + i * 22, 106, { face: "title", size: 18, lead: 1.15 }));
  let at = top + 11;
  sheet.quiz.forEach((q, i) => { p.text(`${i + 1}.`, 134, at, 20, { face: "bold", size, lead: 1.3 }); p.text(q, 156, at, 432, { size, lead: 1.3 }); at += rows[i] + 3; });
  const note = new Pen(measure).text(t.stuck, 0, 0, 152, { size: 13.5 });
  p.path(box(602, top + (qh - note) / 2 - 5, 172, note + 14), { fill: "#f6e3b8" }); p.text(t.stuck, 612, top + (qh - note) / 2 + 2, 152, { size: 13.5 });
  return { pages: [p.ops], free: top - 8 - y };
}

/** Uzun metinde yazı küçülür, kısa metinde artan yer yazma alanına gider; kâğıt her durumda tek sayfaya sığar. */
export function drawSheet(sheet: Sheet, measure: Measure): Page[] {
  const { lang } = sheet;
  const draw = (k: number, extra: number) => (sheet.tier === "ilk" ? young(sheet, lang, measure, k) : sheet.tier === "orta" ? middle(sheet, lang, measure, k, extra) : high(sheet, lang, measure, k, extra));
  let k = 1, done = draw(k, 0);
  while (done.free < 0 && k > 0.7) done = draw((k -= 0.05), 0);
  // Pay, katsayıların toplamı 1'i geçmediği için taşma yapmaz; yine de sığmazsa sade hâli kalır.
  if (sheet.tier !== "ilk" && done.free > 12) { const roomy = draw(k, Math.min(300, done.free * (sheet.tier === "orta" ? 1.02 : 1.25))); if (roomy.free >= 0) done = roomy; }
  return done.pages;
}
