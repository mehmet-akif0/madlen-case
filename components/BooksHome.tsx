"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { COLORS, SIZES, drawCover, loadFonts } from "@/lib/books/covers";
import type { BooksScene, Live } from "@/lib/books/scene";
import { BOOK_TEXTS } from "@/lib/books/texts";
import { PageTitle, useLang } from "@/lib/i18n";
import { ChatBook, type ChatTopic } from "./ChatBook";
import { EssayBook } from "./EssayBook";
import { LangSwitch } from "./LangSwitch";
import { LessonBook, type LessonTopic } from "./LessonBook";

/** hash: açık kitabın adresi. inside: kitabın içinin adresi. go, back: kitaba girme düğmesinin yazısı. */
const BOOKS = [
  { id: "lesson", hash: "ders-hazirligi", inside: "ders", go: "openLesson", back: "returnToLesson" },
  { id: "chat", hash: "soru-defteri", inside: "defter", go: "openChat", back: "returnToChat" },
  { id: "essay", hash: "degerlendirme", inside: "kagit", go: "openEssay", back: "returnToEssay" },
] as const;
/** Kapaklara sığan uzunluk. Kitabın içindeki konu alanı daha uzun metin de alır. */
const TOPIC_MAX = 60;
/** books.css'teki telefon düzeniyle aynı koşul: iki sayfa yerine tek sayfa. */
const SINGLE_PAGE = "(max-width: 760px), (orientation: portrait)";

// 3D kütüphanesi ayrı bir dosyadır ve en baştan inmeye başlar; metinler ve butonlar onu beklemez.
const loadScene = () => import("@/lib/books/scene");
if (typeof window !== "undefined") loadScene().catch(() => {});

/** Yenileme denetimi sayfa ömründe bir kez yapılır. */
let started = false;

/** loading: 3D hazırlanıyor. 3d: sahne açık. flat: 3D açılamadı, düz kapaklar gösterilir. */
type Mode = "loading" | "3d" | "flat";

