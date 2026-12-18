import { describe, expect, it } from "vitest";
import * as f from "./family";
import { blankMember, defaultFamily, mergeFamily, sameFamily, type FamilyState } from "./family";

import { addDays } from "./calculators";

const today = "2026-12-10";
const adult = (over: Partial<f.Member> = {}): f.Member => ({
  ...f.blankMember("self", today),
  id: "a",
  name: "Asha",
  sex: "female",
  birthYear: 1990,
  heightCm: 160,
  weightKg: 68,
  activity: "light",
  goal: "lose",
  ...over,
});

const doAll = (s: f.FamilyState, m: f.Member, date: string) => {
  const tasks = f.dailyTasks(m, date);
  s.logs[date] = { ...(s.logs[date] ?? {}), [m.id]: Object.fromEntries(tasks.map((t) => [t.id, t.target])) };
};

describe("tasks", () => {
  it("adults get steps and protein, children get play and screen time", () => {
    const ids = f.dailyTasks(adult(), today).map((t) => t.id);
    expect(ids).toContain("steps");
    expect(ids).toContain("protein");
    expect(ids).toContain("nosugar"); // goal lose
    const kid = f.dailyTasks(adult({ birthYear: 2017, goal: "maintain" }), today).map((t) => t.id);
    expect(kid).toContain("play");
    expect(kid).toContain("screen");
    expect(kid).not.toContain("steps");
    expect(kid).not.toContain("nosugar");
  });
  it("conditions add care tasks", () => {
    const ids = f.dailyTasks(adult({ conditions: ["diabetes", "bp"] }), today).map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining(["meds", "sugar", "salt"]));
  });
  it("pregnancy has no calorie target and gentler steps", () => {
    const t = f.targets(adult({ conditions: ["pregnant"] }), today);
    expect(t.calories).toBeNull();
    expect(t.steps).toBe(5000);
  });
});

describe("xp, levels, streaks", () => {
  it("levels follow 0, 100, 300, 600", () => {
    expect(f.levelFor(0).level).toBe(1);
    expect(f.levelFor(99).level).toBe(1);
    expect(f.levelFor(100).level).toBe(2);
    expect(f.levelFor(650)).toMatchObject({ level: 4, xpInto: 50, xpSpan: 400 });
  });
  it("a perfect day earns task xp plus the bonus", () => {
    const s = f.defaultFamily();
    const m = adult();
    s.members = [m];
    doAll(s, m, today);
    const sum = f.dailyTasks(m, today).reduce((a, t) => a + t.xp, 0);
    expect(f.dayXp(m, s.logs[today], today)).toBe(sum + f.PERFECT_DAY_BONUS);
  });
  it("partial water earns half-rate credit", () => {
    const m = adult();
    const water = f.dailyTasks(m, today).find((t) => t.id === "water")!;
    const log = { [m.id]: { water: Math.floor(water.target / 2) } };
    expect(f.dayXp(m, log, today)).toBeGreaterThan(0);
    expect(f.dayXp(m, log, today)).toBeLessThan(water.xp);
  });
  it("streak survives until today is logged, best streak finds the longest run", () => {
    const active = new Set([addDays(today, -1), addDays(today, -2), addDays(today, -5)]);
    const test = (d: string) => active.has(d);
    expect(f.currentStreak(test, today)).toBe(2);
    expect(f.bestStreak(test, [...active, today])).toBe(2);
  });
});

describe("milestones and badges", () => {
  it("a week of perfect days unlocks streak and perfect-day rewards", () => {
    const s = f.defaultFamily();
    const m = adult();
    s.members = [m];
    for (let i = 0; i < 7; i++) doAll(s, m, addDays(today, -i));
    const ms = f.milestones(s, m, today);
    expect(ms.find((x) => x.id === "streak7")!.done).toBe(true);
    expect(ms.find((x) => x.id === "water7")!.done).toBe(true);
    const b = f.badges(s, today);
    expect(b.find((x) => x.id === "streak-7")!.earned).toBe(true);
    expect(b.find((x) => x.id === "streak-30")!.earned).toBe(false);
    expect(f.memberStats(s, m, today).streak).toBe(7);
  });
  it("weight loss milestones track logged weights", () => {
    const s = f.defaultFamily();
    const m = adult({ weightKg: 70 });
    s.members = [m];
    s.weights[m.id] = [{ date: today, kg: 68.5 }];
    const ms = f.milestones(s, m, today);
    expect(ms.find((x) => x.id === "kg1")!.done).toBe(true);
    expect(ms.find((x) => x.id === "pct5")!.done).toBe(false);
  });
  it("family day bonus needs everyone to finish", () => {
    const s = f.defaultFamily();
    const a = adult();
    const b = adult({ id: "b", name: "Ravi", sex: "male" });
    s.members = [a, b];
    doAll(s, a, today);
    expect(f.familyDay(s, today).allPerfect).toBe(false);
    doAll(s, b, today);
    expect(f.familyDay(s, today).allPerfect).toBe(true);
    expect(f.familyStats(s, today).familyPerfect).toBe(1);
  });
});

