import { describe, expect, it } from "vitest";
import { defaultFamily, type FamilyState } from "./family";
import { dataDays, riskLevel } from "./dataSafety";

const fam = (days: number): FamilyState => {
  const f = defaultFamily();
  const logs: FamilyState["logs"] = {};
  for (let i = 0; i < days; i++) logs[`2026-12-${String(i + 1).padStart(2, "0")}`] = { a: { water: 1 } };
  return { ...f, members: [{ id: "a", name: "Asha" } as FamilyState["members"][number]], logs };
};
const now = Date.parse("2026-12-25T10:00:00Z");

describe("data safety prompt", () => {
  it("stays quiet with nothing to lose, or when signed in", () => {
    expect(riskLevel(fam(1), false, 0, now)).toBe("none");
    expect(riskLevel(fam(30), true, 0, now)).toBe("none");
    expect(riskLevel({ ...fam(30), members: [] }, false, 0, now)).toBe("none");
  });
  it("asks gently after a couple of days and firmly after a week", () => {
    expect(riskLevel(fam(3), false, 0, now)).toBe("soft");
    expect(riskLevel(fam(8), false, 0, now)).toBe("urgent");
    expect(dataDays(fam(8))).toBe(8);
  });
  it("a recent backup file counts, an old one does not", () => {
    expect(riskLevel(fam(8), false, now - 3 * 864e5, now)).toBe("none");
    expect(riskLevel(fam(8), false, now - 20 * 864e5, now)).toBe("urgent");
  });
});
