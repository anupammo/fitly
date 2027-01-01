// Daily sleep score and meal-timing score from the check-in answers, and the weekly patterns
// behind them. Pure functions, unit-tested; text is English and translated at display time.
import { addDays } from "./calculators";
import { bedTarget, isBaby, targets, type FamilyState, type Habit, type IconName, type Member } from "./family";
import { sleptHours, toMin } from "./habits";
import { SLOTS, TIMED, type TimedSlot } from "./meals";

export type Part = { key: string; label: string; got: number; max: number; note: string; vars?: Record<string, string | number> };
export type Score = { score: number; grade: "great" | "good" | "fair" | "poor"; label: string; parts: Part[] };

const GRADES: [number, Score["grade"], string][] = [
  [85, "great", "Great"],
  [70, "good", "Good"],
  [50, "fair", "Fair"],
  [0, "poor", "Needs care"],
];
function graded(parts: Part[]): Score {
  const max = parts.reduce((a, p) => a + p.max, 0);
  const score = max ? Math.round((parts.reduce((a, p) => a + p.got, 0) / max) * 100) : 0;
  const [, grade, label] = GRADES.find(([min]) => score >= min)!;
  return { score, grade, label, parts };
}

/** Minutes after 18:00, so 23:30 and 00:30 compare the right way round. */
export const fromEvening = (hhmm: string) => (toMin(hhmm) - 18 * 60 + 1440) % 1440;
const hhmm = (mins: number) => {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const valid = (t?: string): t is string => !!t && /^\d{2}:\d{2}$/.test(t);

/** The check-in answers of the days before this one, newest first. */
function before(s: FamilyState, m: Member, dateIso: string, days = 7): Habit[] {
  const out: Habit[] = [];
  for (let i = 1; i <= days; i++) {
    const h = s.habits?.[addDays(dateIso, -i)]?.[m.id];
    if (h) out.push(h);
  }
  return out;
}

/** Score last night's sleep out of 100: length, bedtime, a steady routine, and how rested. */
export function sleepScore(h: Habit, m: Member, dateIso: string, history: Habit[] = []): Score | null {
  const hrs = sleptHours(h.bed, h.wake);
  if (hrs === null || !h.bed || !h.wake) return null;
  const t = targets(m, dateIso);
  const [lo, hi] = t.sleep;
  const off = hrs < lo ? lo - hrs : hrs > hi ? hrs - hi : 0;
  const parts: Part[] = [
    { key: "length", label: "Sleep length", got: Math.max(0, Math.round(40 - off * 13)), max: 40, note: "{n} h (aim {a} to {b} h)", vars: { n: hrs, a: lo, b: hi } },
  ];

  const limit = t.stage === "child" ? "21:30" : t.stage === "teen" ? "22:30" : "23:00";
  const late = fromEvening(h.bed) - fromEvening(limit);
  parts.push({ key: "bedtime", label: "Bedtime", got: late <= 0 ? 20 : late <= 60 ? 14 : late <= 120 ? 7 : 0, max: 20, note: late <= 0 ? "In bed by {time}, well done" : "In bed at {bed}; aim for {time}", vars: { bed: h.bed, time: limit } });

  const prev = history.filter((x) => valid(x.bed) && valid(x.wake));
  if (prev.length >= 2) {
    const bedDiff = Math.abs(fromEvening(h.bed) - mean(prev.map((x) => fromEvening(x.bed!))));
    const wakeDiff = Math.abs(fromEvening(h.wake) - mean(prev.map((x) => fromEvening(x.wake!))));
    const d = (bedDiff + wakeDiff) / 2;
    parts.push({ key: "routine", label: "Steady routine", got: d <= 30 ? 20 : d <= 60 ? 13 : d <= 90 ? 7 : 2, max: 20, note: d <= 30 ? "Same times as your other nights" : "{n} min off your usual times", vars: { n: Math.round(d) } });
  } else parts.push({ key: "routine", label: "Steady routine", got: 15, max: 20, note: "Log a few more nights to score your routine" });

  const q = h.quality && h.quality >= 1 && h.quality <= 5 ? h.quality : null;
  const wakes = Math.min(3, Math.max(0, h.wakes ?? 0));
  parts.push({
    key: "rest",
    label: "Rested",
    got: Math.max(0, (q ? q * 4 : 12) - wakes * 3),
    max: 20,
    note: q === null ? "Tell Fitly how rested you feel" : wakes ? "Woke {n} times in the night" : "Slept through the night",
    vars: { n: wakes === 3 ? "3+" : wakes },
  });
  return graded(parts);
}

export type Night = { date: string; hours: number | null; score: number | null; bed?: string; wake?: string };
export type SleepWeek = { nights: Night[]; logged: number; avgHours: number | null; avgScore: number | null; avgBed: string | null; avgWake: string | null; patterns: string[] };

/** The last 7 nights with their scores, averages and the patterns they show. */
export function sleepWeek(s: FamilyState, m: Member, todayIso: string): SleepWeek {
  const nights: Night[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = addDays(todayIso, -i);
    const h = s.habits?.[date]?.[m.id];
    const sc = h ? sleepScore(h, m, date, before(s, m, date)) : null;
    nights.push({ date, hours: sleptHours(h?.bed, h?.wake), score: sc?.score ?? null, bed: h?.bed, wake: h?.wake });
  }
  const got = nights.filter((n) => n.hours !== null && n.bed && n.wake);
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const out: SleepWeek = { nights, logged: got.length, avgHours: null, avgScore: null, avgBed: null, avgWake: null, patterns: [] };
  if (!got.length) return out;
  out.avgHours = r1(mean(got.map((n) => n.hours!)));
  out.avgScore = Math.round(mean(got.map((n) => n.score ?? 0)));
  const beds = got.map((n) => fromEvening(n.bed!));
  const wakes = got.map((n) => fromEvening(n.wake!));
  out.avgBed = hhmm(mean(beds) + 18 * 60);
  out.avgWake = hhmm(mean(wakes) + 18 * 60);
  if (got.length < 2) return out;
  const [lo, hi] = targets(m, todayIso).sleep;
  const p = out.patterns;
  if (mean(beds) >= 6.5 * 60) p.push("Night owl");
  const wakeMin = toMin(out.avgWake);
  if (wakeMin >= 3 * 60 && wakeMin <= 6 * 60) p.push("Early riser");
  if (out.avgHours < lo) p.push("Short on sleep");
  else if (out.avgHours > hi + 1) p.push("Sleeping long");
  const spread = Math.max(...beds) - Math.min(...beds);
  if (spread > 90) p.push("Bedtime changes a lot");
  else if (got.length >= 3 && spread <= 45) p.push("Steady routine");
  const weekend = got.filter((n) => [0, 6].includes(new Date(`${n.date}T12:00:00`).getDay()));
  const weekday = got.filter((n) => !weekend.includes(n));
  if (weekend.length && weekday.length && mean(weekend.map((n) => n.hours!)) - mean(weekday.map((n) => n.hours!)) >= 1.5) p.push("Catching up at weekends");
  return out;
}

// ---------- Meal timing ----------

export type MealTimes = NonNullable<Habit["meals"]>;
const eaten = (meals: MealTimes) => TIMED.filter((x) => valid(meals[x])).map((x) => ({ slot: x, at: toMin(meals[x]!) }));

/** Planned or usual time of each meal: the daily routine, else the app's defaults. */
export const plannedTime = (m: Member, slot: TimedSlot) => m.day?.meals?.[slot] || SLOTS.find((x) => x.id === slot)!.time;

/**
 * Score the day's meal timing out of 100: breakfast soon after waking, no long gaps,
 * dinner well before bed, and the same times as usual.
 */
export function mealScore(h: Habit, m: Member, dateIso: string, history: Habit[] = []): Score | null {
  const meals = h.meals ?? {};
  const main = (["breakfast", "lunch", "dinner"] as TimedSlot[]).filter((x) => meals[x]);
  if (main.length < 2) return null;
  const parts: Part[] = [];
  const wake = valid(h.wake) ? h.wake : valid(m.routine?.wake) ? m.routine!.wake : "06:30";

  if (meals.breakfast === "skip") parts.push({ key: "breakfast", label: "Breakfast", got: 0, max: 25, note: "Skipped breakfast" });
  else if (valid(meals.breakfast)) {
    const d = (toMin(meals.breakfast) - toMin(wake) + 1440) % 1440;
    parts.push({ key: "breakfast", label: "Breakfast", got: d <= 120 ? 25 : d <= 180 ? 15 : 8, max: 25, note: d <= 120 ? "Within 2 hours of waking" : "{n} h after waking", vars: { n: Math.round(d / 6) / 10 } });
  }

  const list = eaten(meals).sort((a, b) => a.at - b.at);
  if (list.length >= 2) {
    const gaps = list.slice(1).map((x, i) => x.at - list[i].at);
    const long = gaps.filter((g) => g > 6 * 60).length;
    const short = gaps.filter((g) => g < 90).length;
    const most = Math.max(...gaps);
    parts.push({ key: "gaps", label: "Gaps between meals", got: Math.max(0, 25 - long * 10 - short * 5), max: 25, note: long ? "A {n} h gap: add a tiffin or snack" : "Longest gap {n} h", vars: { n: Math.round(most / 6) / 10 } });
  }

  const bed = valid(m.routine?.bed) ? m.routine!.bed : bedTarget(m, targets(m, dateIso));
  if (meals.dinner === "skip") parts.push({ key: "dinner", label: "Dinner", got: 10, max: 25, note: "Skipped dinner" });
  else if (valid(meals.dinner)) {
    const d = fromEvening(bed) - fromEvening(meals.dinner);
    const late = toMin(meals.dinner) >= 22 * 60 || toMin(meals.dinner) < 4 * 60;
    const got = d >= 180 ? 25 : d >= 120 ? 18 : d >= 60 ? 8 : 0;
    parts.push({ key: "dinner", label: "Dinner", got: late ? Math.min(got, 10) : got, max: 25, note: d >= 120 ? "{n} h before bed" : "Only {n} h before bed", vars: { n: Math.max(0, Math.round(d / 6) / 10) } });
  }

  // Same times as before: the average of earlier days, else the planned routine.
  const diffs: number[] = [];
  for (const x of list) {
    const prev = history.map((y) => y.meals?.[x.slot]).filter(valid).map(toMin);
    const ref = prev.length >= 2 ? mean(prev) : m.day?.meals?.[x.slot] && valid(m.day.meals[x.slot]) ? toMin(m.day.meals[x.slot]!) : null;
    if (ref !== null) diffs.push(Math.abs(x.at - ref));
  }
  if (diffs.length) {
    const d = mean(diffs);
    parts.push({ key: "routine", label: "Regular times", got: d <= 30 ? 25 : d <= 60 ? 16 : d <= 90 ? 8 : 3, max: 25, note: d <= 30 ? "Close to your usual times" : "{n} min off your usual times", vars: { n: Math.round(d) } });
  }
  return parts.length ? graded(parts) : null;
}

export type MealWeek = {
  days: number;
  slots: { slot: TimedSlot; avg: string | null; eaten: number; skipped: number }[];
  avgScore: number | null;
  skippedBreakfast: number;
  lateDinners: number;
  patterns: string[];
};

/** Meal times over the last 7 days: usual time per meal, skips, late dinners. */
export function mealWeek(s: FamilyState, m: Member, todayIso: string): MealWeek {
  const days: { date: string; h: Habit }[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(todayIso, -i);
    const h = s.habits?.[date]?.[m.id];
    if (h?.meals && Object.keys(h.meals).length) days.push({ date, h });
  }
  const slots = TIMED.map((slot) => {
    const at = days.map((d) => d.h.meals![slot]).filter(valid).map(toMin);
    return { slot, avg: at.length ? hhmm(mean(at)) : null, eaten: at.length, skipped: days.filter((d) => d.h.meals![slot] === "skip").length };
  });
  const scores = days.map((d) => mealScore(d.h, m, d.date, before(s, m, d.date))?.score).filter((x): x is number => typeof x === "number");
  const bed = valid(m.routine?.bed) ? m.routine!.bed : bedTarget(m, targets(m, todayIso));
  const lateDinners = days.filter((d) => valid(d.h.meals!.dinner) && fromEvening(bed) - fromEvening(d.h.meals!.dinner!) < 120).length;
  const skippedBreakfast = slots[0].skipped;
  const patterns: string[] = [];
  if (days.length >= 2) {
    if (skippedBreakfast >= 2) patterns.push("Skips breakfast");
    if (lateDinners >= 2) patterns.push("Late dinners");
    const dinner = slots.find((x) => x.slot === "dinner")!;
    if (dinner.avg && toMin(dinner.avg) <= 20 * 60 && toMin(dinner.avg) >= 17 * 60) patterns.push("Early dinner");
    if (slots.filter((x) => x.eaten >= Math.ceil(days.length / 2)).length >= 4) patterns.push("Eats small meals often");
    const spread = TIMED.map((slot) => days.map((d) => d.h.meals![slot]).filter(valid).map(toMin)).filter((xs) => xs.length >= 3).map((xs) => Math.max(...xs) - Math.min(...xs));
    if (spread.length && Math.max(...spread) > 120) patterns.push("Meal times change a lot");
    else if (spread.length >= 2 && Math.max(...spread) <= 45) patterns.push("Regular meal times");
  }
  return { days: days.length, slots, avgScore: scores.length ? Math.round(mean(scores)) : null, skippedBreakfast, lateDinners, patterns };
}

export type RhythmTip = { key: string; icon: IconName; title: string; text: string; vars?: Record<string, string | number> };

/** Tips from the sleep and meal patterns of the week. */
export function rhythmTips(s: FamilyState, m: Member, todayIso: string): RhythmTip[] {
  const out: RhythmTip[] = [];
  const sw = sleepWeek(s, m, todayIso);
  const mw = mealWeek(s, m, todayIso);
  // Babies under 2: a baby sleep tip only; the meal-time and caffeine tips are for older people.
  if (isBaby(m, todayIso)) {
    if (sw.avgScore !== null && sw.logged >= 3 && sw.avgScore < 60)
      out.push({ key: "sleep-score", icon: "moon", title: "Sleep score {n} this week", text: "A calm routine helps babies sleep: the same bath, feed and bedtime order each night, and a dark, quiet room. Ask your doctor if sleep worries you.", vars: { n: sw.avgScore } });
    return out;
  }
  if (sw.avgScore !== null && sw.logged >= 3 && sw.avgScore < 60)
    out.push({ key: "sleep-score", icon: "moon", title: "Sleep score {n} this week", text: "Pick one fix tonight: the same bedtime, screens off 30 minutes before, and no tea or coffee after 4 pm.", vars: { n: sw.avgScore } });
  if (sw.patterns.includes("Catching up at weekends"))
    out.push({ key: "sleep-catchup", icon: "moon", title: "Weekend catch-up sleep", text: "Sleeping much longer at weekends means you're short in the week. Go to bed 20 minutes earlier on weekdays." });
  if (mw.skippedBreakfast >= 2)
    out.push({ key: "meal-breakfast", icon: "sun", title: "Breakfast skipped {n} times", text: "Even a quick breakfast helps: a glass of sattu, a banana with peanuts, poha or two idlis within 2 hours of waking.", vars: { n: mw.skippedBreakfast } });
  if (mw.lateDinners >= 2)
    out.push({ key: "meal-late", icon: "moon", title: "Late dinners: {n} this week", text: "Eating close to bedtime upsets sleep and sugar. Try dinner 2 to 3 hours before bed, and a lighter plate at night.", vars: { n: mw.lateDinners } });
  if (mw.patterns.includes("Meal times change a lot"))
    out.push({ key: "meal-spread", icon: "bowl", title: "Meal times change a lot", text: "Eating at about the same times each day keeps hunger, energy and blood sugar steady. Set meal reminders to help." });
  return out;
}
