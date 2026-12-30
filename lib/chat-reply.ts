import "server-only";
import { CHAT_LIMITS, HINT_STEPS, REPLY_KINDS, type Board, type ChatEvent, type ChatRequest, type ReplyKind } from "./chat";
import { chatMessages } from "./chat-prompts";
import { LIMITS } from "./lesson";
import { streamText } from "./openrouter";
import { guessPicture, readPicture, readValue, solve } from "./picture";

/** secrets: öğrenciye gitmemesi gereken cevap biçimleri */
type Header = { kind: ReplyKind; board: Board; secrets: string[]; answer: string };

const MAX_HEADER = 1500;
const LAST_RESORT = {
  tr: "Cevabı ben söylemeyeyim, sen bulabilirsin. Şimdiye kadar hangi adımı yaptın?",
  en: "I won’t give the answer, because you can find it. Which step have you done so far?",
};

/** Çizimi olmayan soruda "doğru" denmeden önce: gizli cevaptaki her sayı öğrencinin yazdığında da var mı? (6x + 2 yerine 6x) */
function fits(answer: string, message: string): boolean {
  const value = readValue(answer);
  if (value !== null && value === readValue(message)) return true;
  const numbers = (s: string): string[] => s.replace(/(\d),(\d)/g, "$1.$2").match(/\d+(?:\.\d+)?/g) ?? [];
  const written = numbers(message);
  return message.length > 60 || numbers(answer).every((n) => written.includes(n));
}

const EMPTY: Board = { topic: "", question: "", step: 0, picture: null, rows: [], solved: false };

