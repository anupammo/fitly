// Through-the-day logs that sit beside the checklist: steps and distance, naps and rest, the
// work commute, and the day's nutrition at a glance. Steps and rests live in the diary so they
// sync like meals; the commute is part of the person's profile.
import { getFood } from "@/data/foods";
import { dailyNeeds, dayMoves, liveEntries, newId, SUGARY, type Diary } from "./diary";
import { ageOf, isPregnant, stageOf, targets, type Member } from "./family";
import { dayKcal, mealDay } from "./meals";

// ---------- Steps and distance ----------

/** "phone" is the day's total read from Health Connect by the Android app; it replaces itself. */
export type StepEntry = { id: string; at: string; steps: number; src?: "manual" | "commute" | "phone"; gone?: boolean };

/** Step length in metres from height (about 41% of height). */
export const strideM = (m: Pick<Member, "heightCm" | "sex">) => ((m.heightCm || 160) * (m.sex === "female" ? 0.413 : 0.415)) / 100;
export const stepsToKm = (steps: number, m: Pick<Member, "heightCm" | "sex">) => Math.round(((steps * strideM(m)) / 1000) * 100) / 100;
export const kmToSteps = (km: number, m: Pick<Member, "heightCm" | "sex">) => Math.round((km * 1000) / strideM(m));
/** Walking burns about 0.04 kcal per step for a 70 kg adult. */
export const stepsKcal = (steps: number, kg: number) => Math.round(steps * 0.04 * ((kg || 60) / 70));

export function addSteps(d: Diary | undefined, date: string, memberId: string, steps: number, src: StepEntry["src"] = "manual", now = new Date().toISOString()): Diary {
  const day = d?.[date]?.[memberId] ?? {};
  const e: StepEntry = { id: newId(), at: now, steps: Math.round(Math.max(-100000, Math.min(100000, steps))), src };
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, steps: [...(day.steps ?? []), e] } } };
}

/**
 * Set the day's phone total (Health Connect). Earlier phone totals for that day are marked gone,
 * so phones syncing through the cloud agree on the newest reading. No change if it is the same.
 */
export function setPhoneSteps(d: Diary | undefined, date: string, memberId: string, steps: number, now = new Date().toISOString()): Diary | undefined {
  const n = Math.round(Math.max(0, Math.min(100000, steps)));
  const day = d?.[date]?.[memberId] ?? {};
  const list = day.steps ?? [];
  const live = liveEntries(list).filter((e) => e.src === "phone");
  if (live.length === 1 && live[0].steps === n) return d;
  if (!live.length && n === 0) return d;
  const kept = list.map((e) => (e.src === "phone" && !e.gone ? { ...e, gone: true, at: now } : e));
  const next = n > 0 ? [...kept, { id: newId(), at: now, steps: n, src: "phone" as const }] : kept;
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, steps: next } } };
}

/**
 * The day's steps. By hand: quick adds, totals, the commute, plus walks and runs in the activity
 * log. When the phone's step counter is synced, it already counts those walks, so the day's
 * total is the larger of the two rather than their sum.
 */
export function daySteps(d: Diary | undefined, date: string, m: Member) {
  const day = d?.[date]?.[m.id];
  const entries = liveEntries(day?.steps);
  const hand = entries.filter((e) => e.src !== "phone");
  const logged = Math.max(0, hand.reduce((a, e) => a + e.steps, 0));
  const phone = entries.filter((e) => e.src === "phone").reduce((a, e) => Math.max(a, e.steps), 0);
  const fromMoves = dayMoves(day?.moves, m.weightKg).steps;
  const byHand = logged + fromMoves;
  const total = Math.max(phone, byHand);
  const goal = targets(m, date).steps ?? (stageOf(ageOf(m, date)) === "child" ? 10000 : 9000);
  return { logged, fromMoves, byHand, phone, total, goal, km: stepsToKm(total, m), kcal: stepsKcal(total, m.weightKg), commuted: hand.some((e) => e.src === "commute") };
}

// ---------- Naps and rest ----------

export type RestKind = "nap" | "rest";
export type RestEntry = { id: string; at: string; kind: RestKind; start: string; end: string; gone?: boolean };

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const restMinutes = (r: Pick<RestEntry, "start" | "end">) => {
  const x = toMin(r.end) - toMin(r.start);
  return x > 0 ? x : x + 1440;
};

