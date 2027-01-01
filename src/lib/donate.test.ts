import { describe, expect, it } from "vitest";
import { CAN_RECEIVE_FROM, canGiveTo, cleanDonor, cleanRequest, donorEligibility, normCity } from "./donate";

const today = "2026-12-21";
describe("blood donation", () => {
  it("matches blood groups", () => {
    expect(canGiveTo("O-")).toHaveLength(8);
    expect(canGiveTo("AB+")).toEqual(["AB+"]);
    expect(canGiveTo("B+")).toEqual(["B+", "AB+"]);
    expect(CAN_RECEIVE_FROM["A-"]).toEqual(["A-", "O-"]);
  });
  it("matches city names", () => {
    expect(normCity("  Calcutta ")).toBe("kolkata");
    expect(normCity("New  Delhi")).toBe("delhi");
    expect(normCity("Salt-Lake")).toBe("salt-lake");
  });
  it("checks who may donate", () => {
    expect(donorEligibility({ age: 30, weightKg: 60, sex: "male" }, today).ok).toBe(true);
    expect(donorEligibility({ age: 17, weightKg: 40, sex: "male" }, today).reasons).toHaveLength(2);
    const w = donorEligibility({ age: 30, weightKg: 55, sex: "female", lastDonated: "2026-10-01" }, today);
    expect(w).toMatchObject({ ok: false, nextDate: "2027-01-29" });
    expect(donorEligibility({ age: 30, weightKg: 70, sex: "male", lastDonated: "2026-09-01" }, today).ok).toBe(true);
  });
  it("checks donor and request input", () => {
    expect(cleanDonor({ name: "Rina Das", group: "B+", city: "Kolkata", phone: "98300 12345" }, today)).toMatchObject({ name: "Rina", city: "kolkata", available: true, gapDays: 90 });
    expect(cleanDonor({ name: "Rina", group: "C+", city: "Kolkata", phone: "98300 12345" }, today)).toBeNull();
    const r = cleanRequest({ group: "O-", units: 2, hospital: "SSKM", city: "Kolkata", phone: "98300 12345", neededBy: "2026-12-23", note: "pay at http://x.co now" }, today);
    expect(r).toMatchObject({ patient: "Patient", units: 2, note: "pay at now" });
    expect(cleanRequest({ group: "O-", units: 2, hospital: "SSKM", city: "Kolkata", phone: "98300 12345", neededBy: "2027-03-01" }, today)).toBeNull();
    expect(cleanRequest({ group: "O-", units: 20, hospital: "SSKM", city: "Kolkata", phone: "98300 12345", neededBy: today }, today)).toBeNull();
  });
});
