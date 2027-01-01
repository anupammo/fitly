// Family challenges: a 7-day goal the whole family works on together, scored from the daily
// checklist that is already logged (no extra tapping). Stored in FamilyState.challenges.
import { addDays, daysBetween } from "./calculators";
import { dailyTasks, isDone, type FamilyState, type IconName, type Member } from "./family";

export type ChallengeKind = "water" | "steps" | "fruitveg" | "nosugar" | "sleep" | "perfect";

export type ChallengeTemplate = { kind: ChallengeKind; title: string; detail: string; icon: IconName; days: number };

export const CHALLENGES: ChallengeTemplate[] = [
  { kind: "water", title: "7-day water challenge", detail: "Everyone hits their water goal every day", icon: "water", days: 7 },
  { kind: "steps", title: "7-day walking challenge", detail: "Everyone hits their steps every day", icon: "steps", days: 7 },
  { kind: "fruitveg", title: "Fruit and veg week", detail: "Fruit or vegetables in every meal", icon: "apple", days: 7 },
  { kind: "nosugar", title: "No added sugar week", detail: "No sweets, cold drinks or sugar in tea", icon: "nosugar", days: 7 },
  { kind: "sleep", title: "Early to bed week", detail: "Everyone gets their full sleep", icon: "moon", days: 7 },
  { kind: "perfect", title: "Perfect week", detail: "Finish every task on the checklist", icon: "trophy", days: 7 },
];

/** Share of member-days to finish for the challenge to count as won. */
export const WIN_SHARE = 0.8;
export const CHALLENGE_XP = 100;

export type Challenge = {
  id: string;
  kind: ChallengeKind;
  start: string; // first day (local ISO date)
  days: number;
  /** ISO time of the last change (merge). */
  at: string;
  /** Ended early by the family. */
  stopped?: boolean;
};

export const template = (kind: string) => CHALLENGES.find((c) => c.kind === kind);

export const endDate = (c: Challenge) => addDays(c.start, c.days - 1);

/** Did this member do the challenge's task on this day? null when it doesn't apply to them that day. */
function didIt(s: FamilyState, m: Member, kind: ChallengeKind, date: string): boolean | null {
  const tasks = dailyTasks(m, date);
  const values = s.logs[date]?.[m.id] ?? {};
  if (kind === "perfect") return tasks.length ? tasks.every((t) => isDone(t, values[t.id])) : null;
  const task = tasks.find((t) => t.id === kind);
  if (!task) return null;
  return isDone(task, values[task.id]);
}

export type ChallengeProgress = {
  tpl: ChallengeTemplate;
  done: number;
  goal: number; // member-days that apply so far... over the whole challenge
  pct: number; // done / goal over the whole challenge
  day: number; // 1-based day today (0 before start)
  daysLeft: number;
  over: boolean;
  won: boolean;
  members: { m: Member; done: number; possible: number; days: (boolean | null)[] }[];
};

export function challengeProgress(s: FamilyState, c: Challenge, todayIso: string): ChallengeProgress | null {
  const tpl = template(c.kind);
  if (!tpl) return null;
  const dates = Array.from({ length: c.days }, (_, i) => addDays(c.start, i));
  const members = s.members.map((m) => {
    const days = dates.map((d) => (d > todayIso ? null : didIt(s, m, c.kind, d)));
    // Days still ahead count as possible, so the goal is fixed for the whole week.
    const possible = dates.filter((d, i) => (d > todayIso ? (c.kind === "perfect" ? dailyTasks(m, d).length > 0 : dailyTasks(m, d).some((t) => t.id === c.kind)) : days[i] !== null)).length;
    return { m, done: days.filter((x) => x === true).length, possible, days };
  });
  const done = members.reduce((a, x) => a + x.done, 0);
  const goal = members.reduce((a, x) => a + x.possible, 0);
  const pct = goal ? done / goal : 0;
  const over = c.stopped === true || todayIso > endDate(c);
  const day = todayIso < c.start ? 0 : Math.min(c.days, daysBetween(c.start, todayIso) + 1);
  return { tpl, done, goal, pct, day, daysLeft: Math.max(0, c.days - day), over, won: goal > 0 && pct >= WIN_SHARE && !c.stopped, members };
}

export const activeChallenge = (s: FamilyState, todayIso: string) =>
  (s.challenges ?? []).find((c) => !c.stopped && todayIso <= endDate(c) && todayIso >= c.start) ?? null;

/** Challenges the family has won (for XP and the badge). Counted once the week is over or the goal is met. */
export function wonChallenges(s: FamilyState, todayIso: string): Challenge[] {
  return (s.challenges ?? []).filter((c) => {
    const p = challengeProgress(s, c, todayIso);
    return p !== null && p.won && (p.over || p.done >= p.goal);
  });
}

export function startChallenge(s: FamilyState, kind: ChallengeKind, todayIso: string, now = new Date().toISOString()): FamilyState {
  const tpl = template(kind);
  if (!tpl || activeChallenge(s, todayIso)) return s;
  const c: Challenge = { id: Math.random().toString(36).slice(2, 10), kind, start: todayIso, days: tpl.days, at: now };
  return { ...s, challenges: [...(s.challenges ?? []), c].slice(-30) };
}

export const stopChallenge = (s: FamilyState, id: string, now = new Date().toISOString()): FamilyState => ({
  ...s,
  challenges: (s.challenges ?? []).map((c) => (c.id === id ? { ...c, stopped: true, at: now } : c)),
});

export function mergeChallenges(a: Challenge[] = [], b: Challenge[] = []): Challenge[] | undefined {
  const by = new Map<string, Challenge>();
  for (const c of [...a, ...b]) {
    const prev = by.get(c.id);
    if (!prev || c.at > prev.at) by.set(c.id, c);
  }
  const out = [...by.values()].sort((x, y) => x.start.localeCompare(y.start)).slice(-30);
  return out.length ? out : undefined;
}
