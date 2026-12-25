"use client";
// English / हिंदी / বাংলা switch. Shown in the header and on the welcome screen.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LANGS, setLang, startLang, t as tr, useLang, type Lang } from "@/lib/i18n";

export default function LangToggle({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  useEffect(startLang, []);
  useEffect(() => {
    document.documentElement.lang = LANGS[lang].tag;
  }, [lang]);
  if (compact) return <LangMenu lang={lang} />;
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

/** Header: one language icon; tap it to pick English, हिंदी or বাংলা. */
function LangMenu({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div className="lang-menu" ref={box}>
      <button type="button" className="header-share lang-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`Language / भाषा / ভাষা: ${LANGS[lang].label}`} title={LANGS[lang].label} onClick={() => setOpen(!open)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z" />
        </svg>
      </button>
      {open && (
        <div className="lang-pop" role="menu">
          {(Object.keys(LANGS) as Lang[]).map((l) => (
            <button
              key={l}
              type="button"
              role="menuitemradio"
              aria-checked={lang === l}
              lang={l}
              onClick={() => {
                setLang(l);
                setOpen(false);
              }}
            >
              {LANGS[l].label} {lang === l && <span aria-hidden>✓</span>}
            </button>
          ))}
          <Link href="/settings#language" className="lang-more" onClick={() => setOpen(false)}>
            {tr("Language settings")}
          </Link>
        </div>
      )}
    </div>
  );
}

/** Translate a fixed English string inside a server component. */
export function T({ children }: { children: string }) {
  useLang();
  return <>{tr(children)}</>;
}
