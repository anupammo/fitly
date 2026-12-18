import { describe, expect, it } from "vitest";
import * as f from "./family";
import { addDays } from "./calculators";
import { mealScore, mealWeek, rhythmTips, sleepScore, sleepWeek } from "./rhythm";

const today = "2026-12-10"; // a Thursday
const adult = (over: Partial<f.Member> = {}): f.Member => ({
  ...f.blankMember("self", today),
  id: "a", name: "Asha", sex: "female", birthYear: 1990, heightCm: 160, weightKg: 60,
  routine: { ...f.defaultRoutine("adult"), wake: "06:30", bed: "22:30" },
  ...over,
});
const withHabits = (m: f.Member, h: (i: number) => f.Habit, days = 7): f.FamilyState => {
  const s: f.FamilyState = { ...f.defaultFamily(), members: [m], habits: {} };
  for (let i = 0; i < days; i++) s.habits![addDays(today, -i)] = { [m.id]: h(i) };
  return s;
};

describe("sleep score", () => {
  it("gives a full night at a good time a high score", () => {
    const sc = sleepScore({ bed: "22:30", wake: "06:30", quality: 5, wakes: 0 }, adult(), today, [{ bed: "22:30", wake: "06:30" }, { bed: "22:40", wake: "06:30" }])!;
    expect(sc.score).toBe(100);
    expect(sc.grade).toBe("great");
  });
  it("marks a short, late, broken night down", () => {
    const sc = sleepScore({ bed: "01:30", wake: "06:00", quality: 2, wakes: 3 }, adult(), today, [{ bed: "22:30", wake: "06:30" }, { bed: "22:30", wake: "06:30" }])!;
    expect(sc.score).toBeLessThan(30);
    expect(sc.grade).toBe("poor");
    expect(sc.parts.find((p) => p.key === "length")!.got).toBeLessThan(10);
  });
  it("needs both times", () => {
    expect(sleepScore({ bed: "22:30" }, adult(), today)).toBeNull();
  });
  it("finds weekly patterns", () => {
    const s = withHabits(adult(), (i) => ({ bed: i % 2 ? "00:45" : "22:00", wake: "05:45" }));
    const w = sleepWeek(s, adult(), today);
    expect(w.logged).toBe(7);
    expect(w.nights).toHaveLength(7);
    expect(w.patterns).toContain("Early riser");
    expect(w.patterns).toContain("Bedtime changes a lot");
    expect(w.patterns).toContain("Short on sleep");
  });
});

describe("meal timing", () => {
  it("scores a steady day well", () => {
    const h: f.Habit = { wake: "06:30", meals: { breakfast: "07:30", tiffin: "11:00", lunch: "13:30", snacks: "17:00", dinner: "19:30" } };
    const sc = mealScore(h, adult(), today)!;
    expect(sc.score).toBeGreaterThanOrEqual(90);
  });
  it("flags skipped breakfast, a long gap and a late dinner", () => {
    const h: f.Habit = { wake: "06:30", meals: { breakfast: "skip", lunch: "14:00", dinner: "22:15" } };
    const sc = mealScore(h, adult(), today)!;
    expect(sc.parts.find((p) => p.key === "breakfast")!.got).toBe(0);
    expect(sc.parts.find((p) => p.key === "dinner")!.got).toBe(0);
    expect(sc.score).toBeLessThan(50);
  });
  it("needs two main meals", () => {
    expect(mealScore({ meals: { lunch: "13:00" } }, adult(), today)).toBeNull();
  });
  it("sums up the week and gives tips", () => {
    const m = adult();
    const s = withHabits(m, () => ({ bed: "23:30", wake: "07:30", meals: { breakfast: "skip", lunch: "14:00", dinner: "21:45" } }));
    const w = mealWeek(s, m, today);
    expect(w.days).toBe(7);
    expect(w.skippedBreakfast).toBe(7);
    expect(w.lateDinners).toBe(7);
    expect(w.patterns).toEqual(expect.arrayContaining(["Skips breakfast", "Late dinners"]));
    const keys = rhythmTips(s, m, today).map((x) => x.key);
    expect(keys).toEqual(expect.arrayContaining(["meal-breakfast", "meal-late"]));
  });
});
