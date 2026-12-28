import { describe, expect, it } from "vitest";
import * as f from "./family";
import { addDays } from "./calculators";
import { addFood } from "./diary";
import { ageBand, buckets, computeStats, pgIso, statsCsv, type FamilyRow } from "./adminStats";
import { cleanConfig, DEFAULT_CONFIG, liveAnnouncement, publicConfig } from "./appConfig";

const today = "2026-12-16";
const member = (id: string, over: Partial<f.Member> = {}): f.Member => ({
  ...f.blankMember("self", today),
  id,
  name: `Person ${id}`,
  sex: "female",
  birthYear: 1990,
  heightCm: 160,
  weightKg: 60,
  ...over,
});
const tickAll = (s: f.FamilyState, m: f.Member, date: string) => {
  s.logs[date] = { ...(s.logs[date] ?? {}), [m.id]: Object.fromEntries(f.dailyTasks(m, date).map((t) => [t.id, t.target])) };
};
function family(id: string, created: string, members: f.Member[], activeDays: string[] = []): FamilyRow {
  const data: f.FamilyState = { ...f.defaultFamily(), members, activeId: members[0]?.id ?? null };
  for (const d of activeDays) for (const m of members) tickAll(data, m, d);
  return { userId: id, data, createdAt: `${created}T10:00:00Z`, updatedAt: `${today}T10:00:00Z` };
}
const base = { today, minGroup: 3, userCreated: [], langs: [], shared: 0, invites: 0, pushSubs: 0, feedback: [] };

describe("admin stats", () => {
  it("counts totals, sign-ups and active families", () => {
    const fams = [
      family("a", addDays(today, -40), [member("a1"), member("a2")], [today, addDays(today, -3)]),
      family("b", addDays(today, -2), [member("b1")], [addDays(today, -20)]),
      family("c", today, [member("c1")]),
    ];
    const s = computeStats({ ...base, families: fams, userCreated: [`${today}T09:00:00Z`, `${addDays(today, -1)}T09:00:00Z`] });
    expect(s.totals).toMatchObject({ users: 2, families: 3, members: 4, avgMembers: 1.3 });
    expect(s.signups.at(-1)).toEqual({ date: today, value: 1 });
    expect(s.signups).toHaveLength(30);
    expect(s.active).toEqual({ today: 1, week: 1, month: 2 });
    expect(s.activeSeries.at(-1)!.value).toBe(1);
  });

  it("works out day-1, 7 and 30 retention from first activity after joining", () => {
    const fams = [
      family("a", addDays(today, -40), [member("a1")], [today]),
      family("b", addDays(today, -40), [member("b1")], [addDays(today, -39)]),
      family("c", addDays(today, -3), [member("c1")], [today]),
    ];
    const r = computeStats({ ...base, families: fams }).retention;
    expect(r[0]).toMatchObject({ day: 1, eligible: 3, kept: 3 });
    expect(r[1]).toMatchObject({ day: 7, eligible: 2, kept: 1, rate: 0.5 });
    expect(r[2]).toMatchObject({ day: 30, eligible: 2, kept: 1 });
  });

  it("hides audience groups smaller than the minimum", () => {
    const fams = [family("a", today, [member("a1"), member("a2"), member("a3"), member("a4", { sex: "male" })])];
    const sex = computeStats({ ...base, families: fams }).audience.sex;
    expect(sex).toEqual([
      { label: "Female", n: 3 },
      { label: "Male", n: null },
    ]);
    expect(buckets(new Map([["x", 2]]), 3)).toEqual([{ label: "x", n: null }]);
    expect(ageBand(4)).toBe("Under 5");
    expect(ageBand(36)).toBe("30–44");
  });

  it("hides combined health outcomes until enough members log", () => {
    const one = computeStats({ ...base, families: [family("a", today, [member("a1")], [today])] });
    expect(one.outcomes.shown).toBe(false);
    expect(one.outcomes.tasksPct).toBeNull();
    const many = computeStats({ ...base, families: [family("a", today, [member("a1"), member("a2"), member("a3")], [today])] });
    expect(many.outcomes.shown).toBe(true);
    expect(many.outcomes.tasksPct).toBe(1);
  });

  it("counts feature use", () => {
    const fam = family("a", today, [member("a1", { meds: [{ id: "m", name: "X", times: ["09:00"] }] })], [today]);
    fam.data.diary = addFood(fam.data.diary, today, "a1", "masoor-dal", "protein");
    const s = computeStats({ ...base, families: [fam] });
    const by = Object.fromEntries(s.features.map((x) => [x.key, x.n]));
    expect(by).toMatchObject({ checklist: 1, meals: 1, meds: 1, steps: 0, multi: 0 });
  });

  it("exports summary CSV without names", () => {
    const s = computeStats({ ...base, families: [family("a", today, [member("a1")], [today])] });
    const csv = statsCsv(s);
    expect(csv.split("\n")[0]).toBe("section,metric,value");
    expect(csv).not.toContain("Person a1");
    expect(csv).toContain("<3");
  });
});

