import { describe, expect, it } from "vitest";
import * as f from "./family";
import { buildSnap, nudgeActions, pickNudge, SMART, type Snap } from "./nudges";
import { matchState, regionLang, regionTips } from "./regions";

const snap = (over: Partial<Snap> = {}): Snap => ({
  date: "2026-12-11", name: "Asha", streak: 5, water: 2, waterGoal: 8, done: 0, total: 6, moved: false, sport: "", badge: "", badgeDetail: "",
  t: Object.fromEntries(Object.entries({
    morning: ["M {name}"], "morning.streak": ["MS {streak}"], "water.low": ["WL {c}/{g} {left}"], "water.ok": ["WO {c}"], "water.done": ["WD"],
    lunch: ["L1", "L2"], snack: ["S"], dinner: ["D"], "evening.risk": ["ER {streak}"], "evening.start": ["ES"], "evening.done": ["ED {done}/{total}"],
    "evening.badge": ["EB {badge} {detail}"], move: ["MV"], "move.sport": ["MSP {sport}"], "move.done": ["MD"], "act.water": ["+1"], "act.done": ["ok"],
  })),
  ...over,
});
const at = (h: number, m = 0) => new Date(2026, 11, 11, h, m);

describe("smart reminder text", () => {
  it("follows today's water against the time of day", () => {
    expect(pickNudge("n-water-am", snap({ water: 1 }), at(15))).toBe("WL 1/8 7");
    expect(pickNudge("n-water-am", snap({ water: 5 }), at(12))).toBe("WO 5");
    expect(pickNudge("n-water-pm", snap({ water: 8 }), at(15))).toBe("WD");
  });
  it("treats yesterday's snapshot as an empty day", () => {
    expect(pickNudge("n-water-am", snap({ date: "2026-12-10", water: 8 }), at(10, 30))).toMatch(/^WL 0\/8/);
    expect(pickNudge("n-streak", snap({ date: "2026-12-10", done: 6 }), at(21, 30))).toBe("ER 5");
  });
  it("guards the streak at night and dangles the next badge", () => {
    expect(pickNudge("n-streak", snap(), at(21, 30))).toBe("ER 5");
    expect(pickNudge("n-streak", snap({ streak: 0 }), at(21, 30))).toBe("ES");
    expect(pickNudge("n-streak", snap({ done: 4 }), at(21, 30))).toBe("ED 4/6");
    expect(pickNudge("n-streak", snap({ done: 4, badge: "On fire", badgeDetail: "3-day streak" }), at(21, 30))).toBe("EB On fire 3-day streak");
  });
  it("greets in the morning and asks about workouts by sport", () => {
    expect(pickNudge("q-sleep", snap(), at(7))).toBe("MS 5");
    expect(pickNudge("q-sleep", snap({ streak: 0 }), at(7))).toBe("M Asha");
    expect(pickNudge("q-move", snap({ sport: "Badminton" }), at(19))).toBe("MSP Badminton");
    expect(pickNudge("q-move", snap({ moved: true }), at(19))).toBe("MD");
  });
  it("keeps stored text for other reminders, edited ones and without a snapshot", () => {
    expect(pickNudge("r-sleep", snap(), at(22))).toBeNull();
    expect(pickNudge("n-lunch-own", snap(), at(13))).toBeNull();
    expect(pickNudge("n-lunch", null, at(13))).toBeNull();
    expect(["L1", "L2"]).toContain(pickNudge("n-lunch", snap(), at(13)));
  });
  it("still works as a standalone function, the way the service worker loads it", () => {
    const standalone = new Function(`return (${pickNudge.toString()})`)() as typeof pickNudge;
    expect(standalone("n-streak", snap(), at(21, 30))).toBe("ER 5");
    const acts = new Function(`return (${nudgeActions.toString()})`)() as typeof nudgeActions;
    expect(acts("n-water-am", snap())).toEqual([{ action: "/today?add=water", title: "+1" }]);
  });
  it("builds a snapshot from the family", () => {
    const m = { ...f.blankMember("self", f.localIso()), id: "a", name: "Asha Rao", routine: { ...f.defaultRoutine("adult"), sports: ["walking" as const, "badminton" as const], days: 3 } };
    const s = { ...f.defaultFamily(), members: [m], logs: { [f.localIso()]: { a: { water: 3 } } } };
    const sn = buildSnap(s, (x) => x)!;
    expect(sn).toMatchObject({ name: "Asha", water: 3, sport: "Badminton" });
    expect(sn.waterGoal).toBeGreaterThan(5);
  });
});

