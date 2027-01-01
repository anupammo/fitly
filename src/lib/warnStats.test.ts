import { describe, expect, it } from "vitest";
import { warnReview } from "./warnStats";

const today = "2027-01-31";
describe("warning review", () => {
  it("compares the last 30 days with the 30 before and flags heavy snoozing", () => {
    const r = warnReview(
      [
        { day: "2027-01-30", kind: "shown", n: 40 },
        { day: "2027-01-30", kind: "snoozed", n: 25 },
        { day: "2027-01-29", kind: "acted", n: 10 },
        { day: "2026-12-20", kind: "shown", n: 40 },
        { day: "2026-12-20", kind: "snoozed", n: 8 },
        { day: "2026-11-01", kind: "shown", n: 999 },
      ],
      today,
    );
    expect(r.shown).toEqual({ now: 40, before: 40 });
    expect(r.snoozeRate.now).toBeCloseTo(0.625);
    expect(r.snoozeRate.before).toBeCloseTo(0.2);
    expect(r.actRate.now).toBeCloseTo(0.25);
    expect(r.tips.length).toBe(2);
  });
  it("says so when nothing is counted", () => {
    expect(warnReview([], today).tips).toEqual(["No warnings counted yet."]);
  });
});
