/**
 * Slayt dünyaları: her ders konusuna uyan bir renk takımı ve elle çizilmiş bir arka plan.
 * Yapay zekâ yalnızca dünyanın adını seçer. Çizimler burada durduğu için her derste düzgün görünür
 * ve kitaptaki önizleme ile PowerPoint aynı arka planı kullanır.
 */
export const WORLDS = ["nature", "water", "space", "earth", "history", "numbers", "lab", "body", "society", "words", "arts", "tech"] as const;
export type World = (typeof WORLDS)[number];

/** main üstüne beyaz, pop ve bg üstüne koyu yazı gelir (kontrast en az 4,5). */
export type Palette = { bg: string; main: string; soft: string; pop: string; alt: string };
export const INK = "#15161a";

export const PALETTES: Record<World, Palette> = {
  nature: { bg: "#eef4e6", main: "#1f6b3a", soft: "#cfe3bd", pop: "#f4c22e", alt: "#6fae4a" },
  water: { bg: "#e6f2f7", main: "#135e8c", soft: "#bcdcea", pop: "#ffcf4a", alt: "#4fa3c7" },
  space: { bg: "#eceaf6", main: "#2b2560", soft: "#cdc8ea", pop: "#ff9d5c", alt: "#7a6fd0" },
  earth: { bg: "#f6ece3", main: "#8a3f1d", soft: "#ecccb2", pop: "#f2b441", alt: "#c9713f" },
  history: { bg: "#f5eaeb", main: "#7b2436", soft: "#e5c5c9", pop: "#e9b949", alt: "#b5596a" },
  numbers: { bg: "#ebeef8", main: "#2747b8", soft: "#c6d0f2", pop: "#ffb938", alt: "#6d87e0" },
  lab: { bg: "#e6f5f1", main: "#0f6a60", soft: "#b9e0d7", pop: "#ff9a78", alt: "#3fa898" },
  body: { bg: "#fcebea", main: "#a52a3a", soft: "#f5c6c4", pop: "#ffc65c", alt: "#df6d6f" },
  society: { bg: "#eef0ee", main: "#3f4a5c", soft: "#d0d6d6", pop: "#f7955a", alt: "#7d8ba1" },
  words: { bg: "#f3ecf7", main: "#6a2c82", soft: "#dcc6e8", pop: "#ffc94d", alt: "#a66cc0" },
  arts: { bg: "#fdebf1", main: "#9c2262", soft: "#f6c2d6", pop: "#5ccbc1", alt: "#d7608f" },
  tech: { bg: "#e8f1f2", main: "#134d5c", soft: "#c0dbdf", pop: "#c8e04a", alt: "#4b919f" },
};

/** a: gövde, b: ikinci renk, p: vurgu, l: açık yüzey, k: en koyu */
type Tones = { a: string; b: string; p: string; l: string; k: string };

const circle = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const line = (d: string, stroke: string, w = 8) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const leaf = (x: number, y: number, size: number, angle: number, fill: string, vein: string) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size / 100})"><path d="M0 0C18-44 72-46 100 0C72 34 18 30 0 0Z" fill="${fill}"/><path d="M0 0H78" stroke="${vein}" stroke-width="3.5" stroke-linecap="round"/></g>`;
const star = (x: number, y: number, r: number, fill: string) =>
  shape(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, fill);
const wave = (y: number, fill: string, shift = 0) =>
  shape(`M${-60 + shift} ${y}${range(6).map(() => "q25 -34 50 0t50 0").join("")}V400H${-60 + shift}Z`, fill);

