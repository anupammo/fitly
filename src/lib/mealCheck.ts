// Lunch and dinner need an answer every day: the time they were eaten, or "skipped". From a
// little after the usual time until it is answered, Today shows a card asking, the in-app warning
// rings, and follow-up notifications (with "Ate just now" and "Skipped" buttons) keep asking.
// The answer is stored with the day's check-in (Habit.meals), so the meal-timing score uses it.
import { localIso, type FamilyState, type Habit, type Member } from "./family";
import { plannedTime } from "./rhythm";

export type ConfirmSlot = "lunch" | "dinner";
export const CONFIRM_SLOTS: ConfirmSlot[] = ["lunch", "dinner"];

/** Minutes after the usual time before Fitly starts asking. */
export const ASK_AFTER = 30;

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const validTime = (x: unknown): x is string => typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);

/** The answer for this meal today: "13:40", "skip", or undefined when not answered yet. */
export function mealAnswer(s: FamilyState, memberId: string, date: string, slot: ConfirmSlot): string | undefined {
  const v = s.habits?.[date]?.[memberId]?.meals?.[slot];
  return v === "skip" || validTime(v) ? v : undefined;
}

/** False when the person's routine says they usually don't eat this meal. */
export function eatsMeal(m: Member, slot: ConfirmSlot) {
  return !m.day?.meals || Object.keys(m.day.meals).length === 0 || Boolean(m.day.meals[slot]);
}

/** The usual time, "13:30". */
export const usualTime = (m: Member, slot: ConfirmSlot) => {
  const t = plannedTime(m, slot);
  return validTime(t) ? t : slot === "lunch" ? "13:30" : "20:30";
};

/** Minutes since the meal's usual time (negative before it). */
export const minutesPast = (m: Member, slot: ConfirmSlot, now: Date) => now.getHours() * 60 + now.getMinutes() - toMin(usualTime(m, slot));

export type MealDue = { slot: ConfirmSlot; usual: string; late: number };

/** Meals waiting for an answer at `now`, earliest first. */
export function mealsToConfirm(s: FamilyState, m: Member, now: Date): MealDue[] {
  const date = localIso(now);
  const out: MealDue[] = [];
  for (const slot of CONFIRM_SLOTS) {
    if (!eatsMeal(m, slot) || mealAnswer(s, m.id, date, slot)) continue;
    const late = minutesPast(m, slot, now);
    if (late < ASK_AFTER) continue;
    out.push({ slot, usual: usualTime(m, slot), late });
  }
  return out;
}

/** Save the answer ("13:40" or "skip") into the day's check-in. */
export function recordMeal(s: FamilyState, date: string, memberId: string, slot: ConfirmSlot, value: string, nowIso = new Date().toISOString()): FamilyState {
  if (value !== "skip" && !validTime(value)) return s;
  const h: Habit = s.habits?.[date]?.[memberId] ?? {};
  if (h.meals?.[slot] === value) return s;
  return {
    ...s,
    habits: { ...s.habits, [date]: { ...s.habits?.[date], [memberId]: { ...h, meals: { ...h.meals, [slot]: value }, at: nowIso } } },
  };
}

/** The clock time now, rounded down to 5 minutes: "13:40". */
export const nowTime = (now = new Date()) => hhmm(Math.floor((now.getHours() * 60 + now.getMinutes()) / 5) * 5);

/** What the time box shows first: now if it is near the usual time, else the usual time. */
export function suggestedTime(m: Member, slot: ConfirmSlot, now = new Date()) {
  const late = minutesPast(m, slot, now);
  return late >= -60 && late <= 150 ? nowTime(now) : usualTime(m, slot);
}

/**
 * Food added to lunch or dinner around its usual time also answers the question, with the time
 * it was added. Food added much later (filling in the diary at night) does not guess a time.
 */
export function autoRecord(s: FamilyState, date: string, member: Member, slot: string, now = new Date()): FamilyState {
  if (slot !== "lunch" && slot !== "dinner") return s;
  if (date !== localIso(now) || mealAnswer(s, member.id, date, slot)) return s;
  const late = minutesPast(member, slot, now);
  if (late < -90 || late > 180) return s;
  return recordMeal(s, date, member.id, slot, nowTime(now), now.toISOString());
}

/** Follow-up notification times for a meal: about 45 minutes after, then again later. */
export function followUpTimes(m: Member | undefined, slot: ConfirmSlot): [string, string] {
  const u = toMin(m ? usualTime(m, slot) : slot === "lunch" ? "13:30" : "20:30");
  return [hhmm(u + 45), hhmm(u + (slot === "lunch" ? 120 : 105))];
}
