// 3D sahnenin güvenli tabanı: boyut, netlik, gizli sekme, azaltılmış hareket ve kaybolan ekran kartı bağlantısı.
import * as THREE from "three";

export type Frame = { dt: number; pointer: { x: number; y: number }; reduced: boolean };
type Options = {
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  frame: (f: Frame) => void;
  resize: (width: number, height: number) => void;
  onLost: () => void;
  /** true dönerse görüntü değişmiyordur, boşuna çizilmez. */
  still: () => boolean;
};

export function startStage({ canvas, scene, camera, renderer, frame, resize, onLost, still }: Options) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let ratio = Math.min(devicePixelRatio || 1, 2);
  let visible = true;
  let stopped = false;
  let raf = 0;
  let last = 0;
  let dirty = true;
  let slow = 0;
  let seen = 0;

  function fit() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    resize(w, h);
    dirty = true;
  }

  function draw(dt: number) {
    const k = 1 - Math.exp(-dt * 6);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    frame({ dt, pointer, reduced: motion.matches });
    renderer.render(scene, camera);
  }

  // Bilgisayar zorlanıyorsa netliği düşürür. Geri yükseltmez ki görüntü titremesin.
  function watch(ms: number) {
    if (++seen < 40 || ms > 250) return;
    slow = ms > 22 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 30 && ratio > 0.75) {
      ratio = Math.max(0.75, ratio * 0.8);
      slow = seen = 0;
      fit();
      draw(0);
    }
  }

  function loop(now: number) {
    raf = 0;
    if (!visible || document.hidden || stopped) return;
    const ms = last ? now - last : 16;
    last = now;
    if (motion.matches) {
      if (dirty) {
        dirty = false;
        pointer.tx = pointer.ty = 0;
        draw(1);
      }
    } else if (!still()) {
      draw(Math.min(ms / 1000, 0.05));
      watch(ms);
    }
    raf = requestAnimationFrame(loop);
  }
  const wake = () => {
    if (raf || stopped) return;
    last = seen = 0;
    raf = requestAnimationFrame(loop);
  };
  const redraw = () => {
    dirty = true;
  };

  const events = new AbortController();
  const on = { signal: events.signal };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (stopped) return;
    stop();
    onLost();
  }, on);
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true, ...on });
  document.addEventListener("pointerleave", () => {
    pointer.tx = pointer.ty = 0;
  }, on);
  document.addEventListener("visibilitychange", wake, on);
  motion.addEventListener("change", redraw, on);

  const sizes = new ResizeObserver(() => {
    fit();
    if (!stopped) draw(0);
  });
  const views = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  }, { rootMargin: "100px" });

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    events.abort();
    sizes.disconnect();
    views.disconnect();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  fit();
  draw(1);
  sizes.observe(canvas);
  views.observe(canvas);
  wake();
  return { redraw, stop };
}