export function addRest(d: Diary | undefined, date: string, memberId: string, kind: RestKind, start: string, end: string, now = new Date().toISOString()): Diary {
  const day = d?.[date]?.[memberId] ?? {};
  const e: RestEntry = { id: newId(), at: now, kind, start, end };
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, rests: [...(day.rests ?? []), e] } } };
}

export function dayRests(d: Diary | undefined, date: string, memberId: string) {
  const list = liveEntries(d?.[date]?.[memberId]?.rests).sort((a, b) => a.start.localeCompare(b.start));
  const nap = list.filter((r) => r.kind === "nap").reduce((a, r) => a + restMinutes(r), 0);
  const rest = list.filter((r) => r.kind === "rest").reduce((a, r) => a + restMinutes(r), 0);
  return { list, nap, rest };
}

/** Advice on a day's naps: short and early is best for adults; children need theirs. */
export function napTips(m: Member, date: string, list: RestEntry[]): { text: string; tone: "good" | "info" | "warn" }[] {
  const naps = list.filter((r) => r.kind === "nap");
  if (!naps.length) return [];
  const age = ageOf(m, date);
  if (age < 6) return [{ text: "Daytime naps help young children grow. Keep them at the same time each day", tone: "good" }];
  const tips: { text: string; tone: "good" | "info" | "warn" }[] = [];
  const total = naps.reduce((a, r) => a + restMinutes(r), 0);
  const late = naps.some((r) => toMin(r.start) >= 15 * 60);
  if (total > 90) tips.push({ text: "Long naps can make it harder to sleep at night. Try to keep naps under 30 minutes", tone: "warn" });
  else if (naps.every((r) => restMinutes(r) <= 30)) tips.push({ text: "A short nap of 10 to 30 minutes boosts energy without grogginess. Well done", tone: "good" });
  if (late) tips.push({ text: "Naps after 3 pm can push your bedtime later. Nap earlier if you can", tone: "info" });
  return tips;
}

// ---------- Commute ----------

export type CommuteMode = "walk" | "cycle" | "bus" | "train" | "metro" | "auto" | "bike" | "car" | "home";
export type Commute = { mode: CommuteMode; km: number; minutes: number; days: number[] };
export const COMMUTE_MODES: Record<CommuteMode, { label: string; emoji: string; active: boolean; met: number }> = {
  walk: { label: "Walk", emoji: "🚶", active: true, met: 3.8 },
  cycle: { label: "Cycle", emoji: "🚲", active: true, met: 6.8 },
  bus: { label: "Bus", emoji: "🚌", active: false, met: 1.3 },
  train: { label: "Local train", emoji: "🚆", active: false, met: 1.3 },
  metro: { label: "Metro", emoji: "🚇", active: false, met: 1.3 },
  auto: { label: "Auto or cab", emoji: "🛺", active: false, met: 1.3 },
  bike: { label: "Scooter or bike", emoji: "🛵", active: false, met: 1.5 },
  car: { label: "Car", emoji: "🚗", active: false, met: 1.3 },
  home: { label: "Work from home", emoji: "🏠", active: false, met: 0 },
};

