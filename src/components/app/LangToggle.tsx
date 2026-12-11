"use client";
// English / हिंदी / বাংলা switch. Shown in the header and on the welcome screen.
import { useEffect } from "react";
import { LANGS, setLang, startLang, t as tr, useLang, type Lang } from "@/lib/i18n";

export default function LangToggle({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  useEffect(startLang, []);
  useEffect(() => {
    document.documentElement.lang = LANGS[lang].tag;
  }, [lang]);
  return (
    <div className={`lang-toggle${compact ? " is-compact" : ""}`} role="group" aria-label="Language / भाषा / ভাষা">
      {(Object.keys(LANGS) as Lang[]).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} lang={l}>
          {compact ? LANGS[l].short : LANGS[l].label}
        </button>
      ))}
    </div>
  );
}

/** Translate a fixed English string inside a server component. */
export function T({ children }: { children: string }) {
  useLang();
  return <>{tr(children)}</>;
}
