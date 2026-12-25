import { describe, expect, it } from "vitest";
import { blankMember } from "./family";
import { addFood, addMove, mergeDiary, removeEntry } from "./diary";
import { addRest, addSteps, cleanCommute, commuteDay, dayNutrition, dayRests, daySteps, kmToSteps, napTips, restMinutes, stepsToKm } from "./daylog";

const d = "2026-12-14"; // a Monday
const me = { ...blankMember("self", d, 0), id: "a", name: "Anu", birthYear: 1985, heightCm: 170, weightKg: 70, sex: "male" as const };

describe("steps and km", () => {
  it("converts steps and km from height", () => {
    expect(stepsToKm(10000, me)).toBeCloseTo(7.06, 1);
    expect(kmToSteps(1, me)).toBeGreaterThan(1300);
    expect(kmToSteps(1, me)).toBeLessThan(1500);
  });
  it("adds manual steps and walks, and sets totals by delta", () => {
    let diary = addSteps(undefined, d, "a", 2000);
    diary = addMove(diary, d, "a", "walking", 20);
    const x = daySteps(diary, d, me);
    expect(x.logged).toBe(2000);
    expect(x.fromMoves).toBe(2100);
    expect(x.total).toBe(4100);
    expect(x.goal).toBe(7000);
    diary = addSteps(diary, d, "a", 6000 - x.total); // "set total" to 6000
    expect(daySteps(diary, d, me).total).toBe(6000);
  });
  it("undo removes a step entry and the merge keeps steps from both phones", () => {
    const a = addSteps(undefined, d, "a", 1000);
    const b = addSteps(undefined, d, "a", 500);
    const both = mergeDiary(a, b, new Set(["a"]), d);
    expect(daySteps(both, d, me).total).toBe(1500);
    const id = a[d].a.steps![0].id;
    expect(daySteps(removeEntry(both, d, "a", id), d, me).total).toBe(500);
  });
});

describe("naps and rest", () => {
  it("counts minutes, also across midnight", () => {
    expect(restMinutes({ start: "13:30", end: "13:50" })).toBe(20);
    expect(restMinutes({ start: "23:50", end: "00:10" })).toBe(20);
    const diary = addRest(addRest(undefined, d, "a", "nap", "14:00", "14:20"), d, "a", "rest", "17:00", "17:15");
    expect(dayRests(diary, d, "a")).toMatchObject({ nap: 20, rest: 15 });
  });
  it("advises short early naps", () => {
    const good = dayRests(addRest(undefined, d, "a", "nap", "13:30", "13:50"), d, "a").list;
    expect(napTips(me, d, good)[0].tone).toBe("good");
    const long = dayRests(addRest(undefined, d, "a", "nap", "16:00", "18:00"), d, "a").list;
    const tips = napTips(me, d, long).map((t) => t.tone);
    expect(tips).toContain("warn");
    expect(tips).toContain("info");
  });
});

describe("commute", () => {
  it("cleans input and works out a work day", () => {
    expect(cleanCommute({ mode: "car" as never, km: 999, minutes: 0, days: [] })).toMatchObject({ km: 150, minutes: 1, days: [1, 2, 3, 4, 5] });
    expect(cleanCommute({ mode: "rocket" as never })).toBeNull();
    const walker = { ...me, commute: cleanCommute({ mode: "walk", km: 1.5, minutes: 18, days: [1, 2, 3, 4, 5] })! };
    const c = commuteDay(walker, d)!;
    expect(c.workday).toBe(true);
    expect(c.km).toBe(3);
    expect(c.weekKm).toBe(15);
    expect(c.steps).toBe(kmToSteps(3, me));
    expect(commuteDay(walker, "2026-12-13")!.workday).toBe(false); // Sunday
    const bus = { ...me, commute: cleanCommute({ mode: "bus", km: 10, minutes: 45, days: [1, 2, 3, 4, 5, 6] })! };
    expect(commuteDay(bus, d)!.active).toBe(false);
    expect(commuteDay(bus, d)!.tips.length).toBe(2);
    expect(commuteDay({ ...me, commute: cleanCommute({ mode: "home" })! }, d)).toBeNull();
  });
});

describe("nutrition dashboard", () => {
  it("totals calories, macros, vitamins and added sugar", () => {
    let diary = addFood(undefined, d, "a", "banana", "fruitveg");
    diary = addFood(diary, d, "a", "sugar", "cup:x", undefined, { slot: "drinks", qty: 2 });
    diary = addMove(diary, d, "a", "gym", 30);
    const n = dayNutrition(diary, d, me);
    expect(n.empty).toBe(false);
    expect(n.eaten).toBeGreaterThan(100);
    expect(n.burned).toBeGreaterThan(100);
    expect(n.kcalGoal).toBeGreaterThan(1500);
    expect(n.macros.find((r) => r.key === "sugar")!.have).toBe(8);
    expect(n.micros.find((r) => r.key === "potassium")!.have).toBeGreaterThan(300);
    expect(n.micros.map((r) => r.key)).toEqual(["vitC", "vitA", "iron", "calcium", "potassium", "folate"]);
  });
  it("is empty with nothing logged", () => {
    expect(dayNutrition(undefined, d, me).empty).toBe(true);
  });
});

describe("phone steps (Health Connect)", () => {
  it("replaces the phone total and counts the larger of phone and hand", async () => {
    const { setPhoneSteps } = await import("./daylog");
    let d = addSteps(undefined, "2026-12-17", me.id, 1000);
    d = setPhoneSteps(d, "2026-12-17", me.id, 4000, "2026-12-17T08:00:00Z")!;
    expect(daySteps(d, "2026-12-17", me).total).toBe(4000);
    expect(daySteps(d, "2026-12-17", me).byHand).toBe(1000);
    const same = setPhoneSteps(d, "2026-12-17", me.id, 4000);
    expect(same).toBe(d);
    d = setPhoneSteps(d, "2026-12-17", me.id, 6500, "2026-12-17T10:00:00Z")!;
    const day = daySteps(d, "2026-12-17", me);
    expect(day.phone).toBe(6500);
    expect(day.total).toBe(6500);
    expect(d["2026-12-17"][me.id].steps!.filter((e) => e.src === "phone" && !e.gone)).toHaveLength(1);
    d = addSteps(d, "2026-12-17", me.id, 9000);
    expect(daySteps(d, "2026-12-17", me).total).toBe(10000);
  });
});
