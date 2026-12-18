// The insights dashboard's numbers: day-by-day series, range summaries, trends and plain-language
// insights for one member, and a family table. Pure functions over FamilyState, unit-tested.
// Design: docs/handoff/15-dashboard-design.md. Text is English and translated at display time.
import { addDays } from "./calculators";
import { dayProgress, isActiveDay, isDone, streakInfo, targets, type FamilyState, type Member } from "./family";
import { dayMoves, liveEntries, MOVES, type MoveKind } from "./diary";
import { dayNutrition, dayRests, daySteps, type NutriRow } from "./daylog";
import { dosesToday } from "./dayplan";
import { sleptHours } from "./habits";

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
/** Food, steps, activities, rest and doses are kept for this many days (diary.ts KEEP_DAYS). */
export const DIARY_DAYS = 45;

export type DayPoint = {
  date: string;
  /** Checklist */
  done: number;
  total: number;
  pct: number | null;
  active: boolean;
  /** Water glasses; null when the person has no water task. */
  water: number | null;
  waterGoal: number;
  waterHit: boolean;
  /** Null when nothing was logged that day. */
  steps: number | null;
  stepGoal: number;
  km: number | null;
  sleep: number | null;
  kcal: number | null;
  kcalGoal: number;
  burned: number;
  moveMin: number;
  restMin: number;
  dosesDue: number;
  dosesTaken: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** The dates of a range ending today, oldest first. */
export const rangeDates = (todayIso: string, days: number) => Array.from({ length: days }, (_, i) => addDays(todayIso, i - days + 1));

export function dayPoint(s: FamilyState, m: Member, date: string): DayPoint {
  const p = dayProgress(m, s.logs[date], date);
  const day = s.diary?.[date]?.[m.id];
  const wTask = p.tasks.find((t) => t.id === "water");
  const water = wTask ? Number(p.values.water ?? 0) || 0 : null;
  const st = daySteps(s.diary, date, m);
  const hasSteps = liveEntries(day?.steps).length > 0 || liveEntries(day?.moves).some((e) => e.sport === "walking" || e.sport === "running");
  const n = dayNutrition(s.diary, date, m);
  const h = s.habits?.[date]?.[m.id];
  const doses = liveEntries(day?.doses).length ? dosesToday(m, s.diary, date) : [];
  const t = targets(m, date);
  return {
    date,
    done: p.done,
    total: p.total,
    pct: p.total ? p.done / p.total : null,
    active: isActiveDay(m, s.logs[date], date),
    water,
    waterGoal: t.water,
    waterHit: !!wTask && isDone(wTask, p.values.water),
    steps: hasSteps ? st.total : null,
    stepGoal: st.goal,
    km: hasSteps ? st.km : null,
    sleep: sleptHours(h?.bed, h?.wake),
    kcal: n.empty ? null : n.eaten,
    kcalGoal: n.kcalGoal,
    burned: n.burned,
    moveMin: dayMoves(day?.moves, m.weightKg).minutes,
    restMin: (({ nap, rest }) => nap + rest)(dayRests(s.diary, date, m.id)),
    dosesDue: doses.length,
    dosesTaken: doses.filter((d) => d.status === "taken").length,
  };
}

export function daySeries(s: FamilyState, m: Member, todayIso: string, days: number): DayPoint[] {
  return rangeDates(todayIso, days).map((d) => dayPoint(s, m, d));
}

export type Summary = {
  days: number;
  /** Days with at least one task ticked. */
  logged: number;
  tasksPct: number | null;
  activeDays: number;
  waterDays: number;
  waterAvg: number | null;
  steps: number | null;
  stepDays: number;
  stepGoalDays: number;
  km: number | null;
  sleep: number | null;
  sleepDays: number;
  kcal: number | null;
  kcalDays: number;
  kcalGoal: number | null;
  moveMin: number;
  restMin: number;
  dosesDue: number;
  dosesTaken: number;
  adherence: number | null;
};

export function summarize(points: DayPoint[]): Summary {
  const some = <K extends keyof DayPoint>(k: K) => points.map((p) => p[k]).filter((v): v is NonNullable<DayPoint[K]> => v !== null) as number[];
  const withTasks = points.filter((p) => p.done > 0);
  const steps = some("steps");
  const kcal = some("kcal");
  const sleep = some("sleep");
  const water = points.filter((p) => p.water !== null && p.done > 0).map((p) => p.water!);
  const dosesDue = points.reduce((a, p) => a + p.dosesDue, 0);
  const dosesTaken = points.reduce((a, p) => a + p.dosesTaken, 0);
  const tasksPct = mean(withTasks.filter((p) => p.pct !== null).map((p) => p.pct!));
  const kcalGoal = mean(points.filter((p) => p.kcal !== null).map((p) => p.kcalGoal));
  const kmList = some("km");
  return {
    days: points.length,
    logged: withTasks.length,
    tasksPct,
    activeDays: points.filter((p) => p.active).length,
    waterDays: points.filter((p) => p.waterHit).length,
    waterAvg: water.length ? r1(mean(water)!) : null,
    steps: steps.length ? Math.round(mean(steps)!) : null,
    stepDays: steps.length,
    stepGoalDays: points.filter((p) => p.steps !== null && p.steps >= p.stepGoal).length,
    km: kmList.length ? r1(mean(kmList)!) : null,
    sleep: sleep.length ? r1(mean(sleep)!) : null,
    sleepDays: sleep.length,
    kcal: kcal.length ? Math.round(mean(kcal)!) : null,
    kcalDays: kcal.length,
    kcalGoal: kcalGoal === null ? null : Math.round(kcalGoal),
    moveMin: points.reduce((a, p) => a + p.moveMin, 0),
    restMin: points.reduce((a, p) => a + p.restMin, 0),
    dosesDue,
    dosesTaken,
    adherence: dosesDue ? dosesTaken / dosesDue : null,
  };
}

/** This range minus the previous range of the same length; null when either side has no data. */
export function delta(now: number | null, prev: number | null): number | null {
  return now === null || prev === null ? null : now - prev;
}

export function streakNow(s: FamilyState, m: Member, todayIso: string) {
  return streakInfo((d) => isActiveDay(m, s.logs[d], d), todayIso).days;
}

// ---------- Nutrition ----------

export type NutrientAvg = Omit<NutriRow, "have"> & { have: number; pct: number };

/** Average daily intake of each nutrient, over days with food logged, against the daily need. */
export function nutrientAverages(s: FamilyState, m: Member, todayIso: string, days: number) {
  const dates = rangeDates(todayIso, Math.min(days, DIARY_DAYS));
  const sums = new Map<string, NutrientAvg>();
  let n = 0;
  for (const d of dates) {
    const x = dayNutrition(s.diary, d, m);
    if (x.empty) continue;
    n++;
    for (const row of [...x.macros, ...x.micros]) {
      const cur = sums.get(row.key);
      if (cur) cur.have += row.have;
      else sums.set(row.key, { ...row, pct: 0 });
    }
  }
  const rows = [...sums.values()].map((r) => {
    const have = n ? r1(r.have / n) : 0;
    return { ...r, have, pct: r.need ? have / r.need : 0 };
  });
  return { days: n, rows };
}

// ---------- Activity ----------

export function activityMix(s: FamilyState, m: Member, todayIso: string, days: number) {
  const by = new Map<MoveKind, number>();
  for (const d of rangeDates(todayIso, Math.min(days, DIARY_DAYS)))
    for (const e of liveEntries(s.diary?.[d]?.[m.id]?.moves)) by.set(e.sport, (by.get(e.sport) ?? 0) + e.minutes);
  return [...by.entries()].map(([sport, minutes]) => ({ sport, label: MOVES[sport], minutes })).sort((a, b) => b.minutes - a.minutes);
}

// ---------- Weight ----------

export function weightSeries(s: FamilyState, m: Member, todayIso: string, days: number) {
  const from = addDays(todayIso, -days + 1);
  const all = [...(s.weights[m.id] ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  const inRange = all.filter((w) => w.date >= from && w.date <= todayIso);
  const before = [...all].reverse().find((w) => w.date < from);
  const start = before ?? inRange[0];
  const end = inRange[inRange.length - 1];
  return { points: inRange, change: start && end && start !== end ? r1(end.kg - start.kg) : null, latest: end?.kg ?? null };
}

// ---------- Insights ----------

export type Tone = "good" | "info" | "warn";
export type Insight = { key: string; tone: Tone; text: string; vars?: Record<string, string | number> };

/** Short, rule-based observations: good news first, then the biggest gaps. At most `max`. */
export function findInsights(
  m: Member,
  now: Summary,
  prev: Summary,
  nutrients: NutrientAvg[],
  sleepRange: [number, number],
  max = 4,
): Insight[] {
  const out: Insight[] = [];
  const pctPts = (x: number) => Math.round(x * 100);

  if (now.tasksPct !== null && prev.tasksPct !== null) {
    const d = pctPts(now.tasksPct - prev.tasksPct);
    if (d >= 10) out.push({ key: "tasks-up", tone: "good", text: "Tasks done are up {n} points on the period before.", vars: { n: d } });
    else if (d <= -10) out.push({ key: "tasks-down", tone: "warn", text: "Tasks done are down {n} points on the period before.", vars: { n: -d } });
  }
  if (now.sleep !== null) {
    const [lo, hi] = sleepRange;
    const ds = delta(now.sleep, prev.sleep);
    if (now.sleep < lo) out.push({ key: "sleep-short", tone: "warn", text: "Sleep averages {h} h, under the {lo}–{hi} h {name} needs.", vars: { h: now.sleep, lo, hi, name: m.name } });
    else if (ds !== null && ds >= 0.5) out.push({ key: "sleep-up", tone: "good", text: "Sleep is up {min} minutes a night.", vars: { min: Math.round(ds * 60) } });
    else if (now.sleep <= hi + 1) out.push({ key: "sleep-ok", tone: "good", text: "Sleep is on target at {h} h a night.", vars: { h: now.sleep } });
  }
  if (now.steps !== null && now.stepDays >= 3) {
    const ds = delta(now.steps, prev.steps);
    if (ds !== null && ds >= 1000) out.push({ key: "steps-up", tone: "good", text: "Walking more: {n} more steps a day.", vars: { n: Math.round(ds) } });
    else if (now.stepGoalDays / now.stepDays < 0.3) out.push({ key: "steps-low", tone: "warn", text: "Step goal reached on only {a} of {b} days. A 15-minute walk after dinner adds about 1,500.", vars: { a: now.stepGoalDays, b: now.stepDays } });
  }
  if (now.logged >= 3 && now.waterDays / now.logged < 0.5)
    out.push({ key: "water-low", tone: "warn", text: "Water goal met on {a} of {b} days. Keep a bottle in sight.", vars: { a: now.waterDays, b: now.logged } });
  if (now.adherence !== null && now.adherence < 0.8)
    out.push({ key: "meds", tone: "warn", text: "{p}% of medicine doses marked taken.", vars: { p: pctPts(now.adherence) } });
  const short = nutrients.filter((n) => !n.limit && n.need > 0).sort((a, b) => a.pct - b.pct)[0];
  if (short && short.pct < 0.7) out.push({ key: "nutrient-low", tone: "info", text: "{label} is lowest at {p}% of the daily need.", vars: { label: short.label, p: pctPts(short.pct) } });
  const sugar = nutrients.find((n) => n.key === "sugar");
  if (sugar && sugar.pct > 1) out.push({ key: "sugar", tone: "warn", text: "Added sugar averages {g} g a day, over the 25 g limit.", vars: { g: Math.round(sugar.have) } });
  if (now.kcal !== null && now.kcalGoal && now.kcalDays >= 3) {
    const r = now.kcal / now.kcalGoal;
    if (r > 1.15) out.push({ key: "kcal-high", tone: "info", text: "Eating about {n} kcal a day over the need.", vars: { n: now.kcal - now.kcalGoal } });
    else if (r < 0.7) out.push({ key: "kcal-low", tone: "info", text: "Logged food is {n} kcal a day under the need. Log every meal for a true picture.", vars: { n: now.kcalGoal - now.kcal } });
  }
  if (!out.length && now.logged === 0) out.push({ key: "empty", tone: "info", text: "Nothing logged in this period yet. Tick tasks on Today to fill this page." });

  const rank: Record<Tone, number> = { good: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]).slice(0, max);
}

// ---------- Family ----------

export function familyTable(s: FamilyState, todayIso: string, days: number) {
  return s.members.map((m) => {
    const sum = summarize(daySeries(s, m, todayIso, days));
    return { m, sum, streak: streakNow(s, m, todayIso), stepGoal: targets(m, todayIso).steps };
  });
}
