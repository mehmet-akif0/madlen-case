// Üç kitaplı 3D sahne. Sayfadaki her şey (metin, buton) HTML'dir; burada yalnızca kitaplar var.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { COLORS, SIZES, drawCloth, drawCover, drawEdge, drawPage, drawSpine, loadFonts, ruledPage, samplePages, titlePage } from "./covers";
import { startStage, type Frame } from "./stage";
import type { BookTexts } from "./texts";

/** Açık kitabın iki sayfasının ekranda oturacağı yer (piksel). */
export type Spread = { left: number; top: number; width: number };
/**
 * Sayfanın sahneye her karede söylediği: kaydırma (0 raf, 1-3 açık kitap), açık ve üzerine gelinen kitap.
 * inside: kitabın içine girildi; kamera sayfalar spread'e tam oturana kadar yaklaşır.
 */
export type Live = { scroll: number; open: number; hot: number; inside: boolean; spread: Spread };
type Options = {
  canvas: HTMLCanvasElement;
  live: Live;
  texts: BookTexts;
  topic: string;
  signal: AbortSignal;
  onHover: (i: number) => void;
  /** -1: açık kitabı kapat */
  onSelect: (i: number) => void;
  onLost: () => void;
  /** Kamera sayfalara vardı, HTML sayfa artık üstüne gelebilir. */
  onArrive: () => void;
};
export type BooksScene = { setTopic: (topic: string) => void; redraw: () => void; stop: () => void };

const SEGMENTS = 26;
const FOV = 24;
const BOARD = 0.03;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** t'nin a ile b arasındaki kısmı, yumuşatılmış 0..1 */
const part = (a: number, b: number, t: number) => ease(clamp((t - a) / (b - a)));

