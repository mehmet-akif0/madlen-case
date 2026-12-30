// Baskı motoru: düz SVG biçimlerini eski sınıf levhası gibi basar (hacim, tanecikli boya, kusurlu mürekkep).
// Tarayıcıda çalışır; bas.mjs onu görünmez Edge içinde kullanır ve sonucu public/cizim altına yazar.
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y, s, o = 4) => { let v = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { v += a * noise(x, y, s + i * 17); t += a; x *= 2.03; y *= 2.03; a *= 0.5; } return v / t; };
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const INKC = [30, 27, 38];

function blur(src, w, h, r) {
  r = Math.max(1, Math.round(r));
  let a = src, b = new Float32Array(w * h);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let k = -r; k <= r; k++) s += a[o + Math.min(w - 1, Math.max(0, k))]; for (let x = 0; x < w; x++) { b[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    const c = new Float32Array(w * h);
    for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += b[x + w * Math.min(h - 1, Math.max(0, k))]; for (let y = 0; y < h; y++) { c[x + w * y] = s / (2 * r + 1); s += b[x + w * Math.min(h - 1, y + r + 1)] - b[x + w * Math.max(0, y - r)]; } }
    a = c;
  }
  return a;
}

/**
 * layers: [renk, yol, çizgi kalınlığı?, { flat, round, ink, tex }?]. unit: kutunun kenarı (48).
 * round: hacmin yumuşaklığı (birim). ink: kenar çizgisinin kalınlığı, 0 çizgisiz. flat: hacimsiz yüzey.
 */
