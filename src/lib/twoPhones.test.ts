// Two phones in one family, both offline for a while, then syncing through the cloud copy the way
// the app does: each edit is stamped like updateFamily, and each sync merges with mergeFamily.
import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, mergeFamily, type FamilyState } from "./family";
import { stampChanges } from "./stamps";

const T0 = Date.parse("2027-01-10T08:00:00Z");
const DAY = "2027-01-10";

function edit(s: FamilyState, at: number, fn: (s: FamilyState) => FamilyState): FamilyState {
  const next = fn(structuredClone(s));
  const stamps = stampChanges(s, next, Math.floor(at / 1000));
  return { ...next, savedAt: new Date(at).toISOString(), ...(stamps ? { stamps } : {}) };
}
const tick = (s: FamilyState, member: string, task: string, v: number) => {
  s.logs[DAY] = { ...(s.logs[DAY] ?? {}), [member]: { ...(s.logs[DAY]?.[member] ?? {}), [task]: v } };
  return s;
};
const sync = (phone: FamilyState, cloud: FamilyState) => {
  const merged = mergeFamily(phone, cloud, new Date(T0));
  return [merged, merged] as const; // [phone after sync, cloud after sync]
};

function start(): FamilyState {
  const s = defaultFamily();
  const asha = { ...blankMember("self", DAY), id: "asha", name: "Asha" };
  const ravi = { ...blankMember("spouse", DAY), id: "ravi", name: "Ravi" };
  const dadi = { ...blankMember("grandmother", DAY), id: "dadi", name: "Dadi" };
  return { ...s, members: [asha, ravi, dadi], activeId: "asha", savedAt: new Date(T0).toISOString() };
}

describe("two phones in one family", () => {
  it("keeps both phones' offline ticks, edits and deletions after syncing in either order", () => {
    let cloud = start();
    let a = structuredClone(cloud); // Asha's phone
    let b = structuredClone(cloud); // Ravi's phone

    // Offline: Asha ticks her water and renames Dadi; Ravi ticks his walk and adds their daughter.
    a = edit(a, T0 + 60_000, (s) => tick(s, "asha", "water", 6));
    a = edit(a, T0 + 120_000, (s) => ({ ...s, members: s.members.map((m) => (m.id === "dadi" ? { ...m, name: "Dadi Maa" } : m)) }));
    b = edit(b, T0 + 90_000, (s) => tick(s, "ravi", "walk", 1));
    b = edit(b, T0 + 150_000, (s) => ({ ...s, members: [...s.members, { ...blankMember("daughter", DAY), id: "mini", name: "Mini" }] }));

    // Ravi syncs first, then Asha, then Ravi again.
    [b, cloud] = sync(b, cloud);
    [a, cloud] = sync(a, cloud);
    [b, cloud] = sync(b, cloud);

    for (const s of [a, b, cloud]) {
      expect(s.logs[DAY]?.asha?.water).toBe(6);
      expect(s.logs[DAY]?.ravi?.walk).toBe(1);
      expect(s.members.map((m) => m.name)).toEqual(expect.arrayContaining(["Asha", "Ravi", "Dadi Maa", "Mini"]));
      expect(s.members).toHaveLength(4);
    }
  });

  it("the later edit of the same tick wins, whichever phone syncs last", () => {
    let cloud = start();
    let a = structuredClone(cloud);
    let b = structuredClone(cloud);
    a = edit(a, T0 + 60_000, (s) => tick(s, "dadi", "water", 3));
    b = edit(b, T0 + 300_000, (s) => tick(s, "dadi", "water", 7)); // later
    [b, cloud] = sync(b, cloud);
    [a, cloud] = sync(a, cloud); // older edit arrives last
    expect(cloud.logs[DAY]?.dadi?.water).toBe(7);
    [b] = sync(b, cloud);
    expect(b.logs[DAY]?.dadi?.water).toBe(7);
  });

  it("a profile deleted on one phone stays deleted when the other phone syncs an older copy", () => {
    let cloud = start();
    let a = structuredClone(cloud);
    let b = structuredClone(cloud);
    a = edit(a, T0 + 60_000, (s) => ({ ...s, members: s.members.filter((m) => m.id !== "dadi"), removed: [...(s.removed ?? []), "dadi"] }));
    b = edit(b, T0 + 120_000, (s) => tick(s, "asha", "fruit", 2));
    [a, cloud] = sync(a, cloud);
    [b, cloud] = sync(b, cloud);
    expect(cloud.members.map((m) => m.id)).not.toContain("dadi");
    expect(b.members.map((m) => m.id)).not.toContain("dadi");
    expect(cloud.logs[DAY]?.asha?.fruit).toBe(2);
  });
});
