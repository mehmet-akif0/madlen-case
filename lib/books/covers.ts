// Kapaklar ve iç sayfalar. Hepsi tuvale (canvas) kodla çizilir, hazır görsel kullanılmaz.
import type { BookTexts } from "./texts";

export const COLORS = ["#e2401f", "#2148c7", "#f3c11b"] as const;
/** Kitapların en, boy ve kalınlıkları (sahne birimi). */
export const SIZES = [[1.32, 1.9, 0.2], [1.24, 1.74, 0.15], [1.32, 1.86, 0.25]] as const;

const INK = "#15161a";
const PAPER = "#faf8f2";
const PEN = "#d5231a";
const MARGIN = 96;
type G = CanvasRenderingContext2D;
type Draw = (g: G, w: number, h: number) => void;

let fonts = { display: "Georgia, serif", body: "Arial, sans-serif" };

/** Sitedeki yazı tiplerini tuvalde de kullanır. Yüklenmeleri 3 saniyeyi geçerse beklemez. */
export async function loadFonts() {
  const css = getComputedStyle(document.documentElement);
  fonts = {
    display: css.getPropertyValue("--font-besley") || fonts.display,
    body: css.getPropertyValue("--font-schibsted") || fonts.body,
  };
  const all = [display(900, 40), display(500, 40), body(500, 40), body(700, 40)].map((f) => document.fonts.load(f, "abğışçöüİ"));
  await Promise.race([Promise.allSettled(all), new Promise((r) => setTimeout(r, 3000))]);
}

const display = (weight: number, size: number) => `${weight} ${size}px ${fonts.display}`;
const body = (weight: number, size: number) => `${weight} ${size}px ${fonts.body}`;

function canvas(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = Math.round(h);
  return [c, c.getContext("2d", { willReadFrequently: true })!];
}

function split(g: G, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

/** Metni satırlara bölüp yazar, sıradaki satırın yerini döner. */
function wrap(g: G, text: string, x: number, y: number, width: number, lineHeight: number) {
  for (const line of split(g, text, width)) {
    g.fillText(line, x, y, width);
    y += lineHeight;
  }
  return y;
}

const spacing = (g: G, px: number) => {
  g.letterSpacing = `${px}px`;
};

export function drawCover(i: number, ratio: number, topic: string, text: BookTexts) {
  const W = 1024;
  const H = W * ratio;
  const [c, g] = canvas(W, H);
  g.fillStyle = COLORS[i];
  g.fillRect(0, 0, W, H);
  [lessonCover, chatCover, essayCover][i](g, W, H, topic, text);

  // Kapağın menteşe izi
  const hinge = g.createLinearGradient(22, 0, 74, 0);
  hinge.addColorStop(0, "rgba(0,0,0,0)");
  hinge.addColorStop(0.4, "rgba(0,0,0,.3)");
  hinge.addColorStop(0.62, "rgba(0,0,0,.12)");
  hinge.addColorStop(0.8, "rgba(255,255,255,.22)");
  hinge.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = hinge;
  g.fillRect(22, 0, 52, H);

  // Baskı dokusu
  const image = g.getImageData(0, 0, W, c.height);
  const p = image.data;
  for (let k = 0; k < p.length; k += 4) {
    const n = (Math.random() - 0.5) * 10;
    p[k] += n;
    p[k + 1] += n;
    p[k + 2] += n;
  }
  g.putImageData(image, 0, 0);
  return c;
}

/** Beş slayt, öne doğru büyüyen basamaklar. Konu en öndeki slaytta yazar. */
function lessonCover(g: G, W: number, H: number, topic: string, text: BookTexts) {
  g.fillStyle = "#fff";
  spacing(g, -7);
  g.font = display(900, 178);
  text.lessonCover.forEach((line, n) => g.fillText(line, 92, 232 + n * 166, W - 160));

  const front = { w: 842, h: 842 * 0.5625, x: W - 92 - 842, y: H - 92 - 842 * 0.5625 };
  ["#7c1509", INK, "#ffb7a3", "#f6d13c", "#fff"].forEach((color, k) => {
    const w = 330 + k * 128;
    g.fillStyle = color;
    g.fillRect(W - 92 - w, 500 + (k * (front.y - 500)) / 4, w, w * 0.5625);
  });

  const { x, y, w, h } = front;
  const arc = (color: string, from: number, to: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x + w * 0.74, y + h * 0.5, h * 0.3, from, to);
    g.fill();
  };
  arc(COLORS[0], 0, 7);
  arc(INK, -Math.PI / 2, Math.PI / 2);

  if (!topic) {
    [[0.36, 46], [0.3, 20], [0.33, 20], [0.22, 20]].forEach(([a, b], n) => g.fillRect(x + 56, y + 92 + n * 68 + (n ? 28 : 0), w * a, b));
    return;
  }
  // Uzun konu slayta sığana kadar küçülür.
  const width = w * 0.45;
  const limit = h - 120;
  let size = 72;
  spacing(g, -2);
  for (; size > 36; size -= 4) {
    g.font = display(900, size);
    const lines = split(g, topic, width);
    if (lines.length * size * 1.05 <= limit && lines.every((l) => g.measureText(l).width <= width)) break;
  }
  let next = wrap(g, topic, x + 50, y + 62 + size, width, size * 1.05);
  for (let n = 0; n < 2 && next < y + h - 50; n++, next += 46) g.fillRect(x + 54, next - size * 0.3, w * (n ? 0.22 : 0.32), 16);
}