describe("notification levels and the day plan", () => {
  it("new families get the day plan on Balanced", () => {
    const s = f.defaultFamily();
    const on = s.reminders.filter((r) => r.enabled).map((r) => r.id);
    expect(s.nudgeLevel).toBe("balanced");
    expect(on).toEqual(expect.arrayContaining(["q-sleep", "q-tip", "q-move", "n-streak", "n-water-am", "n-lunch"]));
    expect(on).not.toContain("n-dinner");
    expect(on.length).toBeLessThanOrEqual(10);
    for (const id of on) if (id.startsWith("n-")) expect(SMART.has(id)).toBe(true);
  });
  it("levels switch tiered reminders only", () => {
    const s = f.defaultFamily();
    const light = f.applyNudgeLevel(s.reminders, "light").filter((r) => r.enabled).map((r) => r.id);
    const coach = f.applyNudgeLevel(s.reminders, "coach").filter((r) => r.enabled).map((r) => r.id);
    expect(light.sort()).toEqual(["n-streak", "q-meals", "q-move", "q-sleep", "q-tip"]);
    expect(coach).toEqual(expect.arrayContaining(["n-dinner", "n-snack", "q-work", "r-breakfast"]));
    expect(coach).not.toContain("r-sleep");
  });
  it("older families get the day plan once and lose only untouched fixed reminders", () => {
    const old = { version: 1, members: [], activeId: null, logs: {}, weights: {}, checkins: true, reminders: [
      { id: "r-water-1", time: "09:00", label: "Water break: drink a glass", memberId: null, enabled: true },
      { id: "r-water-2", time: "11:30", label: "Drink coconut water", memberId: null, enabled: true },
      { id: "r-checkin", time: "21:00", label: "Tick off today's checklist", memberId: null, enabled: true },
      { id: "med", time: "08:00", label: "Thyroid tablet", memberId: null, enabled: true },
    ] };
    const s = f.parseFamily(JSON.stringify(old));
    const ids = s.reminders.map((r) => r.id);
    expect(ids).not.toContain("r-water-1");
    expect(ids).not.toContain("r-checkin");
    expect(ids).toEqual(expect.arrayContaining(["r-water-2", "med", "n-streak", "n-water-am"]));
    expect(s.nudges).toBe(true);
    expect(f.parseFamily(JSON.stringify(s)).reminders.length).toBe(s.reminders.length);
  });
  it("sync keeps the level, region and share count", () => {
    const a = { ...f.defaultFamily(), savedAt: "2026-12-11T10:00:00Z", region: { country: "India", state: "West Bengal" }, shares: 2 };
    const b = { ...f.defaultFamily(), savedAt: "2026-12-11T11:00:00Z", nudgeLevel: "coach" as const };
    const m = f.mergeFamily(a, b);
    expect(m).toMatchObject({ nudgeLevel: "coach", region: { state: "West Bengal" }, shares: 2, nudges: true });
  });
  it("sharing earns a badge", () => {
    const s = { ...f.defaultFamily(), shares: 1 };
    expect(f.badges(s, "2026-12-11").find((b) => b.id === "share")?.earned).toBe(true);
  });
});

describe("regions", () => {
  it("matches state names from a location lookup", () => {
    expect(matchState("National Capital Territory of Delhi")).toBe("Delhi");
    expect(matchState("West Bengal")).toBe("West Bengal");
    expect(matchState("Orissa")).toBe("Odisha");
    expect(matchState("Atlantis")).toBeUndefined();
  });
  it("suggests the local language", () => {
    expect(regionLang({ country: "India", state: "West Bengal" })).toBe("bn");
    expect(regionLang({ country: "Bangladesh" })).toBe("bn");
    expect(regionLang({ country: "India", state: "Uttar Pradesh" })).toBe("hi");
    expect(regionLang({ country: "India", state: "Kerala" })).toBeNull();
  });
  it("gives seasonal, food and festival tips", () => {
    const bengalOct = regionTips({ country: "India", state: "West Bengal" }, 10);
    expect(bengalOct.some((x) => x.includes("Pujo"))).toBe(true);
    expect(bengalOct.some((x) => x.includes("Fish"))).toBe(true);
    expect(regionTips({ country: "India", state: "Rajasthan" }, 5).some((x) => x.startsWith("Summer heat"))).toBe(true);
    expect(regionTips({ country: "India", state: "Punjab" }, 1).some((x) => x.startsWith("Winter"))).toBe(true);
    expect(regionTips(undefined, 5)).toEqual([]);
  });
});
