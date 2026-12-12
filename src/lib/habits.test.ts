import { describe, expect, it } from "vitest";
import * as f from "./family";
import { insights, sleptHours, weekHabits } from "./habits";
import { cmToFtIn, ftInToCm, formatHeight, inToCm, cmToIn } from "./units";
import { addDays } from "./calculators";

const today = "2026-12-10";
const adult = (over: Partial<f.Member> = {}): f.Member => ({
  ...f.blankMember("self", today),
  id: "a",
  name: "Asha",
  sex: "female",
  birthYear: 1990,
  heightCm: 160,
  weightKg: 60,
  ...over,
});
const withHabits = (m: f.Member, h: (i: number) => f.Habit, days = 7): f.FamilyState => {
  const s: f.FamilyState = { ...f.defaultFamily(), members: [m], habits: {} };
  for (let i = 0; i < days; i++) s.habits![addDays(today, -i)] = { [m.id]: h(i) };
  return s;
};

describe("units", () => {
  it("converts feet and inches both ways", () => {
    expect(cmToFtIn(160)).toEqual({ ft: 5, inch: 3 });
    expect(cmToFtIn(182.9)).toEqual({ ft: 6, inch: 0 });
    expect(ftInToCm(5, 3)).toBe(160);
    expect(formatHeight(160, "ft")).toBe("5 ft 3 in");
    expect(formatHeight(160.4, "cm")).toBe("160 cm");
    expect(inToCm(32)).toBe(81.3);
    expect(cmToIn(81.3)).toBe(32);
  });
});

describe("routine", () => {
  it("times the check-in questions to the routine", () => {
    const m = adult({ routine: { ...f.defaultRoutine("adult"), wake: "05:45", work: "desk", workStart: "10:00", workEnd: "19:00", when: "morning" } });
    const r = Object.fromEntries(f.checkinReminders(m).map((x) => [x.id, x.time]));
    expect(r["q-sleep"]).toBe("06:15");
    expect(r["q-desk"]).toBe("14:30");
    expect(r["q-work"]).toBe("19:15");
    expect(r["q-move"]).toBe("07:45");
    // Homemakers get no work question or desk break.
    const home = f.checkinReminders(adult({ routine: { ...f.defaultRoutine("adult"), work: "home" } })).map((x) => x.id);
    expect(home).not.toContain("q-work");
    expect(home).not.toContain("q-desk");
  });
  it("re-times only the reminders the user has not edited", () => {
    const s = f.defaultFamily();
    const edited = s.reminders.map((x) => (x.id === "q-water" ? { ...x, time: "11:00", auto: false } : x));
    const m = adult({ routine: { ...f.defaultRoutine("adult"), wake: "07:30" } });
    const out = f.retimeReminders(edited, m);
    expect(out.find((x) => x.id === "q-sleep")!.time).toBe("08:00");
    expect(out.find((x) => x.id === "q-water")!.time).toBe("11:00");
    // Wind-down goes 30 minutes before the bedtime that still gives 7 hours.
    expect(out.find((x) => x.id === "r-sleep")!.time).toBe("00:00");
  });
  it("sets the bedtime task from the wake-up time and adds workout and desk tasks", () => {
    const m = adult({ routine: { ...f.defaultRoutine("adult"), wake: "06:00", sports: ["badminton"], days: 3, work: "desk" } });
    const tasks = f.dailyTasks(m, today);
    expect(tasks.find((x) => x.id === "sleep")!.title).toBe("In bed by 23:00");
    expect(tasks.map((x) => x.id)).toEqual(expect.arrayContaining(["workout", "breaks"]));
    expect(tasks.map((x) => x.id)).not.toContain("stretch");
  });
  it("adds check-in reminders to older families once", () => {
    const old = { ...f.defaultFamily(), reminders: f.defaultReminders(), checkins: undefined };
    const parsed = f.parseFamily(JSON.stringify(old));
    expect(parsed.reminders.filter((x) => x.id.startsWith("q-")).length).toBeGreaterThan(3);
    expect(f.parseFamily(JSON.stringify(parsed)).reminders.length).toBe(parsed.reminders.length);
  });
});

describe("habits and tips", () => {
  it("measures sleep across midnight", () => {
    expect(sleptHours("23:30", "06:30")).toBe(7);
    expect(sleptHours("01:00", "07:30")).toBe(6.5);
    expect(sleptHours(undefined, "07:00")).toBeNull();
  });
  it("asks for check-ins when there are none", () => {
    expect(insights({ ...f.defaultFamily(), members: [adult()] }, adult(), today)[0].key).toBe("start");
  });
  it("spots short sleep, late nights, long sitting and missed workouts", () => {
    const m = adult({ routine: { ...f.defaultRoutine("adult"), sports: ["gym"], days: 4, membership: true } });
    const s = withHabits(m, (i) => ({ bed: i % 2 ? "00:45" : "23:30", wake: "06:00", sit: 9, work: 11, minutes: i === 0 ? 30 : 0 }));
    const w = weekHabits(s, m, today);
    expect(w.sleepAvg).toBeCloseTo(5.9, 0);
    expect(w.lateBeds).toBe(3);
    expect(w.sportDays).toBe(1);
    const keys = insights(s, m, today).map((x) => x.key);
    expect(keys).toEqual(expect.arrayContaining(["sleep-short", "sleep-late", "sitting", "long-work", "routine-gap", "membership"]));
  });
  it("praises a good week", () => {
    const m = adult({ routine: { ...f.defaultRoutine("adult"), sports: ["yoga"], days: 3, work: "home" } });
    const s = withHabits(m, (i) => ({ bed: "22:45", wake: "06:15", sit: 4, work: 0, minutes: i % 2 ? 0 : 40 }));
    expect(insights(s, m, today).map((x) => x.key)).toEqual(["great"]);
  });
  it("merges check-in answers by the newer answer", () => {
    const m = adult();
    const a: f.FamilyState = { ...f.defaultFamily(), members: [m], habits: { [today]: { a: { bed: "23:00", at: "2026-12-10T07:00:00Z" } } } };
    const b: f.FamilyState = { ...f.defaultFamily(), members: [m], habits: { [today]: { a: { bed: "22:30", at: "2026-12-10T08:00:00Z" } } } };
    expect(f.mergeFamily(a, b).habits![today].a.bed).toBe("22:30");
    expect(f.mergeFamily(b, a).habits![today].a.bed).toBe("22:30");
  });
});
