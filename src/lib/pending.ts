// Logs still to fill in: last night's sleep (bed and wake time), lunch and dinner (time eaten, or
// skipped) and the day's steps. Each stays on the list until it is answered or marked "can't fill
// in", for today and the last few days, so a missed day can be completed the next morning.
// Shown on Today (this and the last 2 days) and on the dashboard (7 days); the morning and
// evening notifications count them.
import { addDays } from "./calculators";
import { dailyTasks, isDone, localIso, type FamilyState, type Habit, type Member } from "./family";
import { addSteps, daySteps } from "./daylog";
import { eatsMeal, mealAnswer, mealsToConfirm, usualTime, type ConfirmSlot } from "./mealCheck";

export type PendingKind = "sleep" | "lunch" | "dinner" | "steps";
export type PendingItem = { kind: PendingKind; date: string };

/** Today plus this many earlier days on the Today screen; the dashboard looks back a week. */
export const TODAY_DAYS = 3;
export const DASH_DAYS = 7;

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const validTime = (x: unknown): x is string => typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const hhmm = (m: number) => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, "0")}:${String(((m % 60) + 60) % 60).padStart(2, "0")}`;

export const wakeTime = (m: Member) => (validTime(m.routine?.wake) ? m.routine!.wake! : "06:30");
export const bedTime = (m: Member) => (validTime(m.routine?.bed) ? m.routine!.bed! : "22:30");

/** When today's steps start being asked about: 2 hours before bed, but not before 7 pm. */
export function stepsAskAt(m: Member) {
  const bed = toMin(bedTime(m));
  const at = bed < 12 * 60 ? 21 * 60 : Math.max(19 * 60, bed - 120);
  return hhmm(at);
}

const skipped = (h: Habit | undefined, kind: PendingKind) => Boolean(h?.skip?.includes(kind));

export function stepsLogged(s: FamilyState, m: Member, date: string) {
  return daySteps(s.diary, date, m).total > 0 || Boolean(s.logs[date]?.[m.id]?.steps);
}

/**
 * What is still to log for this person, newest day first. Today's sleep is left out when
 * `todaySleep` is false (the morning card on Today asks it).
 */
export function pendingLogs(s: FamilyState, m: Member, now: Date, days = TODAY_DAYS, todaySleep = true): PendingItem[] {
  const today = localIso(now);
  const mins = now.getHours() * 60 + now.getMinutes();
  const out: PendingItem[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(today, -i);
    // Nothing from before the profile existed.
    if (m.createdAt && date < m.createdAt.slice(0, 10)) break;
    const h = s.habits?.[date]?.[m.id];
    const isToday = i === 0;
    if (!h?.bed && !skipped(h, "sleep") && (!isToday || (todaySleep && mins >= toMin(wakeTime(m)) + 60))) out.push({ kind: "sleep", date });
    if (isToday) for (const d of mealsToConfirm(s, m, now)) out.push({ kind: d.slot, date });
    else for (const slot of ["lunch", "dinner"] as ConfirmSlot[]) if (eatsMeal(m, slot) && !mealAnswer(s, m.id, date, slot)) out.push({ kind: slot, date });
    if (!stepsLogged(s, m, date) && !skipped(h, "steps") && (!isToday || mins >= toMin(stepsAskAt(m)))) out.push({ kind: "steps", date });
  }
  return out;
}

const habitPatch = (s: FamilyState, date: string, memberId: string, patch: (h: Habit) => Habit, nowIso: string): FamilyState => {
  const h = s.habits?.[date]?.[memberId] ?? {};
  return { ...s, habits: { ...s.habits, [date]: { ...s.habits?.[date], [memberId]: { ...patch(h), at: nowIso } } } };
};

/** Save a night's sleep: bed time the evening before `date`, wake time on `date`. */
export function saveSleep(s: FamilyState, date: string, memberId: string, bed: string, wake: string, nowIso = new Date().toISOString()): FamilyState {
  if (!validTime(bed) || !validTime(wake)) return s;
  return habitPatch(s, date, memberId, (h) => ({ ...h, bed, wake, skip: h.skip?.filter((k) => k !== "sleep") }), nowIso);
}

/** Save a day's step total, typed in later; ticks the steps task when it meets the goal. */
export function saveSteps(s: FamilyState, date: string, m: Member, steps: number, nowIso = new Date().toISOString()): FamilyState {
  const n = Math.round(steps);
  if (!Number.isFinite(n) || n <= 0 || n > 100000) return s;
  const have = daySteps(s.diary, date, m).byHand;
  const diary = addSteps(s.diary, date, m.id, n - have, "manual", nowIso);
  const task = dailyTasks(m, date).find((x) => x.id === "steps");
  const after = daySteps(diary, date, m);
  const tick = task && !isDone(task, s.logs[date]?.[m.id]?.steps) && after.total >= after.goal;
  return {
    ...s,
    diary,
    logs: tick ? { ...s.logs, [date]: { ...s.logs[date], [m.id]: { ...s.logs[date]?.[m.id], steps: 1 } } } : s.logs,
  };
}

/** "I can't fill this in": stops asking about it for that day. Meals use "skip" as their answer. */
export function skipLog(s: FamilyState, date: string, memberId: string, kind: "sleep" | "steps", nowIso = new Date().toISOString()): FamilyState {
  const h = s.habits?.[date]?.[memberId];
  if (h?.skip?.includes(kind)) return s;
  return habitPatch(s, date, memberId, (x) => ({ ...x, skip: [...(x.skip ?? []), kind] }), nowIso);
}

/** Default times offered for a meal on an earlier day: the usual time. */
export const usualMealTime = (m: Member, slot: ConfirmSlot) => usualTime(m, slot);

/** Morning reminder time: 75 minutes after waking. */
export const morningAskAt = (m: Member | undefined) => hhmm(toMin(m ? wakeTime(m) : "06:30") + 75);
