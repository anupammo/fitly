// A calmer Today for new families: the basics first, more cards as the week goes on, so the
// first visit isn't a wall of features. "Show everything" ends it at once.
import type { FamilyState } from "./family";

export const FULL_KEY = "fitly:home:full";
const DAY = 864e5;

/** Day of use, counted from the oldest profile (1 = the first day), or null once settled in. */
export function dayOfUse(s: FamilyState, today: string, full: boolean): number | null {
  if (full || !s.members.length) return null;
  const start = s.members.map((m) => m.createdAt).filter(Boolean).sort()[0];
  if (!start) return null;
  const day = Math.floor((Date.parse(today) - Date.parse(start)) / DAY) + 1;
  // Families who log a lot get everything sooner; anyone past a week has it all.
  const logged = Object.keys(s.logs ?? {}).filter((d) => d <= today).length;
  if (day > 7 || logged >= 5 || !Number.isFinite(day)) return null;
  return Math.max(1, day + Math.floor(logged / 2));
}

/** Which extra cards show on a given day (null = all). */
export function shows(day: number | null, card: "food" | "rest" | "insights" | "tea" | "wellbeing" | "challenge"): boolean {
  if (day === null) return true;
  if (card === "food" || card === "rest") return day >= 3;
  return day >= 5;
}