/** Çizgili defterden çıkan soru işareti. */
function chatCover(g: G, W: number, H: number, topic: string, text: BookTexts) {
  const cx = 520;
  const cy = H * 0.3;
  const r = 212;
  for (let k = 0; k < 7; k++) {
    g.lineWidth = 294 - k * 42;
    g.strokeStyle = k % 2 ? COLORS[1] : "#fff";
    g.beginPath();
    g.arc(cx, cy, r, Math.PI * 1.02, Math.PI * 0.36);
    g.bezierCurveTo(cx + 30, cy + r + 60, cx, cy + r + 90, cx, cy + r + 232);
    g.stroke();
  }
  for (let k = 0; k < 4; k++) {
    g.fillStyle = k % 2 ? COLORS[1] : "#ff8d6b";
    g.beginPath();
    g.arc(cx, cy + r + 366, 112 - k * 30, 0, 7);
    g.fill();
  }
  g.fillStyle = "#fff";
  spacing(g, -5);
  g.font = display(900, 142);
  g.fillText(text.names[1], 84, H - (topic ? 150 : 92), W - 168);
  if (topic) bottomTopic(g, topic, H - 66, W, "#ffc4b1");
}

/** Kırmızı kalemle okunmuş bir yazı. */
function essayCover(g: G, W: number, H: number, topic: string, text: BookTexts) {
  g.fillStyle = INK;
  spacing(g, -5);
  g.font = display(900, 146);
  g.fillText(text.names[2], 84, 220, W - 168);
  const top = 360;
  const step = (H - top - 150) / 7;
  [760, 840, 560, 800, 700, 840, 380].forEach((w, n) => g.fillRect(92, top + n * step, w, 56));

  g.strokeStyle = PEN;
  g.lineCap = g.lineJoin = "round";
  g.lineWidth = 17;
  g.beginPath();
  for (let t = 0; t <= 1; t += 0.01) {
    const a = -2.4 + t * 7.1;
    g.lineTo(430 + Math.cos(a) * (300 + t * 34), top + 2 * step + 28 + Math.sin(a) * (92 + t * 16));
  }
  g.stroke();
  squiggle(g, 300, top + 4 * step + 94, 490, 19, 13);
  g.lineWidth = 30;
  g.beginPath();
  g.moveTo(600, top + 6 * step + 10);
  g.lineTo(690, top + 6 * step + 104);
  g.quadraticCurveTo(770, top + 6 * step - 70, 930, top + 6 * step - 190);
  g.stroke();
  if (topic) bottomTopic(g, topic, H - 62, W, INK);
}

function bottomTopic(g: G, topic: string, y: number, W: number, color: string) {
  spacing(g, 0);
  g.fillStyle = color;
  let size = 58;
  do g.font = body(700, size);
  while (g.measureText(topic).width > W - 184 && (size -= 2) > 32);
  g.fillText(topic, 92, y, W - 184);
}

function squiggle(g: G, x: number, y: number, width: number, period: number, height: number) {
  g.beginPath();
  for (let d = 0; d <= width; d += 3) g.lineTo(x + d, y + Math.sin(d / period) * height);
  g.stroke();
}

