import type { Ref } from "react";
import { CHAT_GRADES } from "@/lib/chat";
import { useLang } from "@/lib/i18n";
import { gradeName } from "@/lib/lesson-export";
import { Icon } from "./Art";

/** Milimetre çizgileri: 1 cm = 100 birim. Santimde uzun, yarımda orta, ötekilerde kısa. */
const ticks = (kind: (mm: number) => boolean, length: number) => Array.from({ length: 69 }, (_, i) => i + 1).filter(kind).map((mm) => `M${mm * 10} 0V${length}`).join("");
const LONG = ticks((mm) => mm % 10 === 0, 46);
const HALF = ticks((mm) => mm % 10 === 5, 33);
const SHORT = ticks((mm) => mm % 5 !== 0, 21);

type Props = { ref: Ref<HTMLDivElement>; value: string; error: boolean; onPick: (grade: string) => void };

/**
 * Sınıf seçimi: iki parçalı katlanır cetvel. Eklem yeri kitabın sırtına gelir, telefonda cetvel katlanır.
 * Seçilen sayı kalemle daire içine alınır. Altında sıradan bir radyo grubu durur; klavye ve ekran okuyucu onu kullanır.
 */
export function Ruler({ ref, value, error, onPick }: Props) {
  const { t } = useLang();
  return (
    <div className="ruler" ref={ref} role="radiogroup" aria-labelledby="ruler-label" aria-describedby={error ? "ruler-error" : undefined}>
      {[0, 6].map((from) => (
        <div className="rule" key={from}>
          <svg viewBox="0 0 700 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={LONG} strokeWidth={2.4} /><path d={HALF} strokeWidth={1.7} /><path d={SHORT} strokeWidth={1.2} />
          </svg>
          {CHAT_GRADES.slice(from, from + 6).map((g) => (
            <label key={g}>
              <input type="radio" name="chat-grade" value={g} checked={value === g} onChange={() => onPick(g)} aria-label={gradeName(t, g)} />
              <b aria-hidden="true">{g}</b>
              {value === g && (
                <span className="circled" aria-hidden="true">
                  <svg viewBox="0 0 100 80"><path pathLength={1} d="M71 13C52 3 17 9 9 34C2 58 27 75 52 73C79 71 95 52 90 32C86 15 66 7 45 11" /></svg>
                  <Icon name="pencil" tone="r" />
                </span>
              )}
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}
