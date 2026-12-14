import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, type FamilyState } from "./family";
import { cleanRemind, remindOptions, safeRemindUrl } from "./remind";

const d = "2026-12-14";
const m = { ...blankMember("father", d, 0), id: "p", name: "Ravi Kumar", birthYear: 1968, createdAt: "2026-12-01", conditions: ["bp" as const] };
const fam = (extra: Partial<FamilyState> = {}): FamilyState => ({ ...defaultFamily(), members: [m], ...extra });

describe("remindOptions", () => {
  it("offers what is still left today", () => {
    const kinds = remindOptions(fam(), m, d, 16).map((o) => o.kind);
    expect(kinds).toEqual(["water", "meals", "meds", "sleep", "move", "tasks"]);
    const water = remindOptions(fam(), m, d, 16)[0];
    expect(water.vars.name).toBe("Ravi");
    expect(Number(water.vars.n)).toBeGreaterThan(0);
  });
  it("drops what is already done", () => {
    const s = fam({
      logs: { [d]: { p: { water: 20, meds: 1, steps: 1, stretch: 1, workout: 1 } } },
      habits: { [d]: { p: { bed: "22:30", wake: "06:00", meals: { breakfast: "08:00", lunch: "13:30" }, at: "x" } } },
    } as Partial<FamilyState>);
    const kinds = remindOptions(s, m, d, 16).map((o) => o.kind);
    expect(kinds).not.toContain("water");
    expect(kinds).not.toContain("meds");
    expect(kinds).not.toContain("sleep");
    expect(kinds).not.toContain("meals");
    expect(kinds).not.toContain("move");
    expect(kinds).toContain("tasks");
  });
  it("lists up to three pending tasks", () => {
    const t = remindOptions(fam(), m, d, 9).find((o) => o.kind === "tasks")!;
    expect(t.titles!.length).toBe(3);
    expect(String(t.vars.list)).toMatch(/…$/);
  });
});

describe("cleaning", () => {
  it("trims, flattens and caps the text", () => {
    expect(cleanRemind("  hi\n\nthere  ")).toBe("hi there");
    expect(cleanRemind("x".repeat(500))).toHaveLength(200);
    expect(cleanRemind(5)).toBe("");
  });
  it("only allows in-app links", () => {
    expect(safeRemindUrl("/checkin?q=meals")).toBe("/checkin?q=meals");
    expect(safeRemindUrl("/today#ms-title")).toBe("/today#ms-title");
    expect(safeRemindUrl("https://evil.example")).toBe("/today");
    expect(safeRemindUrl("//evil.example")).toBe("/today");
  });
});