export function drawSpine(i: number, name: string, h: number, t: number) {
  const H = 1400;
  const W = Math.round((H * t) / h);
  const [c, g] = canvas(W, H);
  g.fillStyle = COLORS[i];
  g.fillRect(0, 0, W, H);
  g.translate(W * 0.7, H / 2);
  g.rotate(Math.PI / 2);
  g.fillStyle = i === 2 ? INK : "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  spacing(g, -2);
  g.font = display(900, Math.min(84, W * 0.44));
  g.fillText(name, 0, 4);
  return c;
}

/** Bez cilt dokusu (kabartma haritası). */
export function drawCloth() {
  const [c, g] = canvas(256, 256);
  const d = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const v = 128 + ((x >> 1) % 2 ^ (y >> 1) % 2 ? 34 : -34) + (Math.random() - 0.5) * 70;
      d.data.set([v, v, v, 255], (y * 256 + x) * 4);
    }
  g.putImageData(d, 0, 0);
  return c;
}

/** Üst üste duran sayfaların kenarı. */
export function drawEdge(horizontal: boolean) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#f0ebdf";
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 256; k += 2) {
    g.fillStyle = `rgba(96,78,52,${0.05 + Math.random() * 0.2})`;
    if (horizontal) g.fillRect(0, k, 256, 1);
    else g.fillRect(k, 0, 1, 256);
  }
  return c;
}

export function drawPage(ratio: number, draw: Draw, left = false) {
  const W = 1000;
  const H = W * ratio;
  const [c, g] = canvas(W, H);
  g.fillStyle = PAPER;
  g.fillRect(0, 0, W, H);
  g.fillStyle = INK;
  draw(g, W, H);
  // Cilde doğru koyulaşan gölge
  const m = left ? g.createLinearGradient(W, 0, W - 190, 0) : g.createLinearGradient(0, 0, 190, 0);
  m.addColorStop(0, "rgba(60,44,24,.42)");
  m.addColorStop(0.25, "rgba(60,44,24,.15)");
  m.addColorStop(1, "rgba(60,44,24,0)");
  g.fillStyle = m;
  g.fillRect(0, 0, W, H);
  return c;
}

export const titlePage = (name: string): Draw => (g, W, H) => {
  g.textAlign = "center";
  g.font = display(900, 96);
  g.fillText(name, W / 2, H * 0.4, 800);
};

export const ruledPage: Draw = (g) => {
  g.fillStyle = "#b9b4a8";
  for (let k = 0; k < 17; k++) g.fillRect(MARGIN, 190 + k * 66, k % 6 === 5 ? 430 : 800, 13);
};

function heading(g: G, text: string, y: number, size = 92) {
  g.fillStyle = INK;
  spacing(g, -3);
  g.font = display(900, size);
  g.fillText(text, MARGIN, y, 810);
  spacing(g, 0);
}

function sampleNote(g: G, H: number, text: string) {
  g.fillStyle = "#6b675d";
  g.font = body(700, 34);
  g.fillText(text, MARGIN, H - 70);
}