/** Ana çizim. 400 x 400 kutuda, tabanı aşağıda. */
const ART: Record<World, (t: Tones) => string> = {
  nature: ({ a, b, p, l, k }) =>
    circle(292, 96, 62, p) + line("M200 400C196 300 206 210 198 92", a, 11) +
    leaf(200, 330, 165, -24, a, l) + leaf(200, 300, 160, 203, b, l) + leaf(203, 230, 140, -38, b, l) + leaf(202, 208, 132, 214, a, l) + leaf(199, 128, 104, -58, a, l) + leaf(199, 122, 92, 236, b, l) +
    shape("M70 400Q200 338 330 400Z", k),
  water: ({ a, b, p, l }) =>
    circle(286, 104, 66, p) + circle(110, 134, 44, l) + circle(166, 108, 58, l) + circle(226, 138, 42, l) + rect(108, 132, 122, 48, l, 24) +
    [[122, 214], [172, 238], [222, 212]].map(([x, y]) => shape(`M${x} ${y}c16 24 20 32 20 42a20 20 0 0 1-40 0c0-10 4-18 20-42Z`, b)).join("") +
    `<svg x="0" y="0" width="400" height="400" overflow="hidden">${wave(318, b)}${wave(350, a, -28)}</svg>`,
  space: ({ a, b, p, l }) =>
    `<ellipse cx="196" cy="226" rx="182" ry="42" transform="rotate(-18 196 226)" fill="none" stroke="${a}" stroke-width="13"/>` +
    circle(196, 226, 104, p) + shape("M196 122a104 104 0 0 1 0 208a150 150 0 0 0 0-208Z", b) +
    `<path d="M14 226A182 42 0 0 0 378 226" transform="rotate(-18 196 226)" fill="none" stroke="${a}" stroke-width="13"/>` +
    circle(336, 82, 28, l) + circle(344, 76, 8, b) + star(74, 92, 26, l) + star(250, 48, 16, p) + star(352, 330, 20, l) + star(58, 348, 14, p),
  earth: ({ a, b, p, l, k }) =>
    circle(300, 108, 54, p) + shape("M20 400L172 110L324 400Z", a) + shape("M172 110L222 206L190 188L168 216L142 190L122 206Z", l) +
    shape("M190 400L302 224L414 400Z", b) + shape("M0 400L78 286L166 400Z", k),
  history: ({ a, b, p, l, k }) =>
    circle(106, 112, 56, p) + rect(196, 92, 118, 308, a) + range(4).map((i) => rect(190 + i * 34, 64, 24, 36, a)).join("") +
    shape("M236 210v-28a19 19 0 0 1 38 0v28Z", l) + shape("M228 400v-66a27 27 0 0 1 54 0v66Z", k) +
    rect(14, 250, 182, 150, b) + rect(4, 234, 192, 22, a) + [40, 118].map((x) => shape(`M${x} 400v-62a27 27 0 0 1 54 0v62Z`, l)).join("") + rect(314, 300, 72, 100, b) + rect(314, 286, 82, 18, a),
  numbers: ({ a, b, p, l }) =>
    rect(40, 218, 164, 182, a) + range(3).map((i) => line(`M40 ${263 + i * 46}H204M${81 + i * 41} 218V400`, l, 4)).join("") +
    circle(276, 316, 84, p) + shape("M276 316V232A84 84 0 0 1 360 316Z", a) + shape("M54 196L148 48L242 196Z", b) + line("M148 48V196", l, 5) + line("M148 176H168V196", l, 5) +
    shape("M262 206a62 62 0 0 1 124 0Z", l),
  lab: ({ a, b, p, l }) =>
    shape("M158 74H254V92H242V186L336 372A20 20 0 0 1 318 400H94A20 20 0 0 1 76 372L170 186V92H158Z", l) + shape("M132 262Q206 232 280 262L330 368A18 18 0 0 1 314 396H98A18 18 0 0 1 82 368Z", b) +
    circle(168, 322, 20, l) + circle(228, 348, 13, p) + circle(244, 300, 16, p) + circle(206, 40, 15, p) + circle(238, 12, 9, b) +
    rect(334, 196, 40, 204, l, 20) + rect(334, 292, 40, 108, p, 20) + rect(326, 188, 56, 14, a, 7),
  body: ({ a, b, p, l }) =>
    shape("M204 372C74 282 34 214 52 146C70 80 160 72 204 142C248 72 338 80 356 146C374 214 334 282 204 372Z", a) + shape("M204 372C334 282 374 214 356 146C346 108 312 92 280 98C316 180 292 288 204 372Z", b) +
    line("M8 236H122L150 184L190 292L222 214L240 236H392", l, 13) + circle(320, 52, 22, p) + circle(362, 86, 11, p),
  society: ({ a, b, p, l, k }) =>
    circle(74, 104, 42, p) + rect(24, 232, 112, 168, b) + shape("M10 236L80 160L150 236Z", a) + rect(146, 122, 118, 278, a) + rect(274, 206, 106, 194, p) + shape("M262 210L327 142L392 210Z", k) +
    range(6).map((i) => rect(166 + (i % 2) * 46, 148 + Math.floor(i / 2) * 58, 30, 34, l)).join("") + rect(64, 326, 34, 74, l) + rect(188, 338, 36, 62, l) + rect(304, 246, 46, 40, l) + rect(310, 330, 34, 70, k),
  words: ({ a, b, p, l }) =>
    shape("M96 34H318A30 30 0 0 1 348 64V158A30 30 0 0 1 318 188H214L162 236V188H96A30 30 0 0 1 66 158V64A30 30 0 0 1 96 34Z", p) +
    [122, 216].map((x) => shape(`M${x} 78h52v44q0 32-34 38v-20q14-4 14-18h-32Z`, a)).join("") +
    shape("M200 296Q118 238 12 268V390Q118 362 200 400Z", l) + shape("M200 296Q282 238 388 268V390Q282 362 200 400Z", b) +
    line("M46 304Q108 294 166 322M46 338Q108 328 166 356", a, 7) + line("M354 304Q292 294 234 322M354 338Q292 328 234 356", l, 7),
  arts: ({ a, b, p, l }) =>
    circle(170, 176, 130, a) + circle(170, 176, 94, b) + circle(170, 176, 50, l) + circle(170, 176, 14, a) +
    [120, 210, 160, 250, 140, 190].map((h, i) => rect(30 + i * 58, 400 - h * 0.62, 38, h * 0.62, i % 2 ? p : l, 6)).join("") +
    line("M326 216V66L384 50V196", p, 13) + circle(308, 220, 24, p) + circle(366, 200, 24, p),
  tech: ({ a, b, p, l }) =>
    `<g transform="translate(150 252)">${range(8).map((i) => `<rect x="-22" y="-146" width="44" height="60" rx="6" fill="${a}" transform="rotate(${i * 45})"/>`).join("")}${circle(0, 0, 112, a)}${circle(0, 0, 58, l)}${circle(0, 0, 26, b)}</g>` +
    `<g transform="translate(310 118)">${range(8).map((i) => `<rect x="-12" y="-82" width="24" height="34" rx="4" fill="${p}" transform="rotate(${i * 45})"/>`).join("")}${circle(0, 0, 62, p)}${circle(0, 0, 28, l)}</g>` +
    line("M286 400V318H372V262", b, 10) + circle(372, 250, 15, p),
};