function print(layers, { w = 48, h = 48, size = 384, seed = 1, warp = 0.45, pad = 0, scale = 1, tex = 1 } = {}) {
  const k = size / (w + pad * 2), W = Math.round((w + pad * 2) * k), H = Math.round((h + pad * 2) * k);
  const out = new Float32Array(W * H * 4);
  const cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { willReadFrequently: true });
  // El titremesi: bütün katmanlar aynı yöne kayar ki parçalar birbirinden ayrılmasın.
  const dx = new Float32Array(W * H), dy = new Float32Array(W * H), grain = new Float32Array(W * H);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const u = x / k, v = y / k;
    dx[i] = ((fbm(u / 5 * scale, v / 5 * scale, seed, 2) - 0.5) * 2 * warp + (noise(u * 1.3 * scale, v * 1.3 * scale, seed + 5) - 0.5) * warp * 0.5) * k;
    dy[i] = ((fbm(u / 5 * scale, v / 5 * scale, seed + 50, 2) - 0.5) * 2 * warp + (noise(u * 1.3 * scale, v * 1.3 * scale, seed + 9) - 0.5) * warp * 0.5) * k;
    grain[i] = noise(x / 1.7, y / 1.7, seed + 90) * 0.6 + noise(x / 4.2, y / 3.4, seed + 91) * 0.4;
  }
  layers.forEach(([color, d, line, o = {}], n) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(k, 0, 0, k, pad * k, pad * k);
    if (o.t) g.transform(...o.t);
    const p = o.mask ? null : new Path2D(d); g.fillStyle = g.strokeStyle = '#fff';
    if (line) { g.lineWidth = line; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } else if (p) g.fill(p);
    const raw = o.mask ?? g.getImageData(0, 0, W, H).data, m = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const sx = Math.min(W - 1, Math.max(0, x + dx[i])), sy = Math.min(H - 1, Math.max(0, y + dy[i]));
      const x0 = Math.floor(sx), y0 = Math.floor(sy), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), f = sx - x0, e = sy - y0;
      m[i] = ((raw[(y0 * W + x0) * 4 + 3] * (1 - f) + raw[(y0 * W + x1) * 4 + 3] * f) * (1 - e) + (raw[(y1 * W + x0) * 4 + 3] * (1 - f) + raw[(y1 * W + x1) * 4 + 3] * f) * e) / 255;
    }
    let X0 = W, X1 = -1, Y0 = H, Y1 = -1;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (m[i] > 0.004) { if (x < X0) X0 = x; if (x > X1) X1 = x; if (y < Y0) Y0 = y; if (y > Y1) Y1 = y; }
    if (X1 < 0) return;
    X0 = Math.max(0, X0 - 8); Y0 = Math.max(0, Y0 - 8); X1 = Math.min(W - 1, X1 + 8); Y1 = Math.min(H - 1, Y1 + 8);
    const bw = X1 - X0 + 1, bh = Y1 - Y0 + 1, mm = new Float32Array(bw * bh);
    for (let y = 0; y < bh; y++) mm.set(m.subarray((y + Y0) * W + X0, (y + Y0) * W + X0 + bw), y * bw);
    const thin = !!line && line < 3.2, round = o.round ?? 3.4, ink = o.ink ?? (thin ? 0 : 0.62);
    const soft = o.flat || thin ? null : blur(mm, bw, bh, (round * k) / 2), near = ink ? blur(mm, bw, bh, Math.max(1, ink * k * 0.6)) : null;
    const c = rgb(color), lum = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
    const deep = mix([c[0] * 0.6, c[1] * 0.56, c[2] * 0.66], INKC, 0.1), light = mix(c, [255, 247, 224], lum > 0.8 ? 0.6 : 0.42), edge = mix([c[0] * 0.36, c[1] * 0.34, c[2] * 0.42], INKC, 0.45);
    for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) {
      const b = y * bw + x, i = (y + Y0) * W + x + X0, a = mm[b]; if (a < 0.004) continue;
      let q = c;
      if (!o.flat && !thin) {
        const gx = (soft[b + 1] - soft[b - 1]) * round * k * 0.5, gy = (soft[b + bw] - soft[b - bw]) * round * k * 0.5;
        const t = 0.5 - 0 + (gx * 0.62 + gy * 0.78) * 0.95, s = t + (grain[i] - 0.5) * 0.62;
        q = mix(c, light, step(0.6, 0.78, s) * 0.85); q = mix(q, deep, step(0.42, 0.24, s) * 0.92);
      }
      // Taş baskının tanecikleri
      const g2 = grain[i]; q = g2 > 0.5 ? mix(q, light, step(0.64, 0.8, g2) * 0.42 * tex) : mix(q, deep, step(0.34, 0.18, g2) * (lum > 0.75 ? 0.12 : 0.3) * tex);
      if (near) { const wob = fbm((x + X0) / k / 3 * scale, (y + Y0) / k / 3 * scale, seed + 200 + n, 2); const e = step(0.97, 0.72, near[b] - (wob - 0.5) * 0.34 * step(0.995, 0.93, near[b])); q = mix(q, edge, e * (0.72 + 0.28 * step(0.75, 0.45, grain[i]))); }
      const j = i * 4, A = a + out[j + 3] * (1 - a);
      for (let z = 0; z < 3; z++) out[j + z] = (q[z] * a + out[j + z] * out[j + 3] * (1 - a)) / A;
      out[j + 3] = A;
    }
  });
  const img = new ImageData(W, H);
  for (let i = 0; i < W * H * 4; i++) img.data[i] = i % 4 === 3 ? out[i] * 255 : out[i];
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(img, 0, 0);
  return cv;
}
Object.assign(globalThis, { noise, fbm, step, mix, rgb, blur, print, INKC });

