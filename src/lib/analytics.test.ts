import { describe, expect, it } from "vitest";
import * as f from "./family";
import { addDays } from "./calculators";
import { addFood, addMove } from "./diary";
import { addSteps } from "./daylog";
import { daySeries, delta, findInsights, familyTable, nutrientAverages, activityMix, rangeDates, summarize, weightSeries } from "./analytics";

const today = "2026-12-16";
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
const fam = (m: f.Member): f.FamilyState => ({ ...f.defaultFamily(), members: [m], activeId: m.id });
const doAll = (s: f.FamilyState, m: f.Member, date: string) => {
  const tasks = f.dailyTasks(m, date);
  s.logs[date] = { ...(s.logs[date] ?? {}), [m.id]: Object.fromEntries(tasks.map((t) => [t.id, t.target])) };
};

describe("analytics", () => {
  it("lists range dates oldest first, ending today", () => {
    const d = rangeDates(today, 7);
    expect(d).toHaveLength(7);
    expect(d[0]).toBe(addDays(today, -6));
    expect(d[6]).toBe(today);
  });

  it("keeps missing days as null, not zero", () => {
    const m = adult();
    const s = fam(m);
    const pts = daySeries(s, m, today, 7);
    expect(pts.every((p) => p.steps === null && p.kcal === null && p.sleep === null)).toBe(true);
    const sum = summarize(pts);
    expect(sum.logged).toBe(0);
    expect(sum.steps).toBeNull();
    expect(sum.tasksPct).toBeNull();
  });

  it("averages only over logged days", () => {
    const m = adult();
    const s = fam(m);
    s.diary = addSteps(s.diary, today, m.id, 8000);
    s.diary = addSteps(s.diary, addDays(today, -1), m.id, 4000);
    doAll(s, m, today);
    s.habits = { [today]: { [m.id]: { bed: "23:00", wake: "06:30" } } };
    const sum = summarize(daySeries(s, m, today, 7));
    expect(sum.steps).toBe(6000);
    expect(sum.stepDays).toBe(2);
    expect(sum.sleep).toBe(7.5);
    expect(sum.tasksPct).toBe(1);
    expect(sum.activeDays).toBe(1);
    expect(sum.waterDays).toBe(1);
  });

  it("counts walks as steps and activity minutes", () => {
    const m = adult();
    const s = fam(m);
    s.diary = addMove(s.diary, today, m.id, "walking", 30);
    s.diary = addMove(s.diary, today, m.id, "yoga", 20);
    const p = daySeries(s, m, today, 1)[0];
    expect(p.steps).toBe(30 * 105);
    expect(p.moveMin).toBe(50);
    const mix = activityMix(s, m, today, 7);
    expect(mix[0]).toMatchObject({ sport: "walking", minutes: 30 });
  });

  it("averages nutrients over days with food", () => {
    const m = adult();
    const s = fam(m);
    s.diary = addFood(s.diary, today, m.id, "masoor-dal", "protein");
    s.diary = addFood(s.diary, addDays(today, -2), m.id, "masoor-dal", "protein");
    const n = nutrientAverages(s, m, today, 30);
    expect(n.days).toBe(2);
    const protein = n.rows.find((r) => r.key === "protein")!;
    expect(protein.have).toBeGreaterThan(0);
    expect(protein.pct).toBeCloseTo(protein.have / protein.need, 5);
  });

  it("measures weight change from the weigh-in before the range", () => {
    const m = adult();
    const s = fam(m);
    s.weights[m.id] = [
      { date: addDays(today, -40), kg: 70 },
      { date: addDays(today, -10), kg: 69 },
      { date: addDays(today, -1), kg: 68.2 },
    ];
    expect(weightSeries(s, m, today, 30)).toMatchObject({ change: -1.8, latest: 68.2 });
    expect(weightSeries(s, m, today, 7).points).toHaveLength(1);
    expect(weightSeries(s, m, today, 7).change).toBe(-0.8);
  });

  it("gives deltas only when both sides have data", () => {
    expect(delta(5, 3)).toBe(2);
    expect(delta(null, 3)).toBeNull();
  });

  it("writes insights, good news first", () => {
    const m = adult();
    const s = fam(m);
    for (let i = 0; i < 7; i++) {
      doAll(s, m, addDays(today, -i));
      s.habits = { ...s.habits, [addDays(today, -i)]: { [m.id]: { bed: "23:00", wake: "06:30" } } };
    }
    const now = summarize(daySeries(s, m, today, 7));
    const prev = summarize(daySeries(s, m, addDays(today, -7), 7));
    const ins = findInsights(m, now, prev, [], [7, 9]);
    expect(ins[0].tone).toBe("good");
    expect(ins.some((x) => x.key === "sleep-ok")).toBe(true);
    const empty = findInsights(m, prev, prev, [], [7, 9]);
    expect(empty[0].key).toBe("empty");
  });

  it("builds a family row per member", () => {
    const a = adult();
    const b = adult({ id: "b", name: "Ravi", sex: "male" });
    const s = { ...fam(a), members: [a, b] };
    doAll(s, b, today);
    const rows = familyTable(s, today, 7);
    expect(rows.map((r) => r.m.name)).toEqual(["Asha", "Ravi"]);
    expect(rows[1].sum.activeDays).toBe(1);
    expect(rows[1].streak).toBe(1);
  });
});
