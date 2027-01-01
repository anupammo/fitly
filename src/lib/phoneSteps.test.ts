import { describe, expect, it } from "vitest";
import { appLink, parseHealthHash, stripHealthHash } from "./phoneSteps";

describe("Health Connect hand-off", () => {
  it("reads daily totals and drops bad or out-of-range days", () => {
    const p = parseHealthHash("#hc=ok&d=2026-12-17.5234~2026-12-16.8120~2026-12-18.10~2025-01-01.5~junk~2026-12-15.9999999", "2026-12-17", "t");
    expect(p).toEqual({ status: "ok", at: "t", days: { "2026-12-17": 5234, "2026-12-16": 8120 } });
  });
  it("knows the other states and ignores other hashes", () => {
    expect(parseHealthHash("#hc=denied", "2026-12-17")?.status).toBe("denied");
    expect(parseHealthHash("#hc=error", "2026-12-17")?.status).toBe("error");
    expect(parseHealthHash("#hc=weird", "2026-12-17")).toBeNull();
    expect(parseHealthHash("#steps", "2026-12-17")).toBeNull();
  });
  it("strips only its own keys", () => {
    expect(stripHealthHash("#hc=ok&d=2026-12-17.5")).toBe("");
    expect(stripHealthHash("#hc=ok&tab=2")).toBe("#tab=2");
    expect(stripHealthHash("#steps")).toBe("#steps");
  });
  it("keeps a day with 0 steps, so a deleted reading is cleared", () => {
    expect(parseHealthHash("#hc=ok&d=2026-12-16.0~2026-12-17.12", "2026-12-17", "t")?.days).toEqual({ "2026-12-16": 0, "2026-12-17": 12 });
  });
  it("app links bring the person back to the same page", () => {
    expect(appLink("fitly-health://sync", "/dashboard?tab=week")).toBe("fitly-health://sync?to=%2Fdashboard%3Ftab%3Dweek");
  });
});
