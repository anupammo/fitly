"use client";
// Shows the Hindi or Bengali version of server-rendered content when the reader picked that language.
// English is rendered on the server, so search engines and first paint always have it.
import { useLang } from "@/lib/i18n";

type Local = Partial<Record<"hi" | "bn", string>>;

export function LocalText({ en, local }: { en: string; local: Local }) {
  const l = useLang();
  return <>{(l !== "en" && local[l]) || en}</>;
}

export function LocalHtml({ en, local }: { en: string; local: Local }) {
  const l = useLang();
  const html = (l !== "en" && local[l]) || en;
  return <div lang={l !== "en" && local[l] ? (l === "hi" ? "hi-IN" : "bn-IN") : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
}
