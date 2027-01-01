// Reads a shared achievement from the link (/s?k=streak&n=12&by=Asha) into safe display text.
import { badges, defaultFamily } from "@/lib/family";
import { template } from "@/lib/challenges";

export type Shared = { emoji: string; big: string; title: string; sub: string };
type Tr = (en: string, vars?: Record<string, string | number>) => string;
const fill: Tr = (en, vars) => (vars ? en.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : en);

const clean = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** latin: drop names the preview image font cannot draw (it only has Latin letters). */
export function readShare(q: Record<string, string | string[] | undefined>, latin = false, t: Tr = fill): Shared {
  const k = clean(q.k);
  const n = Math.max(0, Math.min(9999, Math.round(Number(clean(q.n)) || 0)));
  const raw = clean(q.by).slice(0, 24);
  const ok = /^[\p{L} .'-]{1,24}$/u.test(raw) && !(latin && /[^\u0000-\u024f]/.test(raw));
  const by = ok ? raw.trim() : "";
  const who = by || t("A Fitly family");
  const badge = badges(defaultFamily(), "2026-01-01").find((b) => b.id === clean(q.b));
  switch (k) {
    case "bmi": {
      // n is the BMI times 10 (24.0 -> 240).
      const b = Math.max(100, Math.min(700, n)) / 10;
      const band = t(b < 18.5 ? "Underweight" : b < 23 ? "Healthy" : b < 25 ? "Overweight" : "Obese");
      return { emoji: "⚖️", big: b.toFixed(1), title: by ? t("{who}'s BMI is {v}: {band}", { who: by, v: b.toFixed(1), band }) : t("BMI {v}: {band}", { v: b.toFixed(1), band }), sub: t("Checked with the Asian-Indian BMI guideline on Fitly") };
    }
    case "streak":
      return { emoji: "🔥", big: String(n), title: t("{who} is on a {n}-day health streak", { who, n }), sub: t("Daily water, food, sleep and movement goals, ticked every day") };
    case "level":
      return { emoji: "⭐", big: t("Level {n}", { n }), title: t("{who} reached level {n}", { who, n }), sub: t("Earning XP for healthy habits with the family") };
    case "perfect":
      return { emoji: "✅", big: "100%", title: t("{who} finished every health task today", { who }), sub: t("Water, food, sleep and movement: all done") };
    case "week":
      return { emoji: "📊", big: `${n}%`, title: t("{who}'s family hit {n}% of their goals this week", { who, n }), sub: t("A weekly health report for the whole family") };
    case "challenge": {
      const c = template(clean(q.c));
      const name = t(c?.title ?? "family challenge");
      return { emoji: "🚀", big: `${n}%`, title: t("{who}'s family finished the {name}", { who, name }), sub: t(c?.detail ?? "A week of healthy habits, together") };
    }
    case "badge":
      return { emoji: "🏅", big: t(badge?.title ?? "Badge"), title: t("{who} earned the “{name}” badge", { who, name: t(badge?.title ?? "Badge") }), sub: t(badge?.detail ?? "A new health milestone") };
    default:
      return { emoji: "💚", big: "Fitly", title: t("Healthy habits for the whole family"), sub: t("Free daily health plan for Indian families") };
  }
}
