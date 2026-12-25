import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, dueReminders, type FamilyState } from "./family";
import { addPlan, afterSession, cleanMedicine, dosesToday, extraReminders, isMissed, markDose, parseDoseReminder, planMinutes, planPhase, plansFor, setPlan, warmUp } from "./dayplan";
import { mergeDiary, removeEntry } from "./diary";
import { buildSchedule } from "./push";
import { nudgeActions } from "./nudges";
import { notifyIcon } from "./notifyIcon";

const d = "2026-12-14";
const at = (hhmm: string) => new Date(`${d}T${hhmm}:00`);
const med = cleanMedicine({ id: "med1", name: " Metformin ", dose: "500 mg", times: ["21:00", "08:00", "bad"], food: "after" })!;
const m = { ...blankMember("father", d, 0), id: "p", name: "Ravi", birthYear: 1968, createdAt: "2026-12-01", meds: [med] };
const fam = (extra: Partial<FamilyState> = {}): FamilyState => ({ ...defaultFamily(), members: [m], ...extra });

describe("activity plan", () => {
  it("adds sessions, sorts them, and a rest day replaces them", () => {
    let diary = addPlan(undefined, d, "p", "badminton", "18:30", "19:30");
    diary = addPlan(diary, d, "p", "yoga", "06:30", "07:00");
    expect(plansFor(diary, d, "p").map((x) => x.sport)).toEqual(["yoga", "badminton"]);
    const rest = addPlan(diary, d, "p", "rest", "00:00", "00:00");
    expect(plansFor(rest, d, "p").map((x) => x.sport)).toEqual(["rest"]);
  });
  it("knows the phase and length", () => {
    const p = { start: "18:30", end: "19:30" };
    expect(planMinutes(p)).toBe(60);
    expect(planMinutes({ start: "23:30", end: "00:15" })).toBe(45);
    expect(planPhase(p, at("17:00"))).toBe("later");
    expect(planPhase(p, at("18:10"))).toBe("soon");
    expect(planPhase(p, at("19:00"))).toBe("now");
    expect(planPhase(p, at("19:31"))).toBe("over");
  });
  it("gives sport-specific warm-up and cool-down", () => {
    expect(warmUp("badminton").join(" ")).toMatch(/Shadow swings/);
    expect(warmUp("gym").join(" ")).toMatch(/warm-up set/);
    const a = afterSession("gym", 60);
    expect(a.cool.join(" ")).toMatch(/muscle you trained/);
    expect(a.rest.join(" ")).toMatch(/48 hours/);
    expect(a.habits[0].vars?.n).toBe(2);
  });
  it("keeps plans and doses when syncing and when removing a food", () => {
    let diary = addPlan(undefined, d, "p", "gym", "07:00", "08:00", "2026-12-14T01:00:00Z");
    const id = plansFor(diary, d, "p")[0].id;
    const later = setPlan(diary, d, "p", id, { status: "done" }, "2026-12-14T03:00:00Z");
    diary = markDose(diary, d, "p", "med1@08:00", "taken");
    const merged = mergeDiary(diary, later, new Set(["p"]), d);
    expect(plansFor(merged, d, "p")[0].status).toBe("done");
    expect(merged?.[d]?.p?.doses?.length).toBe(1);
    expect(removeEntry(merged, d, "p", "nothing")[d].p.plans?.length).toBe(1);
  });
});

describe("medicines", () => {
  it("cleans input", () => {
    expect(med).toEqual({ id: "med1", name: "Metformin", dose: "500 mg", times: ["08:00", "21:00"], food: "after" });
    expect(cleanMedicine({ name: "x", times: [] })).toBeNull();
    expect(cleanMedicine({ name: "  ", times: ["08:00"] })).toBeNull();
  });
  it("lists today's doses with taken, skipped and missed", () => {
    let diary = markDose(undefined, d, "p", "med1@08:00", "taken");
    let doses = dosesToday(m, diary, d);
    expect(doses.map((x) => [x.time, x.status])).toEqual([["08:00", "taken"], ["21:00", undefined]]);
    expect(isMissed(doses[1], at("21:45"))).toBe(true);
    expect(isMissed(doses[1], at("21:10"))).toBe(false);
    diary = markDose(diary, d, "p", "med1@08:00", null);
    doses = dosesToday(m, diary, d);
    expect(doses[0].status).toBeUndefined();
  });
});

describe("reminders from medicines and the plan", () => {
  it("makes a reminder per dose, and warm-up and cool-down reminders for today only", () => {
    const diary = addPlan(undefined, d, "p", "badminton", "18:30", "19:30");
    const rs = extraReminders(fam({ diary }), d);
    expect(rs.filter((r) => r.id.startsWith("m-")).map((r) => r.time)).toEqual(["08:00", "21:00"]);
    expect(rs.find((r) => r.id === "m-med1-0800")?.label).toBe("Time for your medicine: Metformin 500 mg (after food)");
    const warm = rs.find((r) => r.id.startsWith("p-w-"))!;
    expect(warm.time).toBe("18:15");
    expect(warm.date).toBe(d);
    expect(dueReminders([warm], at("18:20"), new Set())).toHaveLength(1);
    expect(dueReminders([warm], new Date("2026-12-15T18:20:00"), new Set())).toHaveLength(0);
  });
  it("sends a one-day reminder on the right UTC date", () => {
    const [e] = buildSchedule([{ id: "p-c-x", time: "02:00", label: "x", memberId: null, enabled: true, date: d, url: "/today#plan" }], [], 330);
    expect(e.on).toBe("2026-12-13");
    expect(e.url).toBe("/today#plan");
  });
  it("offers a Taken button and the pill picture on dose notifications", () => {
    expect(parseDoseReminder("m-med1-0800")).toEqual({ medId: "med1", time: "08:00" });
    expect(parseDoseReminder("m-../x-0800")).toBeNull();
    expect(nudgeActions("m-med1-0800", null)[0].action).toBe("/today?took=m-med1-0800");
    expect(notifyIcon("m-bed123-0800")).toBe("/icons/notify/meds.png");
    expect(notifyIcon("p-w-glass1")).toBe("/icons/notify/move.png");
  });
});