/** Her kitabın açıldığında görünen sol ve sağ sayfası. */
export function samplePages(t: BookTexts): [Draw, Draw][] {
  const { lesson, chat, essay } = t;
  return [
    [
      (g, _w, H) => {
        heading(g, lesson.title, 210, 112);
        g.font = body(700, 42);
        g.fillText(lesson.meta, MARGIN, 284);
        heading(g, lesson.goals, 442, 58);
        g.font = body(700, 44);
        let y = 520;
        for (const goal of lesson.goalList) y = wrap(g, goal, MARGIN, y, 800, 58) + 18;
        heading(g, lesson.concepts, y + 74, 58);
        g.font = body(700, 44);
        g.fillStyle = "#ac2a0f";
        g.fillText(lesson.conceptList, MARGIN, y + 152, 800);
        sampleNote(g, H, t.sample);
      },
      (g) => {
        heading(g, lesson.slides, 190, 76);
        lesson.slideList.forEach((title, k) => slideThumb(g, k, title));
        g.font = body(700, 34);
        g.fillText(lesson.talk, MARGIN + 414, 926);
        wrap(g, lesson.question, MARGIN + 414, 976, 380, 46);
      },
    ],
    [
      (g, W, H) => {
        heading(g, chat.title, 200, 96);
        g.font = body(700, 42);
        g.fillText(chat.meta, MARGIN, 270);
        let y = 350;
        chat.bubbles.forEach((text, n) => {
          y = bubble(g, W, text, y, n % 2 ? 700 : 560, n % 2 === 0);
        });
        sampleNote(g, H, t.sample);
      },
      (g) => {
        heading(g, chat.hints, 200, 82);
        chat.hintList.forEach((hint, n) => {
          const y = 350 + n * 290;
          g.fillStyle = COLORS[1];
          g.font = display(900, 190);
          g.fillText(String(n + 1), MARGIN, y + 130);
          g.fillStyle = INK;
          g.font = body(700, 46);
          wrap(g, hint, MARGIN + 190, y + 38, 600, 60);
        });
      },
    ],
    [
      (g, _w, H) => {
        heading(g, essay.title, 200, 92);
        g.font = display(500, 45);
        const width = essay.lines.map((line, k) => {
          g.fillText(line, MARGIN, 320 + k * 92);
          return g.measureText(line).width;
        });
        g.strokeStyle = PEN;
        g.lineWidth = 7;
        g.lineCap = "round";
        squiggle(g, MARGIN, 342 + 3 * 92, width[3], 9, 6);
        squiggle(g, MARGIN, 342 + 6 * 92, width[6] * 0.45, 9, 6);
        g.beginPath();
        g.ellipse(MARGIN + width[4] / 2, 304 + 4 * 92, width[4] / 2 + 34, 50, -0.02, 0, 6.6);
        g.stroke();
        g.fillStyle = "#b01810";
        g.font = body(700, 38);
        essay.margin.forEach((note, n) => g.fillText(note, MARGIN + 36, 1140 + n * 60));
        sampleNote(g, H, t.sample);
      },
      (g, W) => {
        heading(g, essay.scores, 200, 92);
        essay.scoreList.forEach(([label, score], k) => {
          const y = 320 + k * 122;
          g.fillStyle = INK;
          g.font = body(700, 46);
          g.fillText(label, MARGIN, y);
          g.fillText(`${score} / 5`, W - MARGIN - 110, y);
          for (let q = 0; q < 5; q++) {
            g.fillStyle = q < score ? COLORS[2] : "#e4e0d4";
            g.fillRect(MARGIN + q * 164, y + 24, 150, 26);
          }
        });
        heading(g, essay.note, 900, 58);
        g.font = body(700, 45);
        wrap(g, essay.noteText, MARGIN, 980, 800, 60);
      },
    ],
  ];
}

function bubble(g: G, W: number, text: string, y: number, width: number, student: boolean) {
  g.font = body(700, 46);
  const height = split(g, text, width - 88).length * 60 + 60;
  const x = student ? W - MARGIN - width : MARGIN;
  g.fillStyle = student ? COLORS[1] : "#dde4fa";
  g.beginPath();
  g.roundRect(x, y, width, height, 26);
  g.fill();
  g.fillStyle = student ? "#fff" : INK;
  wrap(g, text, x + 44, y + 76, width - 88, 60);
  return y + height + 36;
}

function slideThumb(g: G, k: number, title: string) {
  const w = 390;
  const h = 219;
  const x = MARGIN + (k % 2) * 414;
  const y = 250 + (k >> 1) * 318;
  g.fillStyle = [COLORS[0], INK, "#ffb7a3", "#f6d13c", "#fff"][k];
  g.fillRect(x, y, w, h);
  g.fillStyle = g.strokeStyle = k === 1 ? "#fff" : INK;
  g.lineWidth = 9;
  if (k === 0) {
    g.beginPath();
    g.ellipse(x + w / 2, y + h / 2, 112, 58, -0.45, 0, 7);
    g.fill();
    g.strokeStyle = COLORS[0];
    g.beginPath();
    g.moveTo(x + 90, y + 162);
    g.lineTo(x + 290, y + 62);
    g.stroke();
  } else if (k === 1) {
    [90, 195, 300].forEach((cx, n) => {
      g.beginPath();
      g.arc(x + cx, y + h / 2, 36, 0, 7);
      if (n === 1) g.fill();
      else g.stroke();
    });
  } else if (k === 2) {
    for (let n = 0; n < 12; n++) g.fillRect(x + 66 + (n % 4) * 68, y + 58 + Math.floor(n / 4) * 36, 54, 24);
  } else if (k === 3) {
    [40, 78, 118, 136].forEach((v, n) => g.fillRect(x + 70 + n * 66, y + 178 - v, 46, v));
  } else {
    g.lineWidth = 5;
    g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    [250, 190, 220].forEach((v, n) => g.fillRect(x + 62, y + 62 + n * 42, v, 16));
  }
  g.fillStyle = INK;
  g.font = body(700, 34);
  g.fillText(title, x, y + h + 46, w);
}