export async function createBooksScene({ canvas, live, texts, topic, signal, onHover, onSelect, onLost, onArrive }: Options): Promise<BooksScene | null> {
  await loadFonts();
  if (signal.aborted) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  addLights(scene, renderer);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.ShadowMaterial({ opacity: 0.26, color: "#1b1d2a" }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const cloth = new THREE.CanvasTexture(drawCloth());
  cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping;
  cloth.repeat.set(5, 7);
  const blob = contactTexture();
  const books: Book[] = [];
  for (let i = 0; i < 3; i++) {
    const book = createBook(i, texts, topic, cloth, blob, sharp);
    books.push(book);
    scene.add(book.group, book.contact);
    // Kitaplar arasında tarayıcıya nefes aldırır, sayfa donmaz.
    await new Promise((r) => setTimeout(r));
    if (signal.aborted) {
      renderer.dispose();
      renderer.forceContextLoss();
      return null;
    }
  }

  // Zaten içerideyken sahne yeniden kurulursa (dil değişince) kitap açık başlar.
  let inside = live.inside ? 1 : 0;
  // Kameranın girdiği kitap. Kitaptan kitaba geçerken kamera önce çıkar, sonra yenisine girer.
  let at = live.open;
  if (inside) Object.assign(books[live.open], { open: 1, lift: 0 });

  let tall = false;
  let height = 900;
  let viewWidth = 1440;
  let aspect = 1.6;
  let clock = 0;
  let lastMove = 0;
  const shelf = new THREE.Vector3();
  const opened = new THREE.Vector3();
  const look = new THREE.Vector3();
  const near = new THREE.Vector3();

  /** Kameranın, kitabın iki sayfasını tam live.spread'in üstüne düşürdüğü yer. */
  function placeInside(b: Book) {
    const s = b.group.scale.x;
    const { left, top, width } = live.spread;
    const perUnit = width / (b.pageW * 2 * s);
    const plane = b.group.position.z + (b.t / 2 - BOARD) * s;
    near.set(
      b.group.position.x - (left + width / 2 - viewWidth / 2) / perUnit,
      b.group.position.y + (b.pageH / 2) * s - (height / 2 - top) / perUnit,
      plane + height / (2 * Math.tan((FOV * Math.PI) / 360) * perUnit),
    );
    return plane;
  }

  function frame({ dt, pointer, reduced }: Frame) {
    dt = Math.min(dt, 0.05);
    clock += dt;
    const { scroll, hot } = live;
    const ground = tall ? 1.1 : 0;
    camera.position.set(pointer.x * 0.22, (tall ? 2.5 : 1.5) + pointer.y * -0.08, tall ? 10.4 : 8.6 * Math.max(1, 1.5 / aspect));

    // Kaydırma hedefi verir: her kitabın ne kadar açık olması gerektiği.
    const targets = books.map((_, i) => clamp((scroll - i - 0.15) / 0.75) * (i < 2 ? 1 - clamp((scroll - i - 1.12) / 0.45) : 1));
    // Az hareket isteyenlerde tek kare çizilir, o yüzden son durum en başta belli olmalı.
    if (reduced) books.forEach((b, i) => { b.open = targets[i] > 0.5 ? 1 : 0; });

    // İçeri giriş: kitap tamamen açılınca başlar. Çıkış daha kısa sürer.
    if (at !== live.open && live.open >= 0 && (reduced || inside === 0)) {
      at = live.open;
      inside = 0;
    }
    const goal = live.inside && at === live.open && books[at]?.open > 0.97 ? 1 : 0;
    const was = inside;
    inside = reduced ? goal : inside + clamp(goal - inside, -dt / 1.3, dt / 2.4);
    if (was < 0.88 && inside >= 0.88) onArrive();
    const e = ease(inside);
    const calm = 1 - e;

    const forward = books.map((b) => part(0, 0.5, b.open));
    floor.position.y = ground;
    floor.material.opacity = 0.24 * (1 - 0.7 * Math.max(...forward));

    books.forEach((b, i) => {
      // Açılma: kitap hedefe sınırlı bir hızla yetişir. Geri kaydırınca aynı yoldan kapanır.
      const gap = targets[i] - b.open;
      if (Math.abs(gap) < 0.0004) b.open = targets[i];
      else b.open += clamp(gap * (1 - Math.exp(-dt * 9)), -dt / 1.3, dt / 1.9);

      const p = forward[i];
      const others = Math.max(...forward.filter((_, j) => j !== i));

      // Yükselme: üzerine gelince yaylanarak kalkar. İlk girişte aşağıdan yükselir.
      const idle = !reduced && hot < 0 && scroll < 0.02 && clock > 4 && clock - lastMove > 4 ? Math.max(0, Math.sin(clock * 0.9 - i * 1.1)) ** 6 * 0.11 : 0;
      const lift = !reduced && clock <= 0.15 + i * 0.16 ? -2.6 : hot === i && scroll < 0.15 ? (tall ? 0.16 : 0.24) : idle;
      if (reduced) {
        b.lift = lift;
        b.speed = 0;
      } else
        for (let n = 0; n < 4; n++) {
          b.speed += (((lift - b.lift) * 70 - b.speed * 12.5) * dt) / 4;
          b.lift += (b.speed * dt) / 4;
        }

      const small = tall ? 0.72 : 1;
      const large = tall ? 0.7 : 1.06 * Math.min(1, aspect / 1.5 + 0.12);
      const above = Math.max(0, b.lift);
      shelf.set((i - 1) * (tall ? 0.4 : 1.62) - b.w * small * 0.47, ground + (b.h * small) / 2 + 0.002 + b.lift, (tall ? (1 - i) * -0.42 + 0.1 : [0, -0.18, 0.12][i]) + above * 0.9);
      opened.set(tall ? 0 : -0.84 * Math.min(1.12, aspect / 1.5), tall ? 2.36 : 1.27, tall ? 0.6 : 0.7);
      const away = (i === 0 || (i === 1 && books[2].open > 0) ? -1 : 1) * (1 - p) * others * (tall ? 2.6 : 5.2);
      const arc = Math.sin(p * Math.PI);
      b.group.position.set(mix(shelf.x, opened.x, p) + away, mix(shelf.y, opened.y, p) + arc * 0.12, mix(shelf.z, opened.z, p) + arc * 0.5);
      b.group.scale.setScalar(mix(small, large, p));
      b.group.visible = !(others > 0.995 && p < 0.005);
      b.group.rotation.set(
        (mix(b.speed * -0.012, -0.1, p) + pointer.y * 0.03 * p) * calm,
        (mix([0.52, 0.44, 0.36][i] - (hot === i ? 0.1 : 0) * clamp(b.lift * 4), 0.06, p) + pointer.x * 0.05 * p) * calm,
        0,
      );

      const shade = (1 - p) * (1 - others);
      b.contact.visible = shade > 0.01 && b.lift > -0.3;
      b.contact.material.opacity = shade * Math.max(0, 1 - above * 2.2);
      b.contact.position.set(b.group.position.x + b.w * small * 0.45, ground + 0.004, b.group.position.z - 0.26 * small);
      b.contact.scale.set(b.w * small * 1.5, (b.t + 1.05) * small, 1);

      const cover = part(0.3, 0.72, b.open);
      b.spine.scale.z = b.spineLabel.scale.z = 1 - 0.55 * cover;
      b.spineLabel.visible = cover < 0.2;
      b.ribbon.visible = p > 0.6 && (tall || innerHeight > 560);
      b.cover.rotation.y = -cover * Math.PI * 1.004;
      b.leaves.forEach((leaf, n) => {
        const start = 0.4 + n * 0.085;
        // Son yaprak örnek sayfadır; içeri girerken döner ve boş iki sayfayı açar.
        const turned = n === LAST ? (at === i ? part(0.18, 0.8, inside) : 0) : b.open < 0.36 ? 0 : part(start, start + 0.34, b.open);
        leaf.turn(turned);
        leaf.group.position.z = (b.t - 0.06) / 2 - 0.0005 + (turned < 0.5 ? LAST - n : n) * 0.0011;
      });
    });

    look.set(0, 1.27, 0);
    if (inside > 0 && books[at]) {
      const plane = placeInside(books[at]);
      const swoop = Math.sin(e * Math.PI);
      camera.position.lerp(near, e);
      look.lerp(near.setZ(plane), e);
      // Yolun ortasında kamera sayfaya doğru eğilir, sonra karşısına geçer.
      camera.position.y -= swoop * 0.7;
      camera.position.z -= swoop * 0.7;
    }
    camera.lookAt(look);
  }

  // Ekran kartı programları arka planda hazırlansın, sayfa bu sırada donmasın.
  camera.position.set(0, 1.5, 9);
  camera.updateMatrixWorld();
  await renderer.compileAsync(scene, camera);
  if (signal.aborted) {
    renderer.dispose();
    renderer.forceContextLoss();
    return null;
  }

  const stage = startStage({
    canvas, scene, camera, renderer, frame, onLost,
    still: () => inside === 1 && live.inside && at === live.open,
    resize(w, h) {
      viewWidth = w;
      height = h;
      tall = w < h * 0.95 || w <= 760;
      aspect = w / h;
    },
  });

  // Açık kitap varsa önce onun sayfaları. Her adımda tarayıcıya sıra verilir.
  (async () => {
    const first = Math.max(0, live.open);
    for (const i of [first, (first + 1) % 3, (first + 2) % 3])
      for (const print of books[i].printPages) {
        await new Promise((r) => setTimeout(r, 30));
        if (signal.aborted) return;
        print();
        stage.redraw();
      }
  })();

  // Fareyle seçim. Klavye ve dokunma için aynı kitapların HTML butonları var.
  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector2();
  const pick = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    spot.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(spot, camera);
    const hit = ray.intersectObjects(books.map((b) => b.target))[0];
    return hit ? books.findIndex((b) => b.target === hit.object) : -1;
  };
  canvas.addEventListener("pointermove", (e) => {
    lastMove = clock;
    if (e.pointerType === "touch" || live.open >= 0 || live.inside) {
      canvas.style.cursor = "";
      return;
    }
    const i = pick(e);
    if (i !== live.hot) onHover(i);
    canvas.style.cursor = i < 0 ? "" : "pointer";
  }, { signal });
  canvas.addEventListener("pointerleave", () => onHover(-1), { signal });
  canvas.addEventListener("click", (e) => {
    if (live.inside) return;
    const i = pick(e);
    if (live.open >= 0) {
      if (i !== live.open) onSelect(-1);
    } else if (i >= 0) onSelect(i);
  }, { signal });

  return {
    redraw: stage.redraw,
    stop: stage.stop,
    setTopic(next) {
      books.forEach((b, i) => {
        b.face.map?.dispose();
        b.face.map = texture(drawCover(i, b.h / b.w, next, texts), sharp);
      });
      stage.redraw();
    },
  };
}