/** Gezegen: küre üstünde dokulu yüzey, gölgeli kenar, mürekkep çizgisi. */
function planet(name, r, seed = 3) {
  const P = { Merkür: ['#a39a90', '#6f675f', '#cfc8bb'], Venüs: ['#e3b45e', '#b9803a', '#f6dfa6'], Dünya: ['#2f69b8', '#5b8c4a', '#f7f3e6'], Mars: ['#c9553a', '#8a3424', '#e9a27e'], Jüpiter: ['#dcb184', '#a5653c', '#f3e2c3'], Satürn: ['#e2c583', '#b8924d', '#f5e7bf'], Uranüs: ['#93cfd2', '#6cb1b9', '#c9ebe6'], Neptün: ['#3a5fc0', '#26408e', '#7fa0e6'] }[name].map(rgb);
  const ring = name === 'Satürn', S = Math.ceil(r * (ring ? 4.7 : 2.12)), c = S / 2, cv = new OffscreenCanvas(S, S), g = cv.getContext('2d'), im = g.createImageData(S, S), tilt = -0.24;
  const ss = 2;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let R = 0, G = 0, B = 0, A = 0;
    for (let q = 0; q < ss * ss; q++) {
      const X = (x + ((q % ss) + 0.5) / ss - c) / r, Y = (y + (Math.floor(q / ss) + 0.5) / ss - c) / r;
      const u = X * Math.cos(tilt) + Y * Math.sin(tilt), v = -X * Math.sin(tilt) + Y * Math.cos(tilt), rr = X * X + Y * Y;
      const gr = noise(x / 1.7, y / 1.7, seed + 90) * 0.6 + noise(x / 4.2, y / 3.4, seed + 91) * 0.4;
      let col = null, a = 1;
      if (ring) { const e = Math.hypot(u, v / 0.3); if (e > 1.3 && e < 2.25 && (v > 0 || rr > 1) && !(e > 1.86 && e < 1.93)) { col = mix(rgb('#cfae6e'), rgb('#8f6b38'), noise(e * 16, 1, 4)); col = mix(col, INKC, (step(1.36, 1.3, e) + step(2.2, 2.25, e)) * 0.6); if (rr < 1.0 && v < 0) col = null; } }
      if (!col && rr <= 1) {
        const z = Math.sqrt(1 - rr), lon = Math.atan2(u, Math.sqrt(Math.max(0, 1 - u * u - v * v))), n = fbm(lon * 2.4 + 9, v * 2.6 + 5, seed, 5);
        if (name === 'Jüpiter' || ring) { const f = v + (fbm(lon * 3, v * 9, seed + 4, 4) - 0.5) * (ring ? 0.05 : 0.13); const b = noise(f * (ring ? 6 : 8.5) + 20, 0, 12); col = mix(P[0], b > 0.5 ? P[1] : P[2], Math.abs(b - 0.5) * (ring ? 1.1 : 1.9)); if (!ring) { const s = Math.hypot((lon - 0.42) / 0.24, (v - 0.36) / 0.13); col = mix(col, rgb('#b5442c'), step(1.05, 0.85, s)); col = mix(col, P[2], step(0.16, 0.04, Math.abs(s - 1.25)) * 0.7); } }
        else if (name === 'Dünya') { const L = land(lon + (n - 0.5) * 0.16, v + (fbm(lon * 7, v * 7, seed + 2, 3) - 0.5) * 0.12); col = L ? mix(P[1], rgb('#c9a765'), step(0.2, 0.02, Math.abs(v + 0.22))) : P[0]; const w = fbm(lon * 3 + 40, v * 7 + 3, seed + 8, 4); col = mix(col, P[2], step(0.56, 0.62, w) * 0.85); if (Math.abs(v) > 0.88) col = P[2]; }
        else if (name === 'Merkür') { col = mix(P[1], P[2], step(0.3, 0.7, n)); for (let i = 0; i < 26; i++) { const cx = hash(i, 1, 5) * 1.8 - 0.9, cy = hash(i, 2, 5) * 1.8 - 0.9, cr = 0.05 + hash(i, 3, 5) * 0.13, s = Math.hypot(X - cx, Y - cy) / cr; if (s < 1) col = mix(col, X - cx < 0 ? P[1] : P[2], 0.55); else if (s < 1.15) col = mix(col, INKC, 0.35); } }
        else if (name === 'Mars') { col = mix(P[0], n > 0.5 ? P[2] : P[1], step(0.03, 0.14, Math.abs(n - 0.5))); if (v < -0.9 + (n - 0.5) * 0.3) col = [250, 240, 225]; }
        else { const f = v * 1.6 + (fbm(lon * 1.6, v * 5, seed + 3, 4) - 0.5) * (name === 'Venüs' ? 1.1 : 0.4); const b = noise(f * 4 + 30, 2, 9); col = mix(P[0], b > 0.5 ? P[2] : P[1], Math.abs(b - 0.5) * (name === 'Uranüs' ? 0.6 : 1.3)); }
        const t = -X * 0.55 - Y * 0.5 + z * 0.67, s = t + (gr - 0.5) * 0.5;
        col = mix(col, [col[0] * 0.42, col[1] * 0.4, col[2] * 0.52], step(0.42, 0.02, s) * 0.92); col = mix(col, [255, 248, 228], step(0.86, 1.08, s) * 0.55);
        col = mix(col, INKC, step(1 - 3.2 / r, 1 - 1 / r, Math.sqrt(rr) + (noise(x / 9, y / 9, seed) - 0.5) * 2 / r) * 0.8);
        if (ring) { const e = Math.hypot(u, (v + 0.1) / 0.3); if (e > 1.3 && e < 2.2 && v > -0.1 && v < 0.35) col = mix(col, INKC, 0.28); }
      }
      if (name === 'Uranüs' && !col) a = 0;
      if (!col) continue;
      R += col[0]; G += col[1]; B += col[2]; A += a;
    }
    const j = (y * S + x) * 4; if (A) { const gr = noise(x / 1.7, y / 1.7, seed + 90); const z = gr > 0.78 ? 14 : gr < 0.2 ? -14 : 0; im.data[j] = R / A + z; im.data[j + 1] = G / A + z; im.data[j + 2] = B / A + z; im.data[j + 3] = (A / ss / ss) * 255; }
  }
  g.putImageData(im, 0, 0); return cv;
}
Object.assign(globalThis, { planet, hash });

