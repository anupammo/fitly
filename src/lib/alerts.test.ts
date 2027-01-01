import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily } from "./family";
import { cleanPrefs, DEFAULT_ALERTS, followUps, inQuiet, shows, warnings } from "./alerts";
import { pickNudge, NUDGE_TEXT, type Snap } from "./nudges";

const d = "2026-12-13";
const m = { ...blankMember("self", d, 0), id: "a", name: "Asha", birthYear: 1985, createdAt: "2026-12-01", conditions: ["bp" as const] };
const at = (hh: number, mm = 0) => new Date(2026, 11, 13, hh, mm);
const fam = (v: Record<string, number> = {}, y: Record<string, number> = {}) => ({ ...defaultFamily(), members: [m], logs: { [d]: { a: v }, "2026-12-12": { a: y } } });

describe("warnings", () => {
  it("warns about water when behind for the time of day", () => {
    expect(warnings(fam({ water: 1 }), m, at(16)).map((w) => w.task)).toContain("water");
    expect(warnings(fam({ water: 6 }), m, at(16)).map((w) => w.task)).not.toContain("water");
    expect(warnings(fam({ water: 0 }), m, at(8))).toEqual([]);
  });
  it("warns about medicines, movement and fruit in the evening, and escalates a second missed day", () => {
    const w = warnings(fam({ water: 9 }, {}), m, at(21));
    const ids = w.map((x) => x.task);
    expect(ids).toEqual(expect.arrayContaining(["meds", "steps", "fruitveg"]));
    expect(w.find((x) => x.task === "meds")!.again).toBe(true);
    expect(w.find((x) => x.task === "meds")!.severity).toBe(2);
  });
  it("gentle only shows the serious ones", () => {
    expect(shows("gentle", { task: "x", text: "", vars: {}, severity: 1 })).toBe(false);
    expect(shows("firm", { task: "x", text: "", vars: {}, severity: 1 })).toBe(true);
  });
});

describe("settings", () => {
  it("cleans bad values and handles quiet hours over midnight", () => {
    expect(cleanPrefs({ level: "loud", quietFrom: "25:00" })).toEqual(DEFAULT_ALERTS);
    expect(inQuiet(DEFAULT_ALERTS, at(23))).toBe(true);
    expect(inQuiet(DEFAULT_ALERTS, at(6, 30))).toBe(true);
    expect(inQuiet(DEFAULT_ALERTS, at(12))).toBe(false);
  });
  it("adds follow-up notifications at firm and strict levels; lunch and dinner at every level", () => {
    expect(followUps({ ...DEFAULT_ALERTS, level: "gentle" }, m).map((r) => r.id)).toEqual(["w-lunch", "w-dinner", "w-morning", "w-steps"]);
    const firm = followUps(DEFAULT_ALERTS, m).map((r) => r.id);
    const strict = followUps({ ...DEFAULT_ALERTS, level: "strict" }, m).map((r) => r.id);
    expect(firm).toContain("w-water");
    expect(strict).toEqual(expect.arrayContaining(["w-water2", "w-meds", "w-bed"]));
    for (const r of followUps({ ...DEFAULT_ALERTS, level: "strict" }, m)) expect(r.url).toMatch(/^\/[a-z?=&/-]*$/);
  });
});

describe("follow-up text", () => {
  const snap: Snap = { date: d, name: "Asha", streak: 2, water: 2, waterGoal: 10, done: 3, total: 8, moved: false, sport: "", badge: "", badgeDetail: "", fv: 1, fvGoal: 5, meds: false, t: NUDGE_TEXT };
  it("warns when behind and is calm when on track", () => {
    expect(pickNudge("w-water", snap, at(17))).toMatch(/^⚠️/);
    expect(pickNudge("w-water", { ...snap, water: 9 }, at(17))).toMatch(/^✅/);
    expect(pickNudge("w-move", snap, at(19))).toMatch(/^⚠️/);
    expect(pickNudge("w-meds", { ...snap, meds: true }, at(11))).toMatch(/^✅/);
    expect(pickNudge("w-fruit", snap, at(20))).toContain("1 of 5");
  });
});

describe("a brand-new profile", () => {
  it("is not told it missed yesterday", () => {
    const fresh = { ...m, createdAt: d };
    const w = warnings({ ...fam({ water: 9 }), members: [fresh] }, fresh, at(21));
    expect(w.some((x) => x.again)).toBe(false);
  });
});