describe("health scope", () => {
  it("overweight adult gets a weight focus with step-by-step tips", () => {
    const s = f.defaultFamily();
    const m = adult({ weightKg: 70, activity: "sedentary", sleepHours: 5 });
    const a = f.analyze(s, m, today);
    expect(a.bmiLabel).toBe("Obese"); // 27.3 on Asian cut-offs
    expect(a.score).toBeLessThan(60);
    expect(a.focus.map((x) => x.key)).toContain("weight");
    expect(a.focus[0].steps.length).toBeGreaterThanOrEqual(3);
  });
  it("score improves as the member checks in", () => {
    const s = f.defaultFamily();
    const m = adult({ activity: "sedentary", sleepHours: 5, waterGlasses: 3 });
    s.members = [m];
    const before = f.analyze(s, m, today).score;
    for (let i = 0; i < 5; i++) doAll(s, m, addDays(today, -i));
    expect(f.analyze(s, m, today).score).toBeGreaterThan(before);
  });
  it("children are not scored on adult BMI", () => {
    const a = f.analyze(f.defaultFamily(), adult({ birthYear: 2016 }), today);
    expect(a.bmi).toBeNull();
    expect(a.parts.find((p) => p.key === "weight")).toBeUndefined();
    expect(a.notes.join(" ")).toMatch(/growth chart/);
  });
  it("conditions produce a care plan", () => {
    const a = f.analyze(f.defaultFamily(), adult({ conditions: ["thyroid"] }), today);
    expect(a.care[0].title).toMatch(/thyroid/i);
  });
});

describe("reminders", () => {
  const r: f.Reminder = { id: "x", time: "09:00", label: "Water, now", memberId: null, enabled: true };
  it("due within the window and only once", () => {
    const at = new Date(2026, 11, 10, 9, 10);
    expect(f.dueReminders([r], at, new Set())).toHaveLength(1);
    expect(f.dueReminders([r], at, new Set(["x"]))).toHaveLength(0);
    expect(f.dueReminders([r], new Date(2026, 11, 10, 8, 59), new Set())).toHaveLength(0);
    expect(f.dueReminders([r], new Date(2026, 11, 10, 10, 0), new Set())).toHaveLength(0);
  });
  it("calendar exports repeat daily", () => {
    const link = f.googleCalendarLink(r, today);
    expect(link).toContain("recur=RRULE%3AFREQ%3DDAILY");
    expect(link).toContain("20261210T090000%2F20261210T090500");
    const ics = f.remindersIcs([r], today, "https://example.com");
    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain("DTSTART:20261210T090000");
    expect(ics).toContain("SUMMARY:Fitly: Water\\, now");
  });
  it("next reminder wraps to tomorrow", () => {
    expect(f.nextReminder([r], new Date(2026, 11, 10, 20, 0))?.id).toBe("x");
  });
});

describe("storage", () => {
  it("bad data falls back to an empty family", () => {
    expect(f.parseFamily("{bad").members).toEqual([]);
    expect(f.parseFamily(JSON.stringify({ version: 2 })).members).toEqual([]);
    expect(f.parseFamily(null).reminders.length).toBeGreaterThan(0);
  });
});

describe("streak freeze", () => {
  it("forgives one missed day a week, not two in a row", () => {
    const on = (days: number[]) => new Set(days.map((d) => addDays(today, -d)));
    let active = on([0, 1, 3, 4, 5]); // missed 2 days ago
    expect(f.streakInfo((d) => active.has(d), today)).toEqual({ days: 5, frozen: [addDays(today, -2)] });
    active = on([0, 2, 4, 5]); // two separate misses within a week: only the first is forgiven
    expect(f.currentStreak((d) => active.has(d), today)).toBe(2);
    active = on([0, 3, 4]); // two missed days in a row break the streak
    expect(f.currentStreak((d) => active.has(d), today)).toBe(1);
    active = on([2, 3]); // missed yesterday, today not done yet: still alive
    expect(f.currentStreak((d) => active.has(d), today)).toBe(2);
  });
});