describe("app config", () => {
  it("cleans unknown and unsafe values", () => {
    expect(cleanConfig(null)).toEqual(DEFAULT_CONFIG);
    const c = cleanConfig({
      announcement: { text: "  New  Hindi   recipes ", tone: "warn", until: "2026-12-31", link: "javascript:alert(1)" },
      off: ["kitchen", "nope", "kitchen"],
      defaultNudge: "coach",
      minGroup: 1,
    });
    expect(c.announcement).toEqual({ text: "New Hindi recipes", tone: "warn", until: "2026-12-31" });
    expect(c.off).toEqual(["kitchen"]);
    expect(c.defaultNudge).toBe("coach");
    expect(c.minGroup).toBe(3);
    expect(cleanConfig({ announcement: { text: "x", link: "/kitchen" } }).announcement?.link).toBe("/kitchen");
  });

  it("stops the announcement after its date and keeps admin fields private", () => {
    const c = cleanConfig({ announcement: { text: "Hi", until: "2026-12-10" }, minGroup: 20 });
    expect(liveAnnouncement(c, today)).toBeNull();
    expect(liveAnnouncement(c, "2026-12-10")).not.toBeNull();
    expect("minGroup" in publicConfig(c)).toBe(false);
  });
});

describe("pgIso", () => {
  it("reads every timestamp shape Postgres sends", () => {
    expect(pgIso("2026-12-16 10:00:00.123456+00")).toBe("2026-12-16T10:00:00.123Z");
    expect(pgIso("2026-12-16 15:30:00+05:30")).toBe("2026-12-16T10:00:00.000Z");
    expect(pgIso("2026-12-16 15:30:00+0530")).toBe("2026-12-16T10:00:00.000Z");
    expect(pgIso("2026-12-16T10:00:00Z")).toBe("2026-12-16T10:00:00.000Z");
    expect(pgIso("2026-12-16 10:00:00")).toBe("2026-12-16T10:00:00.000Z");
    expect(pgIso(new Date("2026-12-16T10:00:00Z"))).toBe("2026-12-16T10:00:00.000Z");
    expect(pgIso("nonsense")).toBeNull();
    expect(pgIso(null)).toBeNull();
  });

  it("compares this week with last week and flags what needs attention", () => {
    const fams = [
      family("a", addDays(today, -2), [member("a1")], [addDays(today, -1)]),
      family("b", addDays(today, -3), [member("b1")]),
      family("c", addDays(today, -9), [member("c1")], [addDays(today, -9), addDays(today, -8)]),
    ];
    const w = computeStats({
      ...base,
      families: fams,
      pushCreated: [`${today}T08:00:00Z`],
      feedback: [{ kind: "crash", message: "x", page: "/today", lang: "en", createdAt: `${today}T08:00:00Z` }],
    }).weekly;
    const row = (k: string) => w.rows.find((r) => r.key === k)!;
    expect([row("new").now, row("new").before]).toEqual([2, 1]);
    expect([row("activated").now, row("activated").before]).toEqual([1, 1]);
    expect([row("active").now, row("active").before]).toEqual([1, 1]);
    expect(row("phones").now).toBe(1);
    expect(row("crashes").now).toBe(1);
    expect(w.activationRate).toBe(0.5);
    expect(w.tips.some((t) => t.includes("crash"))).toBe(true);
  });
});
