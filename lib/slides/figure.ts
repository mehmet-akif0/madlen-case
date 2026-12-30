import type { Figure } from "../lesson";
import { LEVHA, LEVHA_BOX } from "../levha";
import { INK, type Palette } from "./worlds";

/** Levhanın kutusu, inç. Kitaptaki önizleme ve PowerPoint aynı ölçüleri kullanır. */
export const FIGURE = { x: 5.4, y: 1.72, w: 7.1, h: 3.75 };
/** Levhanın zemini ve üstündeki, altındaki ahşap çıta */
export const PAPER = "#fffaf0";
export const WOOD = { color: "#6f4a31", light: "#8a6142", h: 0.16, out: 0.14 };

export type FigureNode = {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Hangi öğenin yazısı. Yoksa yalnızca text yazılır. */
  item?: number;
  text?: string;
  note?: boolean;
  /** tag: levhanın üstündeki küçük etiket */
  shape: "round" | "circle" | "tag" | "none";
  fill?: string;
  color: string;
  size: number;
  noteSize?: number;
  align: "left" | "center";
};
export type FigureEdge = { x1: number; y1: number; x2: number; y2: number; arrow: boolean };
export type FigurePicture = { name: string; x: number; y: number; w: number; h: number };
export type FigureLayout = { nodes: FigureNode[]; edges: FigureEdge[]; pictures: FigurePicture[]; stroke: string };

