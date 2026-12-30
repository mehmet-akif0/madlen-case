"use client";

import { useEffect, useState } from "react";
import { loadCurriculum, type CurriculumSubject } from "@/lib/curriculum/client";
import { useLang } from "@/lib/i18n";

/** Seçilen sınıfın müfredatı. failed: liste açılamadı, konu elle yazılır. */
export function useSubjects(grade: string, onLoad: (subjects: CurriculumSubject[]) => void) {
  const [list, setList] = useState<{ grade: string; subjects: CurriculumSubject[] | "failed" } | null>(null);
  useEffect(() => {
    if (!grade) return;
    let current = true;
    loadCurriculum(grade).then(
      (subjects) => {
        if (!current) return;
        setList({ grade, subjects });
        onLoad(subjects);
      },
      () => current && setList({ grade, subjects: "failed" }),
    );
    return () => void (current = false);
    // onLoad yalnızca state günceller; sınıf değişmeden yeniden yüklemek gerekmez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade]);
  const ready = list?.grade === grade;
  return { subjects: ready && list.subjects !== "failed" ? list.subjects : [], failed: ready && list.subjects === "failed" };
}

type Props = { id: string; grade: string; subjects: CurriculumSubject[]; failed: boolean; value: string; onChange: (subject: string) => void };

/** Sınıfın müfredatındaki dersler; zorunlu ve seçmeli olarak iki grup. */
export function SubjectSelect({ id, grade, subjects, failed, value, onChange }: Props) {
  const { lang, t } = useLang();
  const l = t.lesson;
  return (
    <div className="field">
      <label htmlFor={id}>{l.subject} <span className="hint">({l.optional})</span></label>
      <select id={id} value={value} disabled={!subjects.length} onChange={(e) => onChange(e.target.value)}>
        <option value="">{!grade ? l.subjectWait : failed ? l.subjectFailed : grade === "K" ? l.subjectKindergarten : l.subjectNone}</option>
        {[false, true].map((elective) => {
          const group = subjects.filter((s) => s.elective === elective);
          return group.length > 0 && (
            <optgroup key={String(elective)} label={elective ? l.subjectElective : l.subjectMain}>
              {group.map((s) => <option key={s.id} value={s.id}>{lang === "en" ? s.en : s.name}</option>)}
            </optgroup>
          );
        })}
      </select>
    </div>
  );
}
