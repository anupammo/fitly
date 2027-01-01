import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, mergeFamily, type FamilyState, type Member } from "./family";
import { recordMeal } from "./mealCheck";
import { pendingLogs, saveSleep, saveSteps, skipLog, stepsAskAt } from "./pending";
import { daySteps } from "./daylog";
import { pickNudge, NUDGE_TEXT, type Snap } from "./nudges";

const d = "2026-12-13";
const y = "2026-12-12";
// No routine: wake 06:30 and bed 22:30 by default.
const m: Member = { ...blankMember("self", d, 0), id: "a", name: "Asha", birthYear: 1985, createdAt: "2026-12-01" };
const withBed = (bed: string): Member => ({ ...m, routine: { wake: "06:30", bed } as Member["routine"] });
const at = (hh: number, mm = 0) => new Date(2026, 11, 13, hh, mm);
const fam = (): FamilyState => ({ ...defaultFamily(), members: [m] });
const kinds = (s: FamilyState, now: Date, days = 3, sleep = true) => pendingLogs(s, m, now, days, sleep).map((x) => `${x.date.slice(8)} ${x.kind}`);

describe("logs to fill in", () => {
  it("lists earlier days in full and today's items once they are due", () => {
    expect(kinds(fam(), at(7), 2)).toEqual(["12 sleep", "12 lunch", "12 dinner", "12 steps"]);
    expect(kinds(fam(), at(8), 2)).toEqual(["13 sleep", "12 sleep", "12 lunch", "12 dinner", "12 steps"]);
    expect(kinds(fam(), at(21), 1)).toEqual(["13 sleep", "13 lunch", "13 dinner", "13 steps"]);
    // Today's sleep can be left to the morning card.
    expect(kinds(fam(), at(21), 1, false)).toEqual(["13 lunch", "13 dinner", "13 steps"]);
  });
  it("never goes back before the profile was made", () => {
    expect(pendingLogs(fam(), { ...m, createdAt: d }, at(7), 7)).toEqual([]);
  });
  it("answers clear the list: sleep times, meals, steps, or 'can't fill in'", () => {
    let s = saveSleep(fam(), y, "a", "23:10", "06:20");
    s = recordMeal(s, y, "a", "lunch", "13:15");
    s = recordMeal(s, y, "a", "dinner", "skip");
    s = saveSteps(s, y, m, 7400);
    expect(kinds(s, at(7), 2)).toEqual([]);
    expect(daySteps(s.diary, y, m).total).toBe(7400);
    expect(s.habits![y].a).toMatchObject({ bed: "23:10", wake: "06:20", meals: { lunch: "13:15", dinner: "skip" } });
    const k = skipLog(skipLog(fam(), y, "a", "steps"), y, "a", "sleep");
    expect(kinds(k, at(7), 2)).toEqual(["12 lunch", "12 dinner"]);
  });
  it("ignores bad input", () => {
    expect(saveSteps(fam(), y, m, 0)).toEqual(fam());
    expect(saveSteps(fam(), y, m, 500000)).toEqual(fam());
    expect(saveSleep(fam(), y, "a", "25:00", "06:00")).toEqual(fam());
  });
  it("asks about steps two hours before bed, not before 7 pm", () => {
    expect(stepsAskAt(m)).toBe("20:30");
    expect(stepsAskAt(withBed("20:00"))).toBe("19:00");
    expect(stepsAskAt(withBed("00:30"))).toBe("21:00");
  });
  it("keeps 'can't fill in' marks and sleep from both phones when syncing", () => {
    const a = { ...skipLog(fam(), y, "a", "steps", "2026-12-13T02:00:00Z"), savedAt: "2026-12-13T02:00:00Z" };
    const b = { ...saveSleep(recordMeal(fam(), y, "a", "lunch", "13:00", "2026-12-13T01:00:00Z"), y, "a", "23:00", "06:00", "2026-12-13T01:00:00Z"), savedAt: "2026-12-13T01:00:00Z" };
    const h = mergeFamily(a, b, at(9)).habits![y].a;
    expect(h).toMatchObject({ skip: ["steps"], bed: "23:00", wake: "06:00", meals: { lunch: "13:00" } });
  });
});

describe("morning and evening reminders", () => {
  const snap: Snap = { date: y, name: "Asha", streak: 2, water: 2, waterGoal: 10, done: 3, total: 8, moved: false, sport: "", badge: "", badgeDetail: "", t: NUDGE_TEXT };
  it("counts yesterday's open logs plus last night's sleep", () => {
    expect(pickNudge("w-morning", { ...snap, pending: [`${y}|dinner`, `${y}|steps`] }, at(7, 45))).toMatch(/3 logs/);
    expect(pickNudge("w-morning", { ...snap, pending: [] }, at(7, 45))).toMatch(/^😴/);
    expect(pickNudge("w-morning", { ...snap, date: d, slept: true, pending: [] }, at(7, 45))).toMatch(/^✅/);
  });
  it("asks for steps until there are some", () => {
    expect(pickNudge("w-steps", { ...snap, date: d, steps: 0 }, at(20, 30))).toMatch(/^👣/);
    expect(pickNudge("w-steps", { ...snap, date: d, steps: 4200 }, at(20, 30))).toMatch(/^✅/);
  });
});