describe("weekly report and coach", () => {
  it("summarises each member's week", () => {
    const s = f.defaultFamily();
    const m = adult({ createdAt: addDays(today, -20) });
    s.members = [m];
    for (let i = 0; i < 4; i++) doAll(s, m, addDays(today, -i));
    const r = f.weeklyReport(s, today);
    expect(r.members[0].activeDays).toBe(4);
    expect(r.members[0].pct).toBeCloseTo(4 / 7);
    expect(r.members[0].prevPct).toBe(0);
    expect(f.reportText(r, "https://x.test")).toContain("Asha: 57%");
  });
  it("coach line reacts to progress and time", () => {
    const m = adult();
    expect(f.coachLine(m, 1, 0, 10, 0).mood).toBe("proud");
    expect(f.coachLine(m, 0.2, 5, 20, 3).mood).toBe("worried");
    expect(f.coachLine(m, 0, 0, 8, 10).text).toMatch(/Good morning/);
  });
});

describe("sharing profiles", () => {
  it("round-trips through a link and merges without duplicates", () => {
    const a = adult();
    const code = f.encodeMembers([{ ...a, name: "आशा" }]);
    const back = f.decodeMembers(code)!;
    expect(back[0].name).toBe("आशा");
    const s = f.defaultFamily();
    const once = f.mergeMembers(s, back);
    expect(once.added).toBe(1);
    expect(f.mergeMembers(once.state, back).added).toBe(0);
    expect(f.decodeMembers("garbage")).toBeNull();
    expect(f.decodeMembers(f.SHARE_PREFIX + "!!!")).toBeNull();
  });
});

describe("mergeFamily (cloud sync)", () => {
  const mk = (name: string, rel: Parameters<typeof blankMember>[0] = "self") => ({ ...blankMember(rel, "2026-12-10"), name });
  it("unites members and keeps the higher tick count per task", () => {
    const a = mk("Asha");
    const b = mk("Ravi", "spouse");
    const local = { ...defaultFamily(), members: [a], activeId: a.id, logs: { "2026-12-10": { [a.id]: { water: 5, steps: 1 } } }, savedAt: "2026-12-10T10:00:00Z" };
    const remote: FamilyState = { ...defaultFamily(), members: [a, b], activeId: b.id, logs: { "2026-12-10": { [a.id]: { water: 3, fruitveg: 1 }, [b.id]: { water: 2 } } }, savedAt: "2026-12-10T09:00:00Z" };
    const m = mergeFamily(local, remote);
    expect(m.members.map((x) => x.name)).toEqual(["Asha", "Ravi"]);
    expect(m.logs["2026-12-10"][a.id]).toEqual({ water: 5, steps: 1, fruitveg: 1 });
    expect(m.logs["2026-12-10"][b.id]).toEqual({ water: 2 });
    expect(m.activeId).toBe(a.id);
    expect(m.savedAt).toBe("2026-12-10T10:00:00Z");
  });
  it("takes profile edits and reminders from the newer copy", () => {
    const a = mk("Asha");
    const older = { ...defaultFamily(), members: [{ ...a, weightKg: 70 }], savedAt: "2026-12-01T00:00:00Z" };
    const newerCopy = { ...defaultFamily(), members: [{ ...a, weightKg: 66 }], reminders: [], savedAt: "2026-12-09T00:00:00Z" };
    const m = mergeFamily(older, newerCopy);
    expect(m.members[0].weightKg).toBe(66);
    expect(m.reminders).toEqual([]);
  });
  it("never brings back a deleted member", () => {
    const a = mk("Asha");
    const b = mk("Ravi", "spouse");
    const local = { ...defaultFamily(), members: [a], removed: [b.id], savedAt: "2026-12-10T00:00:00Z" };
    const remote = { ...defaultFamily(), members: [a, b], logs: { "2026-12-09": { [b.id]: { water: 4 } } }, weights: { [b.id]: [{ date: "2026-12-09", kg: 70 }] }, savedAt: "2026-12-09T00:00:00Z" };
    const m = mergeFamily(local, remote);
    expect(m.members.map((x) => x.id)).toEqual([a.id]);
    expect(m.logs["2026-12-09"]?.[b.id]).toBeUndefined();
    expect(m.weights[b.id]).toBeUndefined();
    expect(m.removed).toEqual([b.id]);
  });
  it("unites weigh-ins by date and is stable when merged again", () => {
    const a = mk("Asha");
    const local = { ...defaultFamily(), members: [a], weights: { [a.id]: [{ date: "2026-12-01", kg: 70 }, { date: "2026-12-08", kg: 69 }] }, savedAt: "2026-12-10T00:00:00Z" };
    const remote = { ...defaultFamily(), members: [a], weights: { [a.id]: [{ date: "2026-12-05", kg: 69.5 }, { date: "2026-12-08", kg: 68 }] }, savedAt: "2026-12-02T00:00:00Z" };
    const m = mergeFamily(local, remote);
    expect(m.weights[a.id]).toEqual([{ date: "2026-12-01", kg: 70 }, { date: "2026-12-05", kg: 69.5 }, { date: "2026-12-08", kg: 69 }]);
    expect(sameFamily(mergeFamily(m, remote), m)).toBe(true);
    expect(sameFamily(mergeFamily(remote, m), m)).toBe(true);
  });
});

