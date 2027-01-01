import { describe, expect, it } from "vitest";
import { defaultFamily, type FamilyState } from "./family";
import { shows, dayOfUse } from "./firstWeek";

const fam = (created: string, logged = 0): FamilyState => ({
  ...defaultFamily(),
  members: [{ id: "a", name: "Asha", createdAt: created } as FamilyState["members"][number]],
  logs: Object.fromEntries(Array.from({ length: logged }, (_, i) => [`2026-12-${String(i + 10).padStart(2, "0")}`, {}])),
});

describe("first-week home", () => {
  it("starts with the basics and adds cards through the week", () => {
    expect(dayOfUse(fam("2026-12-25"), "2026-12-25", false)).toBe(1);
    expect(shows(1, "food")).toBe(false);
    expect(shows(3, "food")).toBe(true);
    expect(shows(3, "insights")).toBe(false);
    expect(shows(5, "challenge")).toBe(true);
  });
  it("shows everything after a week, after five logged days, or when asked", () => {
    expect(dayOfUse(fam("2026-12-10"), "2026-12-25", false)).toBeNull();
    expect(dayOfUse(fam("2026-12-24", 5), "2026-12-25", false)).toBeNull();
    expect(dayOfUse(fam("2026-12-25"), "2026-12-25", true)).toBeNull();
    expect(shows(null, "tea")).toBe(true);
  });
});
