import { describe, expect, it } from "vitest";
import { blankMember } from "./family";
import { cleanEntry, saveEntry } from "./medical";
import { vaccinePlan, vaccinesDue } from "./vaccines";
import { defaultFamily } from "./family";

describe("vaccines", () => {
  const baby = { ...blankMember("son", "2026-10-01"), id: "k", name: "Rohan", birthDate: "2026-10-01", birthYear: 2026 };
  it("needs a date of birth", () => {
    expect(vaccinePlan({ ...baby, birthDate: undefined }, "2026-12-22")).toBeNull();
  });
  it("finds overdue, due and soon doses", () => {
    const plan = vaccinePlan(baby, "2026-11-20")!;
    const st = (id: string) => plan.find((x) => x.v.id === id)!.state;
    expect(st("bcg")).toBe("overdue"); // birth dose, 7 weeks ago
    expect(st("penta1")).toBe("due"); // 6 weeks = 12 Nov
    expect(st("penta2")).toBe("soon"); // 10 weeks = 10 Dec
    expect(st("mr1")).toBe("later");
    expect(plan.some((x) => x.v.id === "hpv1")).toBe(false); // girls only
  });
  it("counts given doses", () => {
    const e = cleanEntry({ kind: "vaccine", checkup: "v:bcg", title: "BCG", date: "2026-10-01" })!;
    const s = saveEntry({ ...defaultFamily(), members: [baby] }, "k", e);
    const kid = s.members[0];
    expect(vaccinePlan(kid, "2026-11-20")!.find((x) => x.v.id === "bcg")).toMatchObject({ state: "done", given: "2026-10-01" });
    expect(vaccinesDue(kid, "2026-11-20").map((x) => x.v.id)).not.toContain("bcg");
  });
});
