"use client";
// English / हिंदी switch. Shown in the header and on the welcome screen.
import { useEffect } from "react";
import { setLang, startLang, t as tr, useLang } from "@/lib/i18n";

export default function LangToggle({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  useEffect(startLang, []);
  useEffect(() => {
    document.documentElement.lang = lang === "hi" ? "hi-IN" : "en-IN";
  }, [lang]);
  return (
    <div className={`lang-toggle${compact ? " is-compact" : ""}`} role="group" aria-label="Language / भाषा">
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
        {compact ? "EN" : "English"}
      </button>
      <button type="button" aria-pressed={lang === "hi"} onClick={() => setLang("hi")} lang="hi">
        {compact ? "हि" : "हिंदी"}
      </button>
    </div>
  );
}

/** Translate a fixed English string inside a server component. */
export function T({ children }: { children: string }) {
  useLang();
  return <>{tr(children)}</>;
}
