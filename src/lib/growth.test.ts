import { describe, expect, it } from "vitest";
import { ageMonths, curveValue, growthNote, mergeGrowth, percentile, zScore } from "./growth";

describe("WHO growth", () => {
  it("matches published reference examples", () => {
    // Girl, 1 year (365 days): 9 kg, 74 cm → z ≈ 0.05 and 0.0 (WHO anthro).
    const mo = 365 / 30.4375;
    expect(zScore("wfa", "female", mo, 9)!).toBeCloseTo(0.05, 1);
    expect(zScore("hfa", "female", mo, 74)!).toBeCloseTo(0, 1);
    // Girl, 279 days, 8.9 kg → z 0.599, 72.5th percentile.
    const z = zScore("wfa", "female", 279 / 30.4375, 8.9)!;
    expect(z).toBeCloseTo(0.6, 1);
    expect(percentile(z)).toBeCloseTo(72.5, 0);
  });
  it("uses the 2007 reference after 5 years", () => {
    // Boy at 61 months: median height 110.2647 cm → z 0.
    expect(zScore("hfa", "male", 61, 110.2647)!).toBeCloseTo(0, 3);
    expect(curveValue("bfa", "male", 61, 0)!).toBeCloseTo(15.2641, 3);
    expect(zScore("wfa", "male", 121, 30)).toBeNull(); // weight-for-age ends at 10 years
  });
  it("applies the restricted method beyond 3 SD for weight", () => {
    const sd3 = curveValue("wfa", "male", 24, 3)!;
    const sd2 = curveValue("wfa", "male", 24, 2)!;
    expect(zScore("wfa", "male", 24, sd3 + (sd3 - sd2))!).toBeCloseTo(4, 5);
  });
  it("explains results in plain words", () => {
    expect(growthNote("hfa", -2.5, 30).tone).toBe("doctor");
    expect(growthNote("bfa", 1.5, 120).tone).toBe("watch");
    expect(growthNote("bfa", 0.2, 120).tone).toBe("ok");
    expect(percentile(0)).toBeCloseTo(50, 3);
    expect(percentile(-1.881)).toBeCloseTo(3, 0);
  });
  it("counts age in months and merges entries", () => {
    expect(ageMonths("2020-01-01", "2021-01-01")).toBeCloseTo(12, 0);
    const m = mergeGrowth({ a: [{ date: "2026-01-01", cm: 100 }] }, { a: [{ date: "2026-01-01", kg: 15 }, { date: "2025-06-01", cm: 96 }] }, new Set(["a"]));
    expect(m!.a).toEqual([{ date: "2025-06-01", cm: 96 }, { date: "2026-01-01", kg: 15, cm: 100 }]);
  });
});
