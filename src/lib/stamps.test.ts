import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, mergeFamily, type FamilyState } from "./family";
import { mergeShopping } from "./shopping";
import { mergeStamps, stampChanges } from "./stamps";

const T0 = Date.parse("2026-12-17T08:00:00Z") / 1000;
const iso = (sec: number) => new Date(sec * 1000).toISOString();
const TODAY = new Date("2026-12-17T12:00:00Z");
const D = "2026-12-17";

/** One change on a phone, exactly as updateFamily applies it (stamps + savedAt). */
function change(s: FamilyState, fn: (s: FamilyState) => FamilyState, at: number): FamilyState {
  const next = fn(s);
  const stamps = stampChanges(s, next, at);
  return { ...next, savedAt: iso(at), ...(stamps ? { stamps } : {}) };
}
const sync = (phone: FamilyState, cloud: FamilyState) => mergeFamily(phone, cloud, TODAY);

function family(): FamilyState {
  const mum = { ...blankMember("self", D), id: "mum", name: "Mum" };
  const dad = { ...blankMember("spouse", D), id: "dad", name: "Dad" };
  return { ...defaultFamily(), members: [mum, dad], activeId: "mum", savedAt: iso(T0 - 100) };
}
const tick = (task: string, n: number, mid = "mum") => (s: FamilyState): FamilyState => ({
  ...s,
  logs: { ...s.logs, [D]: { ...s.logs[D], [mid]: { ...s.logs[D]?.[mid], [task]: n } } },
});

describe("sync keeps the newest change per item", () => {
  it("an untick or a lower count is not reverted by the cloud's higher number", () => {
    let phone = change(family(), tick("water", 8), T0);
    let cloud = sync(phone, family());
    phone = change(cloud, tick("water", 6), T0 + 60);
    cloud = sync(phone, cloud);
    expect(cloud.logs[D].mum.water).toBe(6);
    phone = change(cloud, tick("walk", 0), T0 + 120);
    expect(sync(phone, cloud).logs[D].mum.walk).toBe(0);
  });

  it("two phones ticking different things both keep their ticks", () => {
    const base = family();
    const a = change(base, tick("water", 3), T0);
    const b = change(base, tick("walk", 1, "dad"), T0 + 5);
    const merged = sync(a, sync(b, base));
    expect(merged.logs[D].mum.water).toBe(3);
    expect(merged.logs[D].dad.walk).toBe(1);
  });

  it("a stale profile on another phone does not wipe a newer profile edit", () => {
    const base = family();
    // Mum adds Dad's medicine at 10:00 and syncs.
    const mumPhone = change(base, (s) => ({ ...s, members: s.members.map((m) => (m.id === "dad" ? { ...m, meds: [{ id: "bp", name: "Amlodipine", times: ["09:00"], food: "any" }] } : m)) }) as FamilyState, T0);
    const cloud = sync(mumPhone, base);
    // Dad's phone still has the old copy and ticks water at 10:01: its copy is saved later.
    const dadPhone = change(base, tick("water", 1, "dad"), T0 + 60);
    const after = sync(dadPhone, cloud);
    expect(after.members.find((m) => m.id === "dad")?.meds?.[0]?.name).toBe("Amlodipine");
    expect(after.logs[D].dad.water).toBe(1);
  });

  it("deleted weigh-ins, growth entries and reminders stay deleted", () => {
    const base = change(family(), (s) => ({
      ...s,
      weights: { mum: [{ date: "2026-12-01", kg: 60 }, { date: "2026-12-10", kg: 59 }] },
      growth: { dad: [{ date: "2026-12-01", cm: 170 }] },
      reminders: [...s.reminders, { id: "x", time: "07:00", label: "Yoga", memberId: null, enabled: true }],
    }), T0);
    const cloud = sync(base, family());
    // One phone deletes them; another phone, saved later, still has them.
    const deleter = change(cloud, (s) => ({ ...s, weights: { mum: [s.weights.mum[1]] }, growth: {}, reminders: s.reminders.filter((r) => r.id !== "x") }), T0 + 60);
    const stale = change(cloud, tick("water", 2), T0 + 120);
    const merged = sync(stale, sync(deleter, cloud));
    expect(merged.weights.mum.map((w) => w.date)).toEqual(["2026-12-10"]);
    expect(merged.growth?.dad).toBeUndefined();
    expect(merged.reminders.some((r) => r.id === "x")).toBe(false);
    expect(merged.logs[D].mum.water).toBe(2);
  });

  it("an edit wins over an older deletion", () => {
    const base = change(family(), (s) => ({ ...s, weights: { mum: [{ date: "2026-12-01", kg: 60 }] } }), T0);
    const del = change(base, (s) => ({ ...s, weights: {} }), T0 + 10);
    const edit = change(base, (s) => ({ ...s, weights: { mum: [{ date: "2026-12-01", kg: 61 }] } }), T0 + 20);
    expect(sync(del, edit).weights.mum[0].kg).toBe(61);
    expect(sync(edit, del).weights.mum[0].kg).toBe(61);
  });

  it("data from before stamps keeps the old rules", () => {
    const a = { ...family(), logs: { [D]: { mum: { water: 5 } } }, savedAt: iso(T0) };
    const b = { ...family(), logs: { [D]: { mum: { water: 7 } } }, savedAt: iso(T0 + 1) };
    expect(sync(a, b).logs[D].mum.water).toBe(7);
    expect(sync(b, a).logs[D].mum.water).toBe(7);
  });

  it("merging is the same whichever side is local", () => {
    const base = family();
    const a = change(base, tick("water", 4), T0 + 30);
    const b = change(change(base, tick("water", 9), T0), tick("walk", 1), T0 + 40);
    const x = sync(a, b);
    const y = sync(b, a);
    expect(x.logs).toEqual(y.logs);
    expect(x.logs[D].mum.water).toBe(4);
  });
});

describe("stamp housekeeping", () => {
  it("drops tick stamps older than 60 days but keeps the rest", () => {
    const s = mergeStamps({ l: { "2026-09-01": { mum: { water: 1 } }, [D]: { mum: { water: 2 } } }, k: { "m:mum": 5 } }, { k: { "m:mum": 9 } }, TODAY);
    expect(s).toEqual({ l: { [D]: { mum: { water: 2 } } }, k: { "m:mum": 9 } });
  });
  it("only stamps what changed", () => {
    const base = family();
    const next = tick("water", 1)(base);
    expect(stampChanges(base, next, 42)).toEqual({ l: { [D]: { mum: { water: 42 } } } });
    expect(stampChanges(base, base, 42)).toBeUndefined();
  });
  it("remembers removed shopping items for a year", () => {
    const now = new Date("2026-12-17T00:00:00Z");
    const gone = { id: "a", name: "Atta", cat: "grains" as const, done: false, at: "2026-10-01T00:00:00Z", gone: true };
    const back = { ...gone, gone: undefined, at: "2026-09-01T00:00:00Z" };
    expect(mergeShopping([gone], [back], now)?.[0].gone).toBe(true);
  });
});
