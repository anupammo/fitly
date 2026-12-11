"use client";
// Language switch for the app screens. English strings are the keys; HI maps them to Hindi.
// Keys may hold {placeholders}. t("Drink {n} glasses", { n: 8 }) fills them in, and a string built
// elsewhere ("Drink 8 glasses") is matched against the same key so library text translates too.
import { useSyncExternalStore } from "react";
import { HI } from "./i18n-hi";

export type Lang = "en" | "hi";
const KEY = "fitly:lang";

function stored(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "en" || v === "hi") return v;
    return navigator.language?.toLowerCase().startsWith("hi") ? "hi" : "en";
  } catch {
    return "en";
  }
}

// Starts as English so the first client render matches the server HTML; startLang() switches after hydration.
let lang: Lang = "en";
let started = false;
const listeners = new Set<() => void>();

/** Apply the saved language. Called once from an effect after the page hydrates. */
export function startLang() {
  if (started) return;
  started = true;
  const saved = stored();
  if (saved !== lang) setLang(saved, false);
}

export const getLang = () => lang;

export function setLang(next: Lang, remember = true) {
  lang = next;
  started = true;
  if (remember)
    try {
      localStorage.setItem(KEY, next);
    } catch {}
  if (typeof document !== "undefined") document.documentElement.lang = next === "hi" ? "hi-IN" : "en-IN";
  listeners.forEach((l) => l());
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => lang,
    () => "en",
  );
}

/** Subscribe the component to language changes and return the translator. */
export function useT() {
  useLang();
  return t;
}

/** Locale for dates and numbers. */
export const locale = () => (lang === "hi" ? "hi-IN" : "en-IN");

type Vars = Record<string, string | number>;
const fill = (s: string, vars: Vars) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

// Placeholders with these names only match numbers, so a loose template cannot swallow unrelated text.
const NUMERIC = new Set(["n", "a", "b", "d", "l", "v", "kg", "lo", "hi"]);

type Pattern = { re: RegExp; names: string[]; hi: string };
let patterns: Pattern[] | null = null;
function compiled(): Pattern[] {
  if (patterns) return patterns;
  patterns = Object.entries(HI)
    .filter(([en]) => /\{\w+\}/.test(en))
    .map(([en, hi]) => {
      const names: string[] = [];
      const src = en
        .split(/(\{\w+\})/)
        .map((part) => {
          const m = /^\{(\w+)\}$/.exec(part);
          if (m) {
            names.push(m[1]);
            return NUMERIC.has(m[1]) ? "([\\d.,:+\\-−]+)" : "(.+?)";
          }
          return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("");
      return { re: new RegExp(`^${src}$`, "s"), names, hi };
    })
    // Longer, more specific templates first.
    .sort((a, b) => b.re.source.length - a.re.source.length);
  return patterns;
}

/** Translate to Hindi when Hindi is on. Unknown strings stay in English. */
export function t(en: string, vars?: Vars): string {
  if (lang === "en" || !en) return vars ? fill(en, vars) : en;
  return translate(en, vars, 0);
}

function translate(en: string, vars: Vars | undefined, depth: number): string {
  const exact = HI[en];
  if (exact !== undefined) return vars ? fill(exact, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === "string" ? translate(v, undefined, depth + 1) : v]))) : exact;
  if (vars) return fill(en, vars);
  if (depth > 3 || /^[\d\s.,:/%+-]*$/.test(en)) return en;
  for (const p of compiled()) {
    const m = p.re.exec(en);
    if (!m) continue;
    const got: Vars = {};
    p.names.forEach((n, i) => (got[n] = translate(m[i + 1], undefined, depth + 1)));
    return fill(p.hi, got);
  }
  return en;
}

/** For tests: switch language without touching storage or the DOM. */
export function _setLangForTest(l: Lang) {
  lang = l;
}