export function BooksHome() {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(-1);
  const [hot, setHot] = useState(-1);
  const [mode, setMode] = useState<Mode>("loading");
  const [topic, setTopic] = useState("");
  // Kitabın içi: inside yaklaşma başlayınca, arrived kamera sayfalara varınca doğru olur.
  const [inside, setInside] = useState(false);
  const [arrived, setArrived] = useState(false);
  // Yarım kalan iş varsa düğme "dön" der.
  const [hasLesson, setHasLesson] = useState(false);
  const [hasChat, setHasChat] = useState(false);
  const [hasEssay, setHasEssay] = useState(false);
  const unfinished = [hasLesson, hasChat, hasEssay];
  const [lessonTopic, setLessonTopic] = useState<LessonTopic | null>(null);
  const [chatTopic, setChatTopic] = useState<ChatTopic | null>(null);

  const stage = useRef<HTMLElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const enterButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const pages = useRef<(HTMLDivElement | null)[]>([]);
  const scene = useRef<BooksScene | null>(null);
  // Sahne bu değerleri her karede okur; React'i saniyede 60 kez yeniden çizdirmemek için state değil.
  const live = useRef<Live>({ scroll: 0, open: -1, hot: -1, inside: false, spread: { left: 0, top: 0, width: 1 } });
  const flat = useRef(false);

  function hover(i: number) {
    live.current.hot = i;
    setHot(i);
    scene.current?.redraw();
  }

  function show(i: number) {
    if (i === live.current.open) return;
    live.current.open = i;
    setOpen(i);
    if (i >= 0) hover(-1);
    window.history.replaceState(null, "", i < 0 ? location.pathname : `#${BOOKS[i].hash}`);
  }

  // Kaydırma konumu tek kaynaktır: 0 raf, 1-2-3 açık kitaplar. Geri kaydırmak kitabı kapatır.
  function followScroll() {
    if (flat.current || !stage.current || live.current.inside) return;
    live.current.scroll = Math.min(3, Math.max(0, scrollY / stage.current.offsetHeight));
    show(Math.min(2, Math.floor(live.current.scroll - 0.45)));
    scene.current?.redraw();
  }

  function goTo(i: number) {
    if (flat.current) show(i);
    else {
      scrollTo({ top: (i + 1) * (stage.current?.offsetHeight ?? 0), behavior: "instant" });
      followScroll();
    }
  }

  /** Kullanıcı seçimi: kitabı açar ve klavye odağını açılan metne taşır. */
  function select(i: number) {
    const before = live.current.open;
    goTo(i);
    if (i < 0) buttons.current[Math.max(before, 0)]?.focus({ preventScroll: true });
    else setTimeout(() => live.current.open === i && panels.current[i]?.focus({ preventScroll: true }), 800);
  }

  /** Kitabın iki sayfasının ekrandaki yeri; kamera tam buraya oturur. */
  function measure() {
    const { open } = live.current;
    const box = pages.current[open]?.getBoundingClientRect();
    if (!box) return;
    let { left, width } = box;
    if (matchMedia(SINGLE_PAGE).matches) {
      // Telefonda yalnızca sol sayfa ekranı doldurur.
      const page = Math.max(box.width, (box.height * SIZES[open][0]) / SIZES[open][1]);
      left = box.left + box.width / 2 - page / 2;
      width = page * 2;
    }
    live.current.spread = { left, top: box.top, width };
  }

  /** Açık olan kitabın içine girer. */
  function enter(push: boolean) {
    const address = BOOKS[live.current.open]?.inside;
    if (live.current.inside || !address) return;
    measure();
    live.current.inside = true;
    setInside(true);
    // entered: bu adrese site içinden gelindi, geri tuşu siteden çıkarmaz.
    if (push) window.history.pushState({ entered: true }, "", `#${address}`);
    if (scene.current) scene.current.redraw();
    else setArrived(true);
  }

  /** Önce yazılar solar, sonra kamera geri çekilir. */
  function leave() {
    if (!live.current.inside) return;
    setArrived(false);
    setTimeout(() => {
      live.current.inside = false;
      setInside(false);
      goTo(live.current.open);
      scene.current?.redraw();
      setTimeout(() => !live.current.inside && enterButtons.current[live.current.open]?.focus({ preventScroll: true }), 800);
    }, 220);
  }

  /** Doğrudan bir kitabın içini açar; başka bir kitabın içindeyken de çalışır. push: yeni bir geçmiş adımı açar, geri tuşu bulunduğu yere döner. */
  function jump(i: number, push: boolean) {
    const address = `#${BOOKS[i].inside}`;
    const go = () => {
      const entered = push || !!window.history.state?.entered;
      if (push) window.history.pushState({ entered }, "", address);
      live.current.inside = false;
      goTo(i);
      window.history.replaceState({ entered }, "", address);
      enter(false);
    };
    if (!live.current.inside) return go();
    setArrived(false);
    setTimeout(go, 220);
  }

  /** Geri dön düğmesi ile tarayıcının geri tuşu aynı işi yapar. */
  function goBack() {
    if (window.history.state?.entered) window.history.back();
    else {
      window.history.replaceState(null, "", `#${BOOKS[live.current.open].hash}`);
      leave();
    }
  }

  useEffect(() => {
    // Sayfa yenilenince her şey baştan başlar: raf, boş konu, boş sayfalar.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type === "reload" && !started) window.history.replaceState(null, "", location.pathname);
    started = true;
    history.scrollRestoration = "manual";
    const asked = BOOKS.findIndex((b) => `#${b.hash}` === location.hash);
    const askedInside = BOOKS.findIndex((b) => `#${b.inside}` === location.hash);
    if (askedInside >= 0) jump(askedInside, false);
    else if (asked >= 0) goTo(asked);
    else followScroll();

    const onKey = (e: KeyboardEvent) => {
      const { open } = live.current;
      if (live.current.inside) {
        // Açık bir listeyi Escape ile kapatmak kitaptan çıkarmamalı.
        if (e.key === "Escape" && !(e.target instanceof HTMLSelectElement)) goBack();
        return;
      }
      if (open < 0 || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return;
      if (e.key === "Escape") select(-1);
      if (e.key === "ArrowRight") select((open + 1) % 3);
      if (e.key === "ArrowLeft") select((open + 2) % 3);
    };
    const onPop = () => {
      const i = BOOKS.findIndex((b) => `#${b.inside}` === location.hash);
      if (i < 0) return leave();
      jump(i, false);
    };
    const onResize = () => {
      if (live.current.inside) measure();
      else followScroll();
    };
    addEventListener("scroll", followScroll, { passive: true });
    addEventListener("resize", onResize);
    addEventListener("popstate", onPop);
    addEventListener("keydown", onKey);
    return () => {
      history.scrollRestoration = "auto";
      removeEventListener("scroll", followScroll);
      removeEventListener("resize", onResize);
      removeEventListener("popstate", onPop);
      removeEventListener("keydown", onKey);
    };
    // Dinleyiciler yalnızca ref'leri okur, bir kez kurulmaları yeter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dil değişince kapaklar ve sayfalar o dilde yeniden çizilir.
  useEffect(() => {
    if (flat.current) return;
    const cancel = new AbortController();
    const canvas = document.createElement("canvas");
    canvasHost.current?.append(canvas);
    const goFlat = () => {
      if (cancel.signal.aborted) return;
      flat.current = true;
      scene.current = null;
      setMode("flat");
      if (live.current.inside) setArrived(true);
    };
    (async () => {
      try {
        const { createBooksScene } = await loadScene();
        const made = await createBooksScene({
          canvas, live: live.current, texts: BOOK_TEXTS[lang], topic: printedRef.current, signal: cancel.signal,
          onHover: hover, onSelect: select, onLost: goFlat,
          onArrive: () => live.current.inside && setArrived(true),
        });
        if (cancel.signal.aborted) return made?.stop();
        scene.current = made;
        if (made) setMode("3d");
      } catch (error) {
        console.warn("3D açılamadı, düz kapaklar gösteriliyor.", error);
        goFlat();
      }
    })();
    return () => {
      cancel.abort();
      scene.current?.stop();
      scene.current = null;
      canvas.remove();
      if (!flat.current) setMode("loading");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  // Konu kapaklara yazılır; her harfte değil, yazma kısa süre durunca.
  const [printed, setPrinted] = useState("");
  const printedRef = useRef("");
  useEffect(() => {
    const wait = setTimeout(() => {
      printedRef.current = topic.trim();
      setPrinted(printedRef.current);
    }, 140);
    return () => clearTimeout(wait);
  }, [topic]);
  useEffect(() => scene.current?.setTopic(printed), [printed]);

  function submit(e: FormEvent) {
    e.preventDefault();
    select(0);
  }

  return (
    <div className="books" data-mode={mode} data-open={open < 0 ? undefined : open} data-inside={inside || undefined}>
      <PageTitle page={inside && open >= 0 ? BOOK_TEXTS[lang].names[open] : undefined} />
      <a className="skip" href={`#${BOOKS[0].hash}`} onClick={(e) => { e.preventDefault(); select(0); }}>{t.home.skip}</a>
      <div className="books-film">
        <main className="books-stage" ref={stage}>
          <h1 className="books-mark">{t.siteName}</h1>
          <div className="books-canvas" ref={canvasHost} aria-hidden="true" />

          <div className="books-top">
            {inside && <button type="button" className="books-back" onClick={goBack}>{t.home.back}</button>}
            <form className="books-topic" onSubmit={submit}>
              <label htmlFor="home-topic">{t.home.topic}</label>
              <input
                id="home-topic" value={topic} maxLength={TOPIC_MAX} placeholder={t.home.topicPlaceholder} autoComplete="off" enterKeyHint="go"
                onChange={(e) => setTopic(e.target.value)}
              />
            </form>
            <p className="books-note">{t.aiNote}</p>
            <LangSwitch />
          </div>

          <nav aria-label={t.home.booksLabel} inert={inside}>
            <ul className="books-index">
              {BOOKS.map(({ id }, i) => (
                <li key={id}>
                  <button
                    type="button" ref={(el) => { buttons.current[i] = el; }} data-hot={hot === i} aria-current={open === i ? "true" : undefined}
                    onClick={() => select(i)} onPointerEnter={() => hover(i)} onPointerLeave={() => hover(-1)} onFocus={() => hover(i)} onBlur={() => hover(-1)}
                  >
                    {mode === "flat" && <FlatCover index={i} topic={printed} />}
                    <b>{BOOK_TEXTS[lang].names[i]}</b>
                    <small>{t.home[id].gives}</small>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {BOOKS.map(({ id, go, back }, i) => (
            <section
              key={id} className="books-panel" data-on={open === i && !inside} tabIndex={-1} aria-labelledby={`book-${id}`} ref={(el) => { panels.current[i] = el; }}
              style={{ "--book": COLORS[i] } as CSSProperties}
            >
              <h2 id={`book-${id}`}>{BOOK_TEXTS[lang].names[i]}</h2>
              <p>{t.home[id].about}</p>
              {topic.trim() && <p className="books-chosen">{t.home.yourTopic(topic.trim())}</p>}
              <button type="button" className="books-go" ref={(el) => { enterButtons.current[i] = el; }} onClick={() => enter(true)}>
                {t.home[unfinished[i] ? back : go]}
              </button>
              <button type="button" className="books-close" onClick={() => select(-1)}>{t.home.close}</button>
            </section>
          ))}
        </main>
      </div>
      <LessonBook
        ref={(el) => { pages.current[0] = el; }} on={arrived && open === 0} topic={printed} from={lessonTopic} onReady={setHasLesson}
        onChat={(next) => { setChatTopic(next); jump(1, true); }}
      />
      <ChatBook ref={(el) => { pages.current[1] = el; }} on={arrived && open === 1} topic={printed} from={chatTopic} onReady={setHasChat} />
      <EssayBook
        ref={(el) => { pages.current[2] = el; }} on={arrived && open === 2} topic={printed} onReady={setHasEssay}
        onLesson={(next) => { setLessonTopic(next); jump(0, true); }}
      />
    </div>
  );
}

function FlatCover({ index, topic }: { index: number; topic: string }) {
  const { lang } = useLang();
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let active = true;
    loadFonts().then(() => {
      if (active) host.current?.replaceChildren(drawCover(index, SIZES[index][1] / SIZES[index][0], topic, BOOK_TEXTS[lang]));
    });
    return () => {
      active = false;
    };
  }, [index, topic, lang]);
  return <span className="books-flat" ref={host} aria-hidden="true" />;
}
