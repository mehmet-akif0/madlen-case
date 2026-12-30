"use client";

import type { CurriculumSubject } from "@/lib/curriculum/client";
import { useLang } from "@/lib/i18n";

/** 2026-2027 öğretim yılında yeni programa henüz geçmeyen sınıflar (kaynak: tymm.meb.gov.tr, çerçeve planlar). */
const NOT_YET = ["4", "8", "12"];

/** "Family Life: hobbies" başlığın altında "Hobbies" olarak görünür. */
function short(title: string, topic: string) {
  const theme = `${title.replace(/^.*?: /, "")}: `;
  if (!topic.startsWith(theme)) return topic;
  const rest = topic.slice(theme.length);
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

type Props = {
  subject: CurriculumSubject;
  grade: string;
  gradeLabel: string;
  picked: { unit: string; topic: string } | null;
  onPick: (unit: string, topic: string) => void;
  /** Verilirse listeyi kapatan düğme görünür. */
  onClose?: () => void;
};

/** Sağ sayfadaki "İçindekiler": seçilen ders ve sınıfın müfredat temaları ve konuları. */
export function Contents({ subject, grade, gradeLabel, picked, onPick, onClose }: Props) {
  const { lang, t } = useLang();
  const c = t.lesson.contents;
  return (
    <div className="contents">
      <div className="contents-head">
        <h3 tabIndex={-1}>{c.title}</h3>
        {onClose && <button type="button" className="btn text" onClick={onClose}>{c.back}</button>}
      </div>
      <p>{gradeLabel}, {lang === "en" ? subject.en : subject.name}. {c.help}</p>
      {NOT_YET.includes(grade) && <p className="contents-note">{c.notYet}</p>}
      <ol className="contents-units">
        {subject.units.map((u) => (
          <li key={u.id}>
            <h4>{u.title}</h4>
            <ul>
              {u.topics.map((topic) => (
                <li key={topic}>
                  <button type="button" aria-pressed={picked?.unit === u.id && picked.topic === topic} onClick={() => onPick(u.id, topic)}>{short(u.title, topic)}</button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="contents-source">
        {c.source} <a href="https://tymm.meb.gov.tr/ogretim-programlari" target="_blank" rel="noreferrer">tymm.meb.gov.tr</a>
      </p>
    </div>
  );
}