/** Örnek sağ sayfayı taşıyan yaprağın sırası */
const LAST = 4;
type Book = ReturnType<typeof createBook>;

function texture(c: HTMLCanvasElement, sharp: number) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = sharp;
  return t;
}

/** Stüdyo ışığı: solda büyük yumuşak yüzey, üstte tavan, sağda ince şerit ve gölge veren tek ana ışık. */
function addLights(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#6d6f78");
  const panel = (w: number, h: number, x: number, y: number, z: number, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff8ee").multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(7, 8, -7, 3, 4, 5);
  panel(9, 9, 0, 8, 1, 3.2);
  panel(1.4, 8, 7, 2, 3, 7);
  panel(12, 5, 0, 0, 9, 0.9);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.03).texture;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();

  const key = new THREE.DirectionalLight("#fff6ea", 2.5);
  key.position.set(-3.4, 5.6, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -3, near: 1, far: 18 });
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 9;
  scene.add(key);
}

function contactTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  r.addColorStop(0, "rgba(18,20,32,.62)");
  r.addColorStop(0.5, "rgba(18,20,32,.24)");
  r.addColorStop(1, "rgba(18,20,32,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Sırttan uca doğru bükülerek dönen ince kâğıt. */
function createLeaf(w: number, h: number, frontMap: THREE.Texture, backMap: THREE.Texture) {
  const front = new THREE.PlaneGeometry(w, h, SEGMENTS, 1);
  const back = front.clone();
  const uv = back.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const a = new THREE.Mesh(front, new THREE.MeshStandardMaterial({ map: frontMap, roughness: 0.9 }));
  const b = new THREE.Mesh(back, new THREE.MeshStandardMaterial({ map: backMap, roughness: 0.9, side: THREE.BackSide }));
  a.castShadow = a.receiveShadow = b.receiveShadow = true;
  const group = new THREE.Group();
  group.add(a, b);

  let last = -1;
  function turn(t: number) {
    if (t === last) return;
    last = t;
    const angle = t * Math.PI * 0.988;
    const bend = Math.sin(t * Math.PI) * 0.95;
    const xs = [0];
    const zs = [0];
    let x = 0;
    let z = 0;
    for (let j = 1; j <= SEGMENTS; j++) {
      const q = angle + bend * (0.5 - (j - 0.5) / SEGMENTS) * 1.25;
      x += (Math.cos(q) * w) / SEGMENTS;
      z += (Math.sin(q) * w) / SEGMENTS;
      xs.push(x);
      zs.push(Math.max(z, 0.0004));
    }
    for (const geometry of [front, back]) {
      const p = geometry.attributes.position;
      for (let k = 0; k < p.count; k++) {
        p.setX(k, xs[k % (SEGMENTS + 1)]);
        p.setZ(k, zs[k % (SEGMENTS + 1)]);
      }
      p.needsUpdate = true;
      geometry.computeVertexNormals();
    }
  }
  turn(0);
  return { group, turn, front: a.material, back: b.material };
}

function createBook(i: number, texts: BookTexts, topic: string, cloth: THREE.Texture, blob: THREE.Texture, sharp: number) {
  const [w, h, t] = SIZES[i];
  const group = new THREE.Group();
  const map = (c: HTMLCanvasElement) => texture(c, sharp);
  const paper = (c: HTMLCanvasElement) => new THREE.MeshStandardMaterial({ map: map(c), roughness: 0.93 });
  const binding = new THREE.MeshPhysicalMaterial({
    color: COLORS[i], roughness: 0.78, bumpMap: cloth, bumpScale: 1.5, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color("#ffffff"),
  });
  const board = () => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, BOARD, 3, 0.014), binding);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  const back = board();
  back.position.set(w / 2, 0, -t / 2 + BOARD / 2);

  // Yuvarlak sırt ve üzerindeki yazı
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(t / 2, t / 2, h, 24, 1, false, Math.PI, Math.PI), binding);
  spine.scale.x = 0.34;
  spine.position.x = 0.004;
  spine.castShadow = true;
  const spineLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(t / 2 + 0.0012, t / 2 + 0.0012, h - 0.03, 24, 1, true, Math.PI, Math.PI),
    new THREE.MeshStandardMaterial({ map: map(drawSpine(i, texts.names[i], h, t * 1.2)), roughness: 0.72, bumpMap: cloth, bumpScale: 0.6, envMapIntensity: 0.7 }),
  );
  spineLabel.scale.x = 0.34;
  spineLabel.position.x = 0.003;

  // Kurdele ayraç
  const strip = new THREE.PlaneGeometry(0.055, 0.34, 1, 8);
  const sp = strip.attributes.position;
  for (let q = 0; q < sp.count; q++) {
    const u = 0.17 - sp.getY(q);
    sp.setZ(q, Math.sin(u * 9) * 0.018);
    sp.setX(q, sp.getX(q) + u * u * 0.5);
  }
  strip.computeVertexNormals();
  const ribbon = new THREE.Mesh(strip, new THREE.MeshStandardMaterial({ color: ["#15161a", "#ff8d6b", "#d5231a"][i], roughness: 0.5, side: THREE.DoubleSide }));
  ribbon.position.set(w * 0.3, -h / 2 - 0.12, 0);
  ribbon.castShadow = true;

  // Sayfa bloğu ve dönen dört yaprak
  const pw = w - 0.05;
  const ph = h - 0.07;
  const pt = t - 2 * BOARD;
  const ratio = ph / pw;
  const [left, right] = samplePages(texts)[i];
  // İç sayfalar kapalıyken görünmez: önce boş kâğıt konur, asıl çizim kitaplar ekrana gelince yapılır.
  const blank = () => map(drawPage(0.01, () => {}));
  const side = paper(drawEdge(false));
  const top = paper(drawEdge(true));
  const rightPage = new THREE.MeshStandardMaterial({ map: blank(), roughness: 0.93 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pt - 0.006), [side, side, top, top, rightPage, side]);
  block.position.set(pw / 2 + 0.004, 0, -0.003);
  block.castShadow = block.receiveShadow = true;
  const leaves = [0, 1, 2, 3, LAST].map(() => createLeaf(pw, ph, blank(), blank()));
  const swap = (m: THREE.MeshStandardMaterial, next: THREE.Texture) => {
    m.map?.dispose();
    m.map = next;
  };
  const printPages = [
    () => swap(leaves[LAST].front, map(drawPage(ratio, right))),
    () => {
      swap(rightPage, map(drawPage(ratio, () => {})));
      swap(leaves[LAST].back, map(drawPage(ratio, () => {}, true)));
    },
    () => swap(leaves[3].back, map(drawPage(ratio, left, true))),
    () => swap(leaves[0].front, map(drawPage(ratio, titlePage(texts.names[i])))),
    () => {
      const ruled = map(drawPage(ratio, ruledPage));
      leaves.slice(1, LAST).forEach((l) => swap(l.front, ruled));
    },
    () => {
      const ruled = map(drawPage(ratio, ruledPage, true));
      leaves.slice(0, 3).forEach((l) => swap(l.back, ruled));
    },
  ];
  for (const leaf of leaves) leaf.group.position.x = 0.004;

  // Menteşesinden açılan ön kapak
  const cover = new THREE.Group();
  cover.position.z = t / 2 - BOARD;
  const front = board();
  front.position.set(w / 2, 0, BOARD / 2);
  const face = new THREE.MeshStandardMaterial({ map: map(drawCover(i, h / w, topic, texts)), roughness: 0.7, bumpMap: cloth, bumpScale: 1.3 });
  const print = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.022, h - 0.022), face);
  print.position.set(w / 2, 0, BOARD + 0.0006);
  print.receiveShadow = true;
  const lining = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), new THREE.MeshStandardMaterial({ color: ["#15161a", "#ff8d6b", "#e2401f"][i], roughness: 0.9 }));
  lining.rotation.y = Math.PI;
  lining.position.set(w / 2, 0, -0.0006);
  cover.add(front, print, lining);

  // Tıklama alanı, görünmez
  const target = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, t + 0.05), new THREE.MeshBasicMaterial({ visible: false }));
  target.position.x = w / 2;

  group.add(back, spine, spineLabel, ribbon, block, ...leaves.map((l) => l.group), cover, target);

  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }));
  contact.rotation.set(-Math.PI / 2, 0, 0.42);
  contact.renderOrder = -1;

  return { group, printPages, cover, face, spine, spineLabel, ribbon, leaves, target, contact, w, h, t, pageW: pw, pageH: ph, open: 0, lift: -2.6, speed: 0 };
}
