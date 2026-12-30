"use client";

import { useLang } from "@/lib/i18n";

export function LangSwitch() {
  const { lang, t, setLang } = useLang();
  const other = lang === "tr" ? "en" : "tr";
  return (
    <button type="button" className="lang" lang={other} aria-label={t.switchLang} onClick={() => setLang(other)}>
      <span aria-hidden="true" data-on={lang === "tr"}>TR</span>
      <span aria-hidden="true" data-on={lang === "en"}>EN</span>
    </button>
  );
}