/** Zemindeki belli belirsiz iz. 1333 x 750, ince çizgi. */
const TRACE: Record<World, string> = {
  nature: range(3).map((i) => `M${980 + i * 130} ${170 - i * 40}c30-70 110-80 160-10c-50 60-120 60-160 10ZM${980 + i * 130} ${170 - i * 40}h120`).join(""),
  water: range(5).map((i) => `M-40 ${600 + i * 34}${"q45 -30 90 0t90 0".repeat(8)}`).join(""),
  space: range(5).map((i) => `M${1333 - 240 - i * 110} 0A${240 + i * 110} ${240 + i * 110} 0 0 0 1333 ${240 + i * 110}`).join(""),
  earth: range(6).map((i) => `M${760 + i * 70} -10C${800 + i * 70} ${130 - i * 12} ${1010 + i * 40} ${90 + i * 4} 1343 ${290 - i * 44}`).join(""),
  history: range(12).map((i) => `M${i * 116} 750V660a44 44 0 0 1 88 0V750`).join("") + "M0 596H1333",
  numbers: range(30).map((i) => `M${i * 50} 0V750`).join("") + range(16).map((i) => `M0 ${i * 50}H1333`).join(""),
  lab: range(3).flatMap((r) => range(6).map((c) => `M${900 + c * 104 + (r % 2) * 52} ${r * 90 - 20}l52 30v60l-52 30l-52-30v-60Z`)).join(""),
  body: range(5).map((i) => `M${1240 - i * 95} ${60 + (i % 2) * 70}m-44 0a44 44 0 1 0 88 0a44 44 0 1 0-88 0m30 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0`).join(""),
  society: "M0 690H90V620H170V690H260V570H350V690H430V640H540V590H640V690H730V610H830V690H920V650H1333",
  words: range(9).map((i) => `M0 ${110 + i * 72}H1333`).join(""),
  arts: range(6).map((i) => `M0 ${750 - 140 - i * 66}A${140 + i * 66} ${140 + i * 66} 0 0 1 ${140 + i * 66} 750`).join(""),
  tech: "M820 0V60H960V130H1100V40H1333M900 0V20H1020V90H1160V160H1333M1240 160V230H1333M700 0V40H760",
};