export function cleanCommute(x: Partial<Commute> | null | undefined): Commute | null {
  if (!x || !x.mode || !(x.mode in COMMUTE_MODES)) return null;
  if (x.mode === "home") return { mode: "home", km: 0, minutes: 0, days: [] };
  const km = Math.round(Math.min(150, Math.max(0.1, Number(x.km) || 0)) * 10) / 10;
  const minutes = Math.round(Math.min(240, Math.max(1, Number(x.minutes) || 0)));
  const days = [...new Set((x.days ?? []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  return { mode: x.mode, km, minutes, days: days.length ? days : [1, 2, 3, 4, 5] };
}

/** A usual work day's travel: both ways. Walking adds steps; riding is time sitting. */
export function commuteDay(m: Member, date: string) {
  const c = m.commute;
  if (!c || c.mode === "home") return null;
  const weekday = new Date(`${date}T12:00:00`).getDay();
  const mode = COMMUTE_MODES[c.mode];
  const km = c.km * 2;
  const minutes = c.minutes * 2;
  const steps = c.mode === "walk" ? kmToSteps(km, m) : 0;
  const kcal = Math.round((mode.met * (m.weightKg || 60) * minutes) / 60);
  const weekKm = Math.round(km * c.days.length * 10) / 10;
  const tips: string[] = [];
  if (!mode.active) {
    tips.push(c.mode === "car" || c.mode === "bike" || c.mode === "auto" ? "Park or get dropped 500 m away and walk the rest: about 1,300 extra steps a day" : "Get off one stop early and walk: about 1,000 to 1,500 extra steps a day");
    if (minutes >= 90) tips.push("Long commute: stand up and stretch your back and legs when you arrive");
  } else tips.push("Your commute counts as exercise. Carry water and wear comfortable shoes");
  return { workday: c.days.includes(weekday), km, minutes, steps, kcal, weekKm, active: mode.active, tips };
}

// ---------- The day's nutrition at a glance ----------

export type NutriRow = { key: string; label: string; emoji: string; have: number; need: number; unit: string; limit?: boolean };

/** Calories, macros, vitamins and minerals eaten today against the person's needs. */
export function dayNutrition(d: Diary | undefined, date: string, m: Member) {
  const day = d?.[date]?.[m.id];
  const { total } = mealDay(day?.food, m);
  const t = targets(m, date);
  const kcalGoal = dayKcal(m, t, isPregnant(m));
  const need = dailyNeeds(m, date);
  const protein = t.proteinG ?? Math.round((m.weightKg || 30) * (t.stage === "child" || t.stage === "teen" ? 1 : 0.83));
  let sugar = 0;
  for (const e of liveEntries(day?.food)) {
    const f = getFood(e.slug);
    if (!f) continue;
    if (e.slug === "sugar" || e.slug === "jaggery") sugar += f.carbs * (e.qty ?? 1);
    else if (SUGARY.includes(e.slug)) sugar += f.carbs * 0.6 * (e.qty ?? 1);
  }
  const moves = dayMoves(day?.moves, m.weightKg);
  const steps = daySteps(d, date, m);
  // The daily need already allows for about 3,000 steps of ordinary moving about; only steps beyond
  // that count, and steps from walks and runs are not counted twice.
  const burned = moves.kcal + stepsKcal(Math.max(0, Math.max(0, steps.total - 3000) - steps.fromMoves), m.weightKg);
  const r = (n: number) => Math.round(n * 10) / 10;
  const macros: NutriRow[] = [
    { key: "protein", label: "Protein", emoji: "💪", have: r(total.protein), need: protein, unit: "g" },
    { key: "carbs", label: "Carbs", emoji: "🌾", have: r(total.carbs), need: Math.round((kcalGoal * 0.55) / 4), unit: "g" },
    { key: "fat", label: "Fat", emoji: "🧈", have: r(total.fat), need: Math.round((kcalGoal * 0.28) / 9), unit: "g", limit: true },
    { key: "fiber", label: "Fibre", emoji: "🥬", have: r(total.fiber), need: need.fiber, unit: "g" },
    { key: "sugar", label: "Added sugar", emoji: "🍬", have: r(sugar), need: 25, unit: "g", limit: true },
  ];
  const micros: NutriRow[] = [
    { key: "vitC", label: "Vitamin C", emoji: "🍊", have: Math.round(total.vitC), need: need.vitC, unit: "mg" },
    { key: "vitA", label: "Vitamin A", emoji: "🥕", have: Math.round(total.vitA), need: need.vitA, unit: "µg" },
    { key: "iron", label: "Iron", emoji: "🩸", have: r(total.iron), need: need.iron, unit: "mg" },
    { key: "calcium", label: "Calcium", emoji: "🦴", have: Math.round(total.calcium), need: need.calcium, unit: "mg" },
    { key: "potassium", label: "Potassium", emoji: "🍌", have: Math.round(total.potassium), need: need.potassium, unit: "mg" },
    { key: "folate", label: "Folate", emoji: "🌿", have: Math.round(total.folate), need: need.folate, unit: "µg" },
  ];
  const eaten = Math.round(total.kcal);
  return { eaten, kcalGoal, burned, left: kcalGoal - eaten + burned, macros, micros, empty: !liveEntries(day?.food).length };
}