/** Dünya'nın Avrupa-Afrika yüzü: kaba kıta sınırları (boylam, aşağı doğru enlem) */
const LANDS = [[[-0.62,-0.42],[-0.3,-0.56],[0.02,-0.5],[0.26,-0.5],[0.42,-0.22],[0.62,-0.16],[0.4,0.06],[0.36,0.3],[0.2,0.56],[0.05,0.6],[-0.04,0.36],[-0.08,0.08],[-0.3,0.02],[-0.56,-0.04],[-0.68,-0.2]],[[-0.42,-0.62],[-0.2,-0.66],[-0.3,-0.76],[0,-0.92],[0.6,-0.94],[1.5,-0.9],[1.5,-0.3],[1.1,-0.2],[0.95,-0.1],[0.78,-0.32],[0.72,-0.16],[0.56,-0.22],[0.42,-0.5],[0.3,-0.56],[0.1,-0.6],[-0.1,-0.58],[-0.36,-0.54]],[[0.72,0.2],[0.82,0.14],[0.8,0.38],[0.7,0.42]]];
function land(x, y) { return LANDS.some((p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }); }
/** Hazır bir SVG'yi renklerine ayırıp aynı baskıdan geçirir. */
async function printSvg(svg, colors, size, opts) {
  const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await im.decode();
  const cv = new OffscreenCanvas(size, size), g = cv.getContext('2d'); g.drawImage(im, 0, 0, size, size);
  const px = g.getImageData(0, 0, size, size).data, cs = colors.map(rgb), masks = cs.map(() => new Uint8ClampedArray(size * size * 4));
  for (let i = 0; i < size * size * 4; i += 4) { if (px[i + 3] < 100) continue; let best = 0, bd = 1e9; cs.forEach((c, k) => { const e = (c[0] - px[i]) ** 2 + (c[1] - px[i + 1]) ** 2 + (c[2] - px[i + 2]) ** 2; if (e < bd) { bd = e; best = k; } }); masks[best][i + 3] = 255; }
  return print(masks.map((mask, k) => [colors[k], '', 0, { mask }]), { w: 48, h: 48, size, ...opts });
}
Object.assign(globalThis, { printSvg });
