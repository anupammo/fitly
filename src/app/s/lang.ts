// Server-side words for the public share page (/s?...&l=hi). The app's translator (lib/i18n) runs
// in the browser; here the dictionary is read directly, exact matches only.
import { HI } from "@/lib/i18n-hi";
import { BN } from "@/lib/i18n-bn";

export type ShareLang = "en" | "hi" | "bn";
export const shareLang = (v: unknown): ShareLang => (v === "hi" || v === "bn" ? v : "en");

export function translator(l: ShareLang) {
  const dict = l === "hi" ? HI : l === "bn" ? BN : null;
  const tx = (en: string) => (dict && dict[en] !== undefined ? dict[en] : en);
  return (en: string, vars?: Record<string, string | number>) =>
    tx(en).replace(/\{(\w+)\}/g, (m, k: string) => (vars && k in vars ? String(vars[k]) : m));
}
