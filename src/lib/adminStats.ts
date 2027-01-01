// The owner dashboard's numbers: growth, engagement, retention, feature use, audience and combined
// health outcomes across every family. Pure and unit-tested; the API route feeds it database rows.
// Privacy: only totals leave this module, never a name, food or medicine, and any breakdown group
// smaller than `minGroup` comes back as null so no family can be picked out.
// Design: docs/handoff/16-admin-dashboard-design.md
import { addDays } from "./calculators";
import { ageOf, familyStats, type FamilyState } from "./family";
import { daySeries, summarize } from "./analytics";
import { warnReview, type WarnRow } from "./warnStats";

export type FamilyRow = { userId: string; data: FamilyState; createdAt: string; updatedAt: string };
export type FeedbackRow = { kind: string; message: string; page: string | null; lang: string | null; createdAt: string };
export type StatsInput = {
  today: string;
  minGroup: number;
  families: FamilyRow[];
  userCreated: string[];
  langs: (string | null)[];
  shared: number;
  invites: number;
  pushSubs: number;
  /** When each phone turned reminders on (ISO), for the weekly review. Optional for older callers. */
  pushCreated?: string[];
  /** Anonymous daily warning totals (warn_stats), last 60 days. */
  warnRows?: WarnRow[];
  feedback: FeedbackRow[];
};

/** A Postgres timestamp as text ("2026-12-16 10:00:00.123456+00", "…+05:30" or ISO) to an ISO string;
 *  null when it cannot be read, so one odd row never breaks the dashboard. */
