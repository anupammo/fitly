import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, encodeMembers, decodeMembers, mergeFamily, type FamilyState, type Member } from "./family";
import { cardFacts, cardText, cleanEntry, cleanMedical, cleanPhone, cleanReading, dropEntry, emergencyGaps, liveHistory, mergeMedical, saveEntry, saveReading } from "./medical";

const today = "2026-12-21";
const m: Member = { ...blankMember("self", today, 0), id: "a", name: "Asha", birthYear: 1985, sex: "female", conditions: ["thyroid"] };
const fam = (x: Member = m): FamilyState => ({ ...defaultFamily(), members: [x] });

describe("emergency card", () => {
  it("cleans what is typed", () => {
    expect(cleanPhone("+91 98300-12345")).toBe("+91 98300-12345");
    expect(cleanPhone("12")).toBe("");
    const md = cleanMedical({ blood: "Z+" as never, allergies: "  Penicillin  ", contacts: [{ name: "Rina", phone: "98300 12345" }, { name: "", phone: "1" }], doctor: { name: "" } }, "t");
    expect(md).toEqual({ allergies: "Penicillin", contacts: [{ name: "Rina", phone: "98300 12345" }], updatedAt: "t" });
  });
  it("shows only filled and ticked fields, with calls first-class", () => {
    const x = { ...m, medical: cleanMedical({ blood: "O-", allergies: "Peanuts", contacts: [{ name: "Rina", relation: "Sister", phone: "98300 12345" }], hide: ["age"] }) };
    const f = cardFacts(x, today);
    expect(f.map((y) => y.key)).toEqual(["blood", "allergies", "conditions", "contacts"]);
    expect(f.find((y) => y.key === "conditions")?.value).toBe("Thyroid");
    expect(f.find((y) => y.key === "contacts")).toMatchObject({ label: "Call Rina (Sister)", phone: "98300 12345" });
    expect(cardText(x, f)).toMatch(/^🆘 EMERGENCY INFO: Asha\nBlood group: O-\nAllergies: Peanuts/);
    expect(emergencyGaps(x)).toEqual([]);
    expect(emergencyGaps(m)).toEqual(["Blood group", "Emergency contacts", "Allergies"]);
  });
  it("lists active diagnoses as conditions", () => {
    const e = cleanEntry({ kind: "diagnosis", date: "2025-03-01", title: "Asthma" }, "t")!;
    const s = saveEntry(fam(), "a", e);
    expect(cardFacts(s.members[0], today).find((y) => y.key === "conditions")?.value).toBe("Thyroid, Asthma");
  });
  it("keeps health files out of family copy links", () => {
    const x = { ...m, medical: { blood: "B+" as const } };
    expect(decodeMembers(encodeMembers([x]))![0].medical).toBeUndefined();
  });
});

describe("history and readings", () => {
  it("checks entries and readings", () => {
    expect(cleanEntry({ kind: "test", date: "2026-01-02", title: "" })).toBeNull();
    expect(cleanReading({ kind: "bp", date: today, a: 120, b: 80 })).toMatchObject({ a: 120, b: 80 });
    expect(cleanReading({ kind: "bp", date: today, a: 80, b: 120 })).toBeNull();
    expect(cleanReading({ kind: "sugar", date: today, a: 900 })).toBeNull();
    expect(cleanReading({ kind: "sugar", date: today, a: 110, tag: "fasting" })).toMatchObject({ tag: "fasting" });
  });
  it("deletes with a mark that syncs", () => {
    const e = cleanEntry({ kind: "visit", date: "2026-01-02", title: "Eye check" }, "2026-01-02T00:00:00Z")!;
    const s = dropEntry(saveEntry(fam(), "a", e), "a", e.id, "2026-01-03T00:00:00Z");
    expect(liveHistory(s.members[0])).toEqual([]);
    expect(s.members[0].medical!.entries![0].gone).toBe(true);
  });
  it("merges history and readings from two phones one by one", () => {
    const e1 = cleanEntry({ kind: "test", date: "2026-01-02", title: "HbA1c", result: "6.1%" }, "2026-01-02T00:00:00Z")!;
    const e2 = cleanEntry({ kind: "visit", date: "2026-02-02", title: "Dentist" }, "2026-02-02T00:00:00Z")!;
    const r = cleanReading({ kind: "bp", date: today, a: 130, b: 85 }, "2026-12-21T00:00:00Z")!;
    const a = { ...saveEntry(fam(), "a", e1), savedAt: "2026-12-21T10:00:00Z" };
    const b = { ...saveReading(saveEntry(fam(), "a", e2), "a", r), savedAt: "2026-12-21T09:00:00Z" };
    const md = mergeFamily(a, b, new Date("2026-12-21T12:00:00")).members[0].medical!;
    expect(md.entries!.map((x) => x.title).sort()).toEqual(["Dentist", "HbA1c"]);
    expect(md.readings).toHaveLength(1);
  });
  it("newer emergency details win, cleared fields included", () => {
    const old = { blood: "A+" as const, allergies: "Dust", updatedAt: "1" };
    const neu = { blood: "A-" as const, updatedAt: "2" };
    expect(mergeMedical(old, neu)).toMatchObject({ blood: "A-", allergies: undefined });
    expect(mergeMedical(neu, old)).toEqual(neu);
  });
});