/** Şemayı resimlere, kutulara ve çizgilere çevirir. */
export function layoutFigure(figure: Figure, c: Palette): FigureLayout {
  const { w: W, h: H } = FIGURE;
  const nodes: FigureNode[] = [];
  const edges: FigureEdge[] = [];
  const pictures: FigurePicture[] = [];
  const { items } = figure;
  const n = items.length;
  const strong = { fill: c.main, color: "#ffffff" };
  const soft = { fill: c.soft, color: INK };
  const plain = { color: INK, align: "center" as const, shape: "none" as const };

  if (figure.kind === "chart" && figure.chart) {
    const z = W / LEVHA_BOX.w;
    const { labels } = LEVHA[figure.chart];
    pictures.push({ name: `levha-${figure.chart}`, x: 0, y: 0, w: W, h: H });
    items.forEach((item, i) => {
      const l = labels[i];
      if (!l) return;
      const size = labels.length > 6 ? 13 : 15;
      const w = Math.min(2.6, 0.22 + (item.label.length * size * 0.58) / 72);
      if (Math.hypot(l.x - l.a, l.y - l.b) > 14) edges.push({ x1: l.x * z, y1: l.y * z, x2: l.a * z, y2: l.b * z, arrow: false });
      nodes.push({ x: Math.max(0.05, Math.min(W - w - 0.05, l.a * z - w / 2)), y: Math.max(0.05, Math.min(H - 0.39, l.b * z - 0.17)), w, h: 0.34, item: i, shape: "tag", fill: PAPER, color: INK, size, align: "center" });
    });
    return { nodes, edges, pictures, stroke: INK };
  }

  // Resimler ya hepsinde vardır ya hiçbirinde: yarısı resimli şema eksik görünür.
  const pictured = figure.kind === "parts" ? items.slice(1) : items; // ortadaki bütün yazıyla durur
  const drawn = figure.kind !== "big" && pictured.every((x) => x.icon) && new Set(pictured.map((x) => x.icon)).size === pictured.length;
  const picture = (i: number, cx: number, y: number, size: number) => pictures.push({ name: `${items[i].icon}-b`, x: cx - size / 2, y, w: size, h: size });

  if (figure.kind === "big") {
    const length = items[0].label.length;
    nodes.push({ x: 0.5, y: 0.45, w: W - 1, h: H - 0.9, item: 0, note: true, shape: "round", ...strong, size: length <= 6 ? 80 : length <= 12 ? 54 : 36, noteSize: 22, align: "center" });
  } else if (figure.kind === "compare") {
    items.slice(0, 2).forEach((_, i) => {
      const x = 0.25 + i * (W / 2 - 0.125);
      const w = W / 2 - 0.375;
      nodes.push({ x, y: 0.28, w, h: H - 0.56, shape: "round", ...(i ? soft : { fill: c.main, color: "#ffffff" }), text: "", size: 12, align: "center" });
      if (drawn) {
        nodes.push({ x: x + w / 2 - 0.8, y: 0.45, w: 1.6, h: 1.6, shape: "circle", fill: PAPER, color: INK, text: "", size: 12, align: "center" });
        picture(i, x + w / 2, 0.65, 1.2);
      }
      nodes.push({ x: x + 0.1, y: drawn ? 2.08 : 0.5, w: w - 0.2, h: drawn ? 1.3 : H - 1, item: i, note: true, shape: "none", color: i ? INK : "#ffffff", size: drawn ? 24 : 32, noteSize: drawn ? 18 : 24, align: "center" });
    });
  } else if (figure.kind === "cycle" && n >= 3) {
    const at = (turn: number, rx: number, ry: number) => {
      const angle = (turn / n) * Math.PI * 2 - Math.PI / 2;
      return [W / 2 + Math.cos(angle) * rx, (n === 3 ? 2.15 : H / 2) + Math.sin(angle) * ry];
    };
    const ry = n === 3 ? 1.42 : 1.16;
    items.forEach((_, i) => {
      const [x, y] = at(i, n === 3 ? 2.55 : 2.45, ry);
      if (drawn) {
        picture(i, x, y - 0.68, 0.98);
        nodes.push({ x: x - 1, y: y + 0.29, w: 2, h: 0.4, item: i, ...plain, size: 18 });
      } else nodes.push({ x: x - 1.05, y: y - 0.42, w: 2.1, h: 0.84, item: i, shape: "round", ...(i % 2 ? soft : strong), size: 20, align: "center" });
      const room = n === 3 ? 0.12 : 0.09;
      const [x1, y1] = at(i + 0.5 - room, n === 5 ? 2.2 : 1.95, ry * 0.95);
      const [x2, y2] = at(i + 0.5 + room, n === 5 ? 2.2 : 1.95, ry * 0.95);
      edges.push({ x1, y1, x2, y2, arrow: true });
    });
  } else if (figure.kind === "parts" && n >= 3) {
    const around = items.slice(1, 5);
    const spots = [[1.15, 0.85], [W - 1.15, 0.85], [1.15, H - 0.85], [W - 1.15, H - 0.85]];
    around.forEach((_, i) => {
      const [x, y] = around.length === 2 ? [i ? W - 1.15 : 1.15, H / 2] : around.length === 3 && i === 2 ? [W / 2, H - 0.62] : spots[i];
      const low = around.length === 3 && i === 2;
      edges.push({ x1: W / 2, y1: low ? 1.5 : H / 2, x2: x, y2: y, arrow: false });
      if (drawn && !low) {
        nodes.push({ x: x - 1, y: y - 0.7, w: 2, h: 1.4, shape: "round", ...soft, text: "", size: 12, align: "center" });
        picture(i + 1, x, y - 0.62, 0.86);
        nodes.push({ x: x - 0.98, y: y + 0.26, w: 1.96, h: 0.4, item: i + 1, ...plain, size: 17 });
      } else {
        nodes.push({ x: x - 1, y: y - 0.42, w: 2, h: 0.84, item: i + 1, shape: "round", ...soft, size: 19, align: "center" });
      }
    });
    const cy = around.length === 3 ? 1.4 : H / 2;
    nodes.push({ x: W / 2 - 1, y: cy - 1, w: 2, h: 2, item: 0, shape: "circle", ...strong, size: 21, align: "center" });
  } else {
    // steps ve timeline: levha geniş olduğu için soldan sağa okunur.
    const col = (W - 0.3) / Math.max(n, 2);
    const line = drawn ? 1.0 : 0.72;
    const size = drawn ? Math.min(1.35, col - 0.45) : 0.62;
    const timeline = figure.kind === "timeline";
    items.forEach((_, i) => {
      const x = 0.15 + (i + 0.5) * col;
      const half = drawn ? size / 2 + 0.06 : timeline ? 0.15 : size / 2 + 0.06;
      if (i < n - 1) edges.push({ x1: x + half, y1: line, x2: x + col - half, y2: line, arrow: !timeline });
      if (drawn) picture(i, x, line - size / 2, size);
      else if (timeline) nodes.push({ x: x - 0.15, y: line - 0.15, w: 0.3, h: 0.3, text: "", shape: "circle", ...strong, size: 12, align: "center" });
      else nodes.push({ x: x - size / 2, y: line - size / 2, w: size, h: size, text: String(i + 1), shape: "circle", ...strong, size: 20, align: "center" });
      const top = line + (drawn ? size / 2 : 0.31) + 0.16;
      nodes.push({ x: x - col / 2 + 0.07, y: top, w: col - 0.14, h: H - top - 0.2, item: i, note: true, shape: "round", ...soft, size: n > 4 ? 16 : n > 3 ? 19 : 25, noteSize: n > 4 ? 13 : n > 3 ? 16 : 20, align: "center" });
    });
  }
  // Uzun bir sözcük kutuya sığmıyorsa ortadan bölünmesin, yazı küçülsün.
  for (const node of nodes) {
    if (node.item === undefined) continue;
    const longest = Math.max(...items[node.item].label.split(/\s+/).map((word) => word.length));
    node.size = Math.max(9, Math.min(node.size, Math.floor(((node.w - 0.3) * 72) / (longest * 0.6))));
  }
  return { nodes, edges, pictures, stroke: c.main };
}