export function pgIso(t: unknown): string | null {
  if (t instanceof Date) return Number.isNaN(t.getTime()) ? null : t.toISOString();
  if (typeof t !== "string") return null;
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)(\.\d+)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?$/.exec(t.trim());
  if (!m) return null;
  const frac = m[3] ? m[3].slice(0, 4) : "";
  let tz = m[4] ?? "Z";
  if (tz !== "Z") tz = tz.length === 3 ? `${tz}:00` : tz.includes(":") ? tz : `${tz.slice(0, 3)}:${tz.slice(3)}`;
  const d = new Date(`${m[1]}T${m[2].length === 5 ? `${m[2]}:00` : m[2]}${frac}${tz}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export type Bucket = { label: string; n: number | null };
export type Point = { date: string; value: number };

const day = (iso: string) => iso.slice(0, 10);
const pct = (a: number, b: number) => (b ? a / b : null);
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Whether the family ticked anything on this date. */
const ticked = (s: FamilyState, date: string) => Object.values(s.logs[date] ?? {}).some((v) => v && Object.keys(v).length > 0);
/** Dates with any ticks, newest first. */
const activeDates = (s: FamilyState) => Object.keys(s.logs).filter((d) => ticked(s, d)).sort().reverse();

function series(dates: string[], from: string, to: string): Point[] {
  const by = new Map<string, number>();
  for (const d of dates) by.set(d, (by.get(d) ?? 0) + 1);
  const out: Point[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push({ date: d, value: by.get(d) ?? 0 });
  return out;
}

/** Counts per label, largest first; groups under `min` are hidden (null) but still listed. */
export function buckets(counts: Map<string, number>, min: number, order?: string[]): Bucket[] {
  const rows = [...counts.entries()].map(([label, n]) => ({ label, n: n >= min ? n : null, raw: n }));
  if (order) rows.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  else rows.sort((a, b) => b.raw - a.raw);
  return rows.map(({ label, n }) => ({ label, n }));
}

const inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

export const AGE_BANDS = ["Under 5", "5–12", "13–17", "18–29", "30–44", "45–59", "60+"];
export function ageBand(age: number) {
  return age < 5 ? AGE_BANDS[0] : age < 13 ? AGE_BANDS[1] : age < 18 ? AGE_BANDS[2] : age < 30 ? AGE_BANDS[3] : age < 45 ? AGE_BANDS[4] : age < 60 ? AGE_BANDS[5] : AGE_BANDS[6];
}

export const STREAK_BANDS = ["0", "1–2", "3–6", "7–29", "30+"];
const streakBand = (n: number) => (n <= 0 ? STREAK_BANDS[0] : n < 3 ? STREAK_BANDS[1] : n < 7 ? STREAK_BANDS[2] : n < 30 ? STREAK_BANDS[3] : STREAK_BANDS[4]);

export function computeStats(x: StatsInput) {
  const { today, minGroup: min, families } = x;
  const from30 = addDays(today, -29);
  const from7 = addDays(today, -6);
  const members = families.flatMap((f) => f.data.members);

  // ---------- Growth ----------
  const totals = {
    users: x.userCreated.length,
    families: families.length,
    members: members.length,
    avgMembers: families.length ? r1(members.length / families.length) : 0,
    sharedAccounts: x.shared,
    invites: x.invites,
    pushSubs: x.pushSubs,
  };
  const signups = series(x.userCreated.map(day), from30, today);
  const newFamilies = series(families.map((f) => day(f.createdAt)), from30, today);

  // ---------- Engagement ----------
  const actDates = families.map((f) => activeDates(f.data));
  const activeIn = (from: string) => actDates.filter((ds) => ds.some((d) => d >= from && d <= today)).length;
  const active = { today: activeIn(today), week: activeIn(from7), month: activeIn(from30) };
  const activeSeries = series(actDates.flatMap((ds) => ds.filter((d) => d >= from30 && d <= today)), from30, today);
  const stickiness = pct(active.week, active.month);

  // Retention: of families that started at least N days ago, how many ticked something on day N or later.
  const retention = [1, 7, 30].map((n) => {
    let eligible = 0;
    let kept = 0;
    families.forEach((f, i) => {
      const due = addDays(day(f.createdAt), n);
      if (due > today) return;
      eligible++;
      if ((actDates[i][0] ?? "") >= due) kept++;
    });
    return { day: n, eligible, kept, rate: pct(kept, eligible) };
  });

  const streaks = new Map<string, number>(STREAK_BANDS.map((b) => [b, 0]));
  for (const f of families) inc(streaks, streakBand(familyStats(f.data, today).streak));

  // ---------- Feature use (last 30 days unless it is a setting) ----------
  const diaryUse = (f: FamilyState, k: "food" | "steps" | "moves" | "doses" | "rests") =>
    Object.entries(f.diary ?? {}).some(([d, byM]) => d >= from30 && Object.values(byM).some((dd) => (dd[k] as { gone?: boolean }[] | undefined)?.some((e) => !e.gone)));
  const feat: [string, string, (f: FamilyState) => boolean][] = [
    ["checklist", "Ticked the daily checklist", (f) => activeDates(f).some((d) => d >= from30)],
    ["meals", "Logged meals", (f) => diaryUse(f, "food")],
    ["steps", "Logged steps", (f) => diaryUse(f, "steps")],
    ["moves", "Logged activities", (f) => diaryUse(f, "moves")],
    ["sleep", "Sleep check-ins", (f) => Object.entries(f.habits ?? {}).some(([d, byM]) => d >= from30 && Object.values(byM).some((h) => !!h.bed))],
    ["rest", "Naps and rest", (f) => diaryUse(f, "rests")],
    ["meds", "Medicines set up", (f) => f.members.some((m) => (m.meds ?? []).length > 0)],
    ["weight", "Weight tracked", (f) => Object.values(f.weights ?? {}).some((w) => w.length > 0)],
    ["reminders", "Reminders on", (f) => (f.reminders ?? []).some((r) => r.enabled)],
    ["kitchen", "Family kitchen set up", (f) => (f.kitchen?.items.length ?? 0) > 0],
    ["shopping", "Shopping list used", (f) => (f.shopping ?? []).length > 0],
    ["challenges", "Joined a challenge", (f) => (f.challenges ?? []).length > 0],
    ["multi", "More than one member", (f) => f.members.length > 1],
  ];
  const features = feat.map(([key, label, test]) => {
    const n = families.filter((f) => test(f.data)).length;
    return { key, label, n, rate: pct(n, families.length) };
  });

  // ---------- Audience (hidden under minGroup) ----------
  const age = new Map<string, number>(), sex = new Map<string, number>(), diet = new Map<string, number>(), goal = new Map<string, number>();
  const conditions = new Map<string, number>(), region = new Map<string, number>(), lang = new Map<string, number>(), size = new Map<string, number>();
  for (const m of members) {
    inc(age, ageBand(ageOf(m, today)));
    inc(sex, m.sex === "female" ? "Female" : "Male");
    if (m.diet) inc(diet, m.diet === "veg" ? "Vegetarian" : m.diet === "egg" ? "Eggetarian" : "Non-veg");
    if (m.goal) inc(goal, m.goal === "lose" ? "Lose weight" : m.goal === "gain" ? "Gain weight" : m.goal === "fitness" ? "Get fitter" : "Stay as I am");
    for (const c of m.conditions ?? []) inc(conditions, c);
  }
  for (const f of families) {
    const r = f.data.region;
    inc(region, r?.state || r?.country || "Not set");
    inc(size, f.data.members.length >= 4 ? "4+" : String(f.data.members.length));
  }
  for (const l of x.langs) inc(lang, l === "hi" ? "Hindi" : l === "bn" ? "Bengali" : "English");
  const audience = {
    age: buckets(age, min, AGE_BANDS),
    sex: buckets(sex, min),
    diet: buckets(diet, min),
    goal: buckets(goal, min),
    conditions: buckets(conditions, min),
    region: buckets(region, min),
    lang: buckets(lang, min),
    familySize: buckets(size, min, ["1", "2", "3", "4+"]),
    streaks: buckets(streaks, min, STREAK_BANDS),
  };

  // ---------- Combined health outcomes, last 7 days ----------
  let n = 0, tasks = 0, tasksN = 0, water = 0, waterN = 0, sleep = 0, sleepN = 0, steps = 0, stepsN = 0, activeDays = 0;
  for (const f of families)
    for (const m of f.data.members) {
      const sum = summarize(daySeries(f.data, m, today, 7));
      if (!sum.logged && sum.sleep === null && sum.steps === null) continue;
      n++;
      activeDays += sum.activeDays;
      if (sum.tasksPct !== null) (tasks += sum.tasksPct), tasksN++;
      if (sum.logged) (water += sum.waterDays / sum.logged), waterN++;
      if (sum.sleep !== null) (sleep += sum.sleep), sleepN++;
      if (sum.steps !== null) (steps += sum.steps), stepsN++;
    }
  const enough = (k: number) => k >= min;
  const outcomes = {
    members: n,
    shown: enough(n),
    tasksPct: enough(tasksN) ? tasks / tasksN : null,
    waterRate: enough(waterN) ? water / waterN : null,
    sleep: enough(sleepN) ? r1(sleep / sleepN) : null,
    steps: enough(stepsN) ? Math.round(steps / stepsN) : null,
    activeDays: enough(n) ? r1(activeDays / n) : null,
  };

  // ---------- Feedback ----------
  const recent = x.feedback.filter((f) => day(f.createdAt) >= from30);
  const kinds = new Map<string, number>();
  for (const f of recent) inc(kinds, f.kind);
  const feedback = { last30: Object.fromEntries(kinds), crashes7: recent.filter((f) => f.kind === "crash" && day(f.createdAt) >= from7).length, latest: x.feedback.slice(0, 30) };

  // ---------- Weekly review: the last 7 days against the 7 before ----------
  const from14 = addDays(today, -13);
  const prevEnd = addDays(today, -7);
  const inWeek = (d: string, prev: boolean) => (prev ? d >= from14 && d <= prevEnd : d >= from7 && d <= today);
  const both = (count: (prev: boolean) => number) => ({ now: count(false), before: count(true) });
  const joined = (prev: boolean) => families.map((f, i) => [f, i] as const).filter(([f]) => inWeek(day(f.createdAt), prev));
  const newFams = both((p) => joined(p).length);
  // Activation: a new family ticked something within its first 7 days.
  const activated = both((p) => joined(p).filter(([f, i]) => actDates[i].some((d) => d >= day(f.createdAt) && d <= addDays(day(f.createdAt), 6))).length);
  const activeWeek = both((p) => actDates.filter((ds) => ds.some((d) => inWeek(d, p))).length);
  const phones = both((p) => (x.pushCreated ?? []).filter((t) => inWeek(day(t), p)).length);
  const reports = both((p) => x.feedback.filter((f) => f.kind !== "crash" && inWeek(day(f.createdAt), p)).length);
  const crashes = both((p) => x.feedback.filter((f) => f.kind === "crash" && inWeek(day(f.createdAt), p)).length);
  const d7 = retention[1];
  const activationRate = pct(activated.now, newFams.now);
  const tips: string[] = [];
  if (newFams.now >= 5 && activationRate !== null && activationRate < 0.5)
    tips.push("Fewer than half of this week's new families ticked a task in their first week. Look at the first-day screens and the welcome tour.");
  if (d7.eligible >= 10 && (d7.rate ?? 0) < 0.25) tips.push("Under a quarter of families come back after a week. Check that reminders reach phones and that day-2 screens give a reason to return.");
  if (activeWeek.before >= 5 && activeWeek.now < activeWeek.before * 0.8) tips.push("Active families fell by more than 20% on last week. Check the System health tab and recent feedback for a cause.");
  if (crashes.now > 0) tips.push(`${crashes.now} screen crash report(s) this week. Read them under Feedback and fix before the next release.`);
  if (families.length >= 10 && pct(x.pushSubs, families.length)! < 0.3) tips.push("Fewer than 30% of families have reminders on. Make the reminder prompt clearer after the first tick.");
  if (!tips.length) tips.push(newFams.now + activeWeek.now ? "Nothing needs attention this week." : "No activity yet this week.");
  const weekly = {
    from: from7,
    rows: [
      { key: "new", label: "New families", ...newFams },
      { key: "activated", label: "Ticked a task in their first week", ...activated },
      { key: "active", label: "Active families", ...activeWeek },
      { key: "phones", label: "Phones that turned reminders on", ...phones },
      { key: "reports", label: "Feedback and problem reports", ...reports },
      { key: "crashes", label: "Screen crashes", ...crashes },
    ],
    activationRate,
    d7: d7.rate,
    pushRate: pct(x.pushSubs, families.length),
    tips,
  };

  return { today, minGroup: min, totals, signups, newFamilies, active, activeSeries, stickiness, retention, features, audience, outcomes, feedback, weekly, warnings: warnReview(x.warnRows ?? [], today) };
}

export type Stats = ReturnType<typeof computeStats>;

/** One CSV of the summary numbers (no personal data), for the owner's spreadsheet. */
export function statsCsv(s: Stats): string {
  const rows: (string | number)[][] = [["section", "metric", "value"]];
  for (const [k, v] of Object.entries(s.totals)) rows.push(["totals", k, v]);
  for (const [k, v] of Object.entries(s.active)) rows.push(["active families", k, v]);
  for (const r of s.retention) rows.push(["retention", `day ${r.day}`, r.rate === null ? "" : Math.round(r.rate * 100) + "%"]);
  for (const f of s.features) rows.push(["features", f.label, f.n]);
  for (const [k, list] of Object.entries(s.audience)) for (const b of list) rows.push([`audience: ${k}`, b.label, b.n ?? `<${s.minGroup}`]);
  for (const p of s.signups) rows.push(["sign-ups", p.date, p.value]);
  for (const p of s.activeSeries) rows.push(["active families", p.date, p.value]);
  const esc = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  return rows.map((r) => r.map(esc).join(",")).join("\n");
}