import { buildSchedule, currentSlot, utcSlot, validEndpoint } from "./push";
describe("push schedule", () => {
  it("converts India time to UTC quarter hours", () => {
    expect(utcSlot("09:00", 330)).toBe("03:30");
    expect(utcSlot("05:00", 330)).toBe("23:30");
    expect(utcSlot("21:07", 330)).toBe("15:30");
    expect(utcSlot("23:55", 0)).toBe("00:00");
  });
  it("finds the slot for a sender run a few seconds late or early", () => {
    expect(currentSlot(new Date("2026-12-10T03:30:20Z"))).toBe("03:30");
    expect(currentSlot(new Date("2026-12-10T03:44:50Z"))).toBe("03:45");
  });
  it("builds entries only for reminders that are on, with the member's name", () => {
    const rs = [
      { id: "a", time: "09:00", label: "Water", memberId: null, enabled: true },
      { id: "b", time: "10:00", label: "Tablet", memberId: "m1", enabled: true },
      { id: "c", time: "11:00", label: "Off", memberId: null, enabled: false },
    ];
    const s = buildSchedule(rs, [{ id: "m1", name: "Papa" }], 330);
    expect(s.map((e) => [e.slot, e.body])).toEqual([["03:30", "Water"], ["04:30", "Papa: Tablet"]]);
  });
  it("accepts only real push services", () => {
    expect(validEndpoint("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(validEndpoint("https://web.push.apple.com/xyz")).toBe(true);
    expect(validEndpoint("https://updates.push.services.mozilla.com/wpush/v2/x")).toBe(true);
    expect(validEndpoint("https://evil.example.com/fcm.googleapis.com")).toBe(false);
    expect(validEndpoint("http://fcm.googleapis.com/x")).toBe(false);
  });
});

describe("dayPhase", () => {
  const at = (h: number, m = 0) => new Date(2026, 11, 15, h, m);
  const r = (x: Partial<f.Routine>) => ({ routine: { ...f.defaultRoutine("adult"), ...x } });
  it("knows a late or overnight shift", () => {
    const shift = r({ work: "desk", workStart: "14:00", workEnd: "03:30", wake: "01:00", bed: "05:00" });
    expect(f.dayPhase(shift, at(3, 5))).toBe("working");
    expect(f.dayPhase(shift, at(4, 0))).toBe("night");
  });
  it("follows the person's own wake-up time", () => {
    const late = r({ work: "home", wake: "11:00", bed: "03:00" });
    expect(f.dayPhase(late, at(13))).toBe("morning");
    expect(f.dayPhase(late, at(1))).toBe("evening");
    expect(f.dayPhase(late, at(2, 30))).toBe("night");
    expect(f.dayPhase(late, at(6))).toBe("night");
  });
  it("falls back to the clock", () => {
    expect(f.dayPhase(null, at(3))).toBe("night");
    expect(f.dayPhase(null, at(9))).toBe("morning");
    expect(f.dayPhase(null, at(19))).toBe("evening");
  });
  it("greeting and mascot agree", () => {
    const m = { ...f.blankMember("self", "2026-12-15", 0), name: "Anu" };
    expect(f.coachLine(m, 0, 0, 3, 8, "working").text).toMatch(/Working late/);
    expect(f.coachLine(m, 0, 0, 3, 8, "night").text).not.toMatch(/Good morning/);
  });
});
