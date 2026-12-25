// Reads a shared achievement from the link (/s?k=streak&n=12&by=Asha) into safe display text.
import { badges, defaultFamily } from "@/lib/family";
import { template } from "@/lib/challenges";

export type Shared = { emoji: string; big: string; title: string; sub: string };

const clean = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** latin: drop names the preview image font cannot draw (it only has Latin letters). */
export function readShare(q: Record<string, string | string[] | undefined>, latin = false): Shared {
  const k = clean(q.k);
  const n = Math.max(0, Math.min(9999, Math.round(Number(clean(q.n)) || 0)));
  const raw = clean(q.by).slice(0, 24);
  const ok = /^[\p{L} .'-]{1,24}$/u.test(raw) && !(latin && /[^\u0000-\u024f]/.test(raw));
  const by = ok ? raw.trim() : "";
  const who = by || "A Fitly family";
  const badge = badges(defaultFamily(), "2026-01-01").find((b) => b.id === clean(q.b));
  switch (k) {
    case "bmi": {
      // n is the BMI times 10 (24.0 -> 240).
      const b = Math.max(100, Math.min(700, n)) / 10;
      const band = b < 18.5 ? "Underweight" : b < 23 ? "Healthy" : b < 25 ? "Overweight" : "Obese";
      return { emoji: "⚖️", big: b.toFixed(1), title: by ? `${by}'s BMI is ${b.toFixed(1)}: ${band}` : `BMI ${b.toFixed(1)}: ${band}`, sub: "Checked with the Asian-Indian BMI guideline on Fitly" };
    }
    case "streak":
      return { emoji: "🔥", big: String(n), title: `${who} is on a ${n}-day health streak`, sub: "Daily water, food, sleep and movement goals, ticked every day" };
    case "level":
      return { emoji: "⭐", big: `Level ${n}`, title: `${who} reached level ${n}`, sub: "Earning XP for healthy habits with the family" };
    case "perfect":
      return { emoji: "✅", big: "100%", title: `${who} finished every health task today`, sub: "Water, food, sleep and movement: all done" };
    case "week":
      return { emoji: "📊", big: `${n}%`, title: `${who}'s family hit ${n}% of their goals this week`, sub: "A weekly health report for the whole family" };
    case "challenge": {
      const c = template(clean(q.c));
      const name = c?.title ?? "family challenge";
      return { emoji: "🚀", big: `${n}%`, title: `${who}'s family finished the ${name}`, sub: c?.detail ?? "A week of healthy habits, together" };
    }
    case "badge":
      return { emoji: "🏅", big: badge?.title ?? "Badge", title: `${who} earned the “${badge?.title ?? "new"}” badge`, sub: badge?.detail ?? "A new health milestone" };
    default:
      return { emoji: "💚", big: "Fitly", title: "Healthy habits for the whole family", sub: "Free daily health plan for Indian families" };
  }
}