export type SlideRole = "cover" | "inner" | "end";
export const roleOf = (index: number, total = 5): SlideRole => (index === 0 ? "cover" : index === total - 1 ? "end" : "inner");

/** Bir slaytın arka planı, 1333 x 750 SVG. Yazıların geldiği yerler bilerek sakin bırakılır. */
const MOTIF_AT = { cover: [745, 170, 580], inner: [1105, 550, 200] };
export function backdropSvg(world: World, role: SlideRole, trace = true, motif = true): string {
  const c = PALETTES[world];
  const filled = role !== "inner";
  const tones: Tones = filled
    ? { a: c.soft, b: c.alt, p: c.pop, l: c.bg, k: INK }
    : { a: c.main, b: c.alt, p: c.pop, l: c.soft, k: INK };
  const [x, y, size] = MOTIF_AT[role === "cover" ? "cover" : "inner"];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1333 750" width="1333" height="750">` +
    rect(0, 0, 1333, 750, filled ? c.main : c.bg) +
    (trace ? `<path d="${TRACE[world]}" fill="none" stroke="${filled ? c.bg : c.main}" stroke-width="3" opacity="${filled ? 0.13 : 0.12}"/>` : "") +
    (motif ? `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 400 400">${ART[world](tones)}</svg>` : "") + "</svg>"
  );
}

/** Yalnızca ana çizim, 400 x 400. Baskı aracı (tools/cizim) bunu taneli resme çevirir. */
export function motifSvg(world: World, filled: boolean): string {
  const c = PALETTES[world];
  const tones: Tones = filled ? { a: c.soft, b: c.alt, p: c.pop, l: c.bg, k: INK } : { a: c.main, b: c.alt, p: c.pop, l: c.soft, k: INK };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="760" height="760">${ART[world](tones)}</svg>`;
}

/** Slaytın köşesindeki basılmış çizim (tools/cizim/bas.mjs dunya) */
export const motifFile = (world: World, role: SlideRole) => `/cizim/dunya-${world}-${role === "inner" ? "acik" : "dolu"}.webp`;
/** Çizimin arkasındaki zemin ve ince iz */
export const backdropUrl = (world: World, role: SlideRole) => `url("data:image/svg+xml,${encodeURIComponent(backdropSvg(world, role, true, false))}")`;

/** PowerPoint için arka planı resme çevirir. */
export async function backdropPng(world: World, role: SlideRole): Promise<string> {
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(backdropSvg(world, role, true, false))}`;
  const motif = new Image();
  motif.src = motifFile(world, role);
  await Promise.all([img.decode(), motif.decode()]);
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("canvas yok");
  g.drawImage(img, 0, 0, 1920, 1080);
  const [x, y, size] = MOTIF_AT[role === "cover" ? "cover" : "inner"].map((v) => (v * 1920) / 1333);
  g.drawImage(motif, x, y, size, size);
  return canvas.toDataURL("image/png");
}
