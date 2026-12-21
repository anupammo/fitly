import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, mergeFamily, type FamilyState } from "./family";
import { autoRecord, followUpTimes, mealAnswer, mealsToConfirm, recordMeal, suggestedTime } from "./mealCheck";
import { warnings } from "./alerts";
import { nudgeActions, pickNudge, NUDGE_TEXT, type Snap } from "./nudges";

const d = "2026-12-13";
const m = { ...blankMember("self", d, 0), id: "a", name: "Asha", birthYear: 1985, createdAt: "2026-12-01" };
const at = (hh: number, mm = 0) => new Date(2026, 11, 13, hh, mm);
const fam = (): FamilyState => ({ ...defaultFamily(), members: [m] });

describe("lunch and dinner confirmation", () => {
  it("asks from 30 minutes after the usual time until answered", () => {
    expect(mealsToConfirm(fam(), m, at(13, 45))).toEqual([]);
    expect(mealsToConfirm(fam(), m, at(14, 0)).map((x) => x.slot)).toEqual(["lunch"]);
    expect(mealsToConfirm(fam(), m, at(21, 30)).map((x) => x.slot)).toEqual(["lunch", "dinner"]);
    const answered = recordMeal(fam(), d, "a", "lunch", "13:50");
    expect(mealAnswer(answered, "a", d, "lunch")).toBe("13:50");
    expect(mealsToConfirm(answered, m, at(21, 30)).map((x) => x.slot)).toEqual(["dinner"]);
    const skipped = recordMeal(answered, d, "a", "dinner", "skip");
    expect(mealsToConfirm(skipped, m, at(23))).toEqual([]);
  });
  it("follows the person's own meal times and does not ask about a meal they never eat", () => {
    const late = { ...m, day: { meals: { breakfast: "09:00", lunch: "15:00", dinner: "22:00" } } };
    expect(mealsToConfirm(fam(), late, at(15, 0))).toEqual([]);
    expect(mealsToConfirm(fam(), late, at(15, 30)).map((x) => x.slot)).toEqual(["lunch"]);
    const noLunch = { ...m, day: { meals: { breakfast: "09:00", dinner: "20:00" } } };
    expect(mealsToConfirm(fam(), noLunch, at(16)).map((x) => x.slot)).toEqual([]);
  });
  it("keeps the rest of the day's check-in and ignores bad values", () => {
    const s = { ...fam(), habits: { [d]: { a: { wake: "06:30", meals: { breakfast: "08:00" } } } } };
    const out = recordMeal(s, d, "a", "lunch", "13:10", "2026-12-13T08:00:00Z");
    expect(out.habits![d].a).toEqual({ wake: "06:30", meals: { breakfast: "08:00", lunch: "13:10" }, at: "2026-12-13T08:00:00Z" });
    expect(recordMeal(s, d, "a", "lunch", "1:10 pm")).toBe(s);
  });
  it("food logged near the meal time records it; food logged much later does not guess", () => {
    expect(mealAnswer(autoRecord(fam(), d, m, "lunch", at(13, 47)), "a", d, "lunch")).toBe("13:45");
    expect(mealAnswer(autoRecord(fam(), d, m, "lunch", at(22)), "a", d, "lunch")).toBeUndefined();
    expect(autoRecord(fam(), d, m, "breakfast", at(8))).toEqual(fam());
    const done = recordMeal(fam(), d, "a", "lunch", "skip");
    expect(autoRecord(done, d, m, "lunch", at(13, 40))).toBe(done);
  });
  it("suggests now near the meal time, else the usual time", () => {
    expect(suggestedTime(m, "lunch", at(14, 7))).toBe("14:05");
    expect(suggestedTime(m, "lunch", at(21))).toBe("13:30");
  });
  it("warns in the app, more firmly after three hours", () => {
    const w = warnings(fam(), m, at(14, 10)).find((x) => x.task === "lunch");
    expect(w?.severity).toBe(1);
    expect(warnings(fam(), m, at(16, 45)).find((x) => x.task === "lunch")?.severity).toBe(2);
    expect(warnings(recordMeal(fam(), d, "a", "lunch", "13:30"), m, at(16, 45)).some((x) => x.task === "lunch")).toBe(false);
  });
  it("times follow-up notifications from the usual meal time", () => {
    expect(followUpTimes(m, "lunch")).toEqual(["14:15", "15:30"]);
    expect(followUpTimes(m, "dinner")).toEqual(["21:15", "22:15"]);
  });
  it("keeps lunch from one phone and dinner from another when syncing", () => {
    const a = { ...recordMeal(fam(), d, "a", "lunch", "13:20", "2026-12-13T08:00:00Z"), savedAt: "2026-12-13T08:00:00Z" };
    const b = { ...recordMeal(fam(), d, "a", "dinner", "skip", "2026-12-13T16:00:00Z"), savedAt: "2026-12-13T16:00:00Z" };
    const merged = mergeFamily(a, b, at(23));
    expect(merged.habits![d].a.meals).toEqual({ lunch: "13:20", dinner: "skip" });
  });
});

describe("meal notifications", () => {
  const snap: Snap = { date: d, name: "Asha", streak: 2, water: 2, waterGoal: 10, done: 3, total: 8, moved: false, sport: "", badge: "", badgeDetail: "", t: NUDGE_TEXT };
  it("asks until answered, then arrives quietly", () => {
    expect(pickNudge("w-lunch", snap, at(14, 15))).toMatch(/lunch, Asha/);
    expect(pickNudge("w-dinner2", snap, at(22, 15))).toMatch(/dinner/i);
    expect(pickNudge("w-lunch2", { ...snap, lunch: "13:40" }, at(15, 30))).toMatch(/^✅/);
    // Yesterday's answer does not count for today.
    expect(pickNudge("w-lunch", { ...snap, date: "2026-12-12", lunch: "13:40" }, at(14, 15))).toMatch(/^🍛/);
  });
  it("offers Ate just now and Skipped buttons", () => {
    const acts = nudgeActions("w-lunch", null).map((x) => x.action);
    expect(acts[0]).toMatch(/^\/today\?meal=lunch&ate=now&d=\d{4}-\d{2}-\d{2}$/);
    expect(acts[1]).toMatch(/^\/today\?meal=lunch&ate=skip&d=/);
  });
});