/** Etiketi okur ve sol sayfanın yeni hâlini kurar. Basamağı ve süren soruyu model değil sunucu yürütür. */
function readHeader(line: string, before: Board, grade: string, asked: string): Header | null {
  try {
    const h = JSON.parse(line.slice(line.indexOf("{"), line.lastIndexOf("}") + 1));
    if (!REPLY_KINDS.includes(h.kind)) return null;
    let kind = h.kind as ReplyKind;
    // Yalın bir işlem ("6 x 7 kaç") açıklama değil alıştırmadır; böylece cevap koruması da devreye girer.
    if (kind === "explain" && !before.question && guessPicture(asked, grade)) kind = "open";
    // Model soruyu yazmayı unutursa öğrencinin ilk mesajı soru olur.
    const own = ["open", "hint"].includes(kind) && !before.question && (!before.topic || guessPicture(asked, grade)) ? asked : "";
    const said = String(h.question || own).trim().slice(0, CHAT_LIMITS.question);
    const working = !!before.question && !before.solved;
    // Yardım kartı dersin konusunu değiştirmez; öğrencinin derdi sayfanın başlığında yazmaz.
    const topic = String((kind !== "care" && h.topic) || before.topic || "").trim().slice(0, LIMITS.topic);
    let board: Board = { ...before, topic };

    // Açık bir soru yokken gelen ipucu, yeni bir sorunun açılışıdır.
    if (kind === "hint" && !working && said) kind = "open";
    // Sorusu yazılmamış açılış: süren soru varsa ipucu, yoksa açıklama sayılır.
    if ((kind === "open" || kind === "ask") && !said) kind = working ? "hint" : "explain";
    if (kind === "open" || kind === "ask") {
      board = { ...EMPTY, topic, question: said, picture: null };
      const picked = readPicture(h.picture, said, grade);
      board.picture = picked && picked.type !== "chain" ? picked : guessPicture(said, grade);
    } else if (kind === "hint" && working) {
      board.step = Math.min(HINT_STEPS, before.step + 1);
    } else if (kind === "right") {
      board.solved = !!before.question;
    } else if (kind === "explain" && !working) {
      const picture = readPicture(h.picture, "", grade);
      // Yeni açıklamanın şeması yoksa önceki şema durur; çözülmüş soru kalkar.
      board = { ...EMPTY, topic, picture: picture?.type === "chain" ? picture : before.picture?.type === "chain" ? before.picture : null };
    }

    const exact = solve(board.picture);
    const secrets = exact ? (exact[1] === 1 ? [String(exact[0]), ...(exact[0] < 0 ? [`−${-exact[0]}`] : [])] : [`${exact[0]}/${exact[1]}`, String(exact[0] / exact[1]).replace(".", ","), String(exact[0] / exact[1])].filter((v) => v.length < 8)) : [String(h.answer ?? "").trim()].filter(Boolean);
    if (kind === "hint" && working && !board.picture && before.step < HINT_STEPS) {
      const row = String(h.row ?? "").trim().slice(0, CHAT_LIMITS.row);
      const leaks = secrets.some((v) => leakPattern(v, board.question)?.test(row));
      board.rows = [...before.rows, leaks ? "" : row].slice(0, HINT_STEPS);
    }
    return { kind, board, secrets, answer: String(h.answer ?? "").trim() };
  } catch {
    return null;
  }
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Cevap koruması: modelin gizlice yazdığı doğru cevap, öğrenciye giden metinde geçiyor mu?
 * Cevap sorunun içinde zaten geçiyorsa (3x + 5 = 20 → 5) yalnızca sonuç bildiren biçimler yakalanır: "x = 5", "cevap 5".
 */
export function leakPattern(answer: string, known: string): RegExp | null {
  const bare = answer.replace(/^[^=]*=\s*/, "").replace(/[.\s]+$/, "").trim();
  if (!bare || bare.length > 60) return null;
  const value = escape(bare).replace(/\s+/g, "\\s*");
  const word = new RegExp(`(?<![\\p{L}\\d.,/])${value}(?![\\d/]|[.,]\\d${bare.length < 4 ? "|\\p{L}" : ""})`, bare.length > 1 ? "iu" : "u");
  if (!word.test(known)) return word;
  const end = "(?![\\d/]|[.,]\\d)";
  return new RegExp(
    [
      // "x = 5" ama "3x = 5" veya "2 + x = 5" değil
      `(?<![\\p{L}\\d])(?<![+\\-−·×*/]\\s?)\\p{L}\\s*=\\s*${value}${end}`,
      // "x 5 olur", "x’in değeri 5"
      `(?<![\\p{L}\\d’'])\\p{L}(?:[’']\\p{L}+)?\\s+(?:değeri\\s+|is\\s+|equals\\s+)?${value}${end}(?!\\s*[+\\-−·×*/=])`,
      // "cevap 5", "the answer is 5"
      `(?:cevap|cevab|yanıt|sonuç|sonuc|şık|seçenek|answer|result|option)[^\\d.!?\\n]{0,20}${value}${end}`,
    ].join("|"),
    "iu",
  );
}

/** Modelin cevabını olaylara çevirir. Cevabı ele veren metin öğrenciye ulaşmadan durdurulur. */
export async function* reply(req: ChatRequest, outcomes: string[], signal: AbortSignal): AsyncGenerator<ChatEvent> {
  const before = req.turns.findLast((t) => t.role === "tutor")?.board ?? { ...EMPTY, topic: req.topic };
  // Çizilen soruda öğrencinin yazdığı sayıyı model değil sunucu denetler.
  const exact = before.solved ? null : solve(before.picture);
  const tried = exact ? readValue(req.turns[req.turns.length - 1].text) : null;
  const correct = exact && tried !== null ? Math.abs(tried - exact[0] / exact[1]) < 0.006 : null;
  // Öğrencinin yazdıkları ve önceki sorular: bunlarda geçen bir değer zaten sır değildir.
  const known = req.turns.map((t) => (t.role === "student" ? t.text : t.board.question)).join("\n");

  const asked = req.turns[req.turns.length - 1].text;

  let retry: "" | "leak" | "format" | "check" = "";
  // Model etiket satırını ara sıra unutur; yalnızca o zaman üçüncü kez istenir. Cevap sızarsa iki deneme yeter.
  for (let attempt = 1; attempt <= 3; attempt++) {
    let raw = "";
    let header: Header | null = null;
    let text = "";
    let sent = 0;
    let leaks: RegExp[] = [];
    let hold = 0;
    let leaked = false;
    let unsure = false;

    for await (const piece of streamText(chatMessages(req, outcomes, retry, before, correct), 1500, signal)) {
      if (!header) {
        raw += piece;
        const start = raw.trimStart();
        const end = start.indexOf("\n");
        if (end < 0 && start.length < MAX_HEADER) continue;
        header = readHeader(end < 0 ? start : start.slice(0, end), before, req.grade, asked);
        if (!header) break;
        text = start.slice(end + 1).trimStart();
        if (correct) header = { ...header, kind: "right", board: { ...before, topic: header.board.topic, solved: true } };
        else if (correct === false && header.kind === "right") header = { ...header, kind: "good", board: { ...header.board, solved: false } };
        if (!["explain", "right", "care"].includes(header.kind) || (header.board.question && !header.board.solved)) {
          leaks = header.secrets.flatMap((v) => leakPattern(v, `${known}\n${header!.board.question}`) ?? []);
          hold = Math.max(0, ...header.secrets.map((v) => v.length)) + 6;
        }
        if (header.kind === "right" && !exact && attempt === 1 && before.question && !fits(header.answer, asked)) {
          unsure = true;
          break;
        }
        yield { type: "start", kind: header.kind, board: header.board };
        if (header.kind === "care") {
          yield { type: "done" };
          return;
        }
      } else text = text ? text + piece : piece.trimStart();

      const hit = leaks.map((l) => l.exec(text)).find(Boolean);
      if (hit) {
        leaked = true;
        text = text.slice(0, hit.index);
        break;
      }
      // Koruma açıkken metnin sonu bekletilir: cevap iki parçaya bölünmüş gelebilir.
      const safe = leaks.length ? text.lastIndexOf(" ", text.length - hold) : text.length;
      if (safe > sent) {
        yield { type: "text", text: text.slice(sent, safe) };
        sent = safe;
      }
    }

    if (unsure) {
      retry = "check";
      continue;
    }

    // Etiket tek satır gelip akış bittiyse (yalnızca care böyle olmalı).
    if (!header && raw) {
      header = readHeader(raw.trim(), before, req.grade, asked);
      if (header?.kind === "care") {
        yield { type: "start", kind: "care", board: header.board };
        yield { type: "done" };
        return;
      }
      header = null;
    }

    if (header && !leaked && text.trim()) {
      if (text.length > sent) yield { type: "text", text: text.slice(sent) };
      yield { type: "done" };
      return;
    }
    retry = leaked ? "leak" : "format";
    // Yalnızca ne olduğu yazılır, metin asla.
    console.error(`[chat] ${leaked ? "cevap sizmasi" : "etiketsiz cevap"}, deneme ${attempt}`);
    if (attempt >= 2 && header && leaked) {
      yield { type: "start", kind: header.kind, board: header.board };
      yield { type: "text", text: LAST_RESORT[req.lang] };
      yield { type: "done" };
      return;
    }
  }
  yield { type: "error", error: "bad_output" };
}

/** Plan ve kâğıt için: çözülmemiş sorunun sonucu "x = 6" ya da "cevap 6" gibi açıkça yazıyor mu? Metindeki sıradan sayılar sayılmaz. */
export function givesAway(text: string, secret: Board | string[] | undefined): boolean {
  const answer = !Array.isArray(secret) && secret && !secret.solved ? solve(secret.picture) : null;
  const answers = Array.isArray(secret) ? secret : answer ? [answer[1] === 1 ? String(answer[0]) : answer.join("/")] : [];
  return answers.some((v) => leakPattern(v, v)?.test(text));
}
