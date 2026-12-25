import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, mergeFamily, type FamilyState } from "./family";
import { cleanJson, cleanUpload, deletedProfiles, keepProfiles, restoreProfile } from "./familyGuard";

const fam = (): FamilyState => {
  const a = { ...blankMember("self", "2026-12-01"), id: "a", name: "Anupam" };
  const b = { ...blankMember("spouse", "2026-12-01"), id: "b", name: "Mou" };
  return { ...defaultFamily(), members: [a, b], activeId: "a", logs: { "2026-12-20": { b: { water: 4 } } }, weights: { b: [{ date: "2026-12-20", kg: 58 }] }, habits: { "2026-12-20": { b: { mood: 4 } } } };
};

describe("family guard", () => {
  it("drops prototype keys, bad numbers and junk shapes", () => {
    const raw = JSON.parse('{"__proto__":{"x":1},"a":[1,null,"s"],"n":1}');
    expect(cleanJson({ ...raw, bad: Infinity })).toEqual({ a: [1, null, "s"], n: 1 });
    expect(cleanUpload({ version: 1 })).toBeNull();
    expect(cleanUpload("hello")).toBeNull();
    const up = cleanUpload({ ...fam(), members: [...fam().members, { id: "x y", name: 1 }, { ...fam().members[0], id: "c", heightCm: "tall" }], logs: { nope: {}, "2026-12-20": { b: { water: "4", tea: 2 } } }, removed: ["ok", 5] })!;
    expect(up.members.map((m) => m.id)).toEqual(["a", "b"]);
    expect(up.logs).toEqual({ "2026-12-20": { b: { tea: 2 } } });
    expect(up.removed).toEqual(["ok"]);
  });

  it("ignores profile deletions from a phone that joined", () => {
    const stored = fam();
    const wiped = { ...stored, members: [], removed: ["a", "b"], logs: {} };
    const { upload, kept } = keepProfiles(wiped, stored, false);
    expect(kept).toEqual(["a", "b"]);
    expect(mergeFamily(upload, stored).members.map((m) => m.id)).toEqual(["a", "b"]);
    expect(mergeFamily(upload, stored).logs["2026-12-20"].b.water).toBe(4);
    // The owner can delete.
    expect(mergeFamily(keepProfiles(wiped, stored, true).upload, stored).members).toEqual([]);
  });

  it("brings a deleted profile back under a new id", () => {
    const old = fam();
    const now: FamilyState = { ...old, members: [old.members[0]], removed: ["b"], logs: {}, weights: {}, habits: {} };
    const list = deletedProfiles(now, [{ day: "2026-12-20", data: old }]);
    expect(list).toEqual([{ id: "b", name: "Mou", relation: "spouse", day: "2026-12-20" }]);
    const back = restoreProfile(now, old, "b", "b2")!;
    expect(back.members.map((m) => m.id)).toEqual(["a", "b2"]);
    expect(back.logs["2026-12-20"].b2.water).toBe(4);
    expect(back.weights.b2[0].kg).toBe(58);
    expect(back.habits?.["2026-12-20"].b2.mood).toBe(4);
    // A phone still holding the old deletion does not undo it.
    expect(mergeFamily(now, back).members.map((m) => m.id)).toEqual(["a", "b2"]);
  });
});
