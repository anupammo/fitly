// Interim safety rules for babies and pregnancy (docs/handoff/23-clinical-review-pack.md).
import { describe, expect, it } from "vitest";
import { ageMonths, analyze, blankMember, dailyTasks, defaultFamily, isBaby, targets, type Member } from "./family";
import { lifestyleRisks } from "./risks";

const today = "2027-01-15";
const baby = (birthDate: string): Member => ({ ...blankMember("daughter", today), birthYear: Number(birthDate.slice(0, 4)), birthDate });

describe("babies under 2", () => {
  it("works out age in months from the birth date", () => {
    expect(ageMonths(baby("2026-07-16"), today)).toBe(5);
    expect(ageMonths(baby("2025-01-15"), today)).toBe(24);
    expect(isBaby(baby("2025-01-16"), today)).toBe(true);
    expect(isBaby(baby("2025-01-15"), today)).toBe(false);
  });
  it("gets no water, play, food-serving or screen targets, and longer sleep", () => {
    const ids = dailyTasks(baby("2026-07-16"), today).map((t) => t.id);
    expect(ids).toEqual(["feeds", "floorplay", "sleep"]);
    expect(targets(baby("2026-07-16"), today).water).toBe(0);
    expect(targets(baby("2026-07-16"), today).sleep).toEqual([12, 16]);
    expect(targets(baby("2025-09-01"), today).sleep).toEqual([11, 14]);
  });
  it("scores a baby on sleep only, with no focus on play, water or food", () => {
    const m = baby("2026-07-16");
    const a = analyze({ ...defaultFamily(), members: [m], activeId: m.id }, m, today);
    expect(a.parts.map((p) => p.key)).toEqual(["sleep"]);
    expect(Number.isFinite(a.score)).toBe(true);
    expect(a.focus.map((f) => f.key)).not.toContain("activity");
  });
  it("leaves a 2-year-old on the children's checklist", () => {
    expect(dailyTasks(baby("2024-12-01"), today).map((t) => t.id)).toContain("water");
  });
});

describe("pregnancy", () => {
  it("never shows weight-loss risk cards", () => {
    const m: Member = { ...blankMember("self", today), sex: "female", heightCm: 155, weightKg: 75, waistCm: 95, conditions: ["pregnant"] };
    const s = { ...defaultFamily(), members: [m], activeId: m.id };
    const ids = lifestyleRisks(s, m, today).risks.map((r) => r.id);
    expect(ids).not.toContain("bmi");
    expect(ids).not.toContain("waist");
    const notPregnant = { ...m, conditions: [] };
    expect(lifestyleRisks({ ...s, members: [notPregnant] }, notPregnant, today).risks.map((r) => r.id)).toContain("bmi");
  });
});
