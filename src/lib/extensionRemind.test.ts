// Desktop reminders in the browser extension (extension/src/remind.ts).
import { describe, expect, it } from "vitest";
import { dueTexts, isStale } from "../../extension/src/remind";
import { blankMember, defaultFamily, type Reminder } from "./family";

const at = new Date(2027, 0, 1, 20, 35);
const dadi = { ...blankMember("grandmother", "2027-01-01"), id: "dadi", name: "Dadi" };
const rem = (r: Partial<Reminder>): Reminder => ({ id: "r", time: "20:30", label: "Medicines on time", memberId: null, enabled: true, tier: 1, ...r });

describe("extension reminders", () => {
  it("names the person and opens the reminder's page", () => {
    const s = { ...defaultFamily(), members: [dadi], reminders: [rem({ id: "m1", memberId: "dadi", url: "/health" })] };
    expect(dueTexts(s, at, [])).toEqual([{ id: "m1", text: "Dadi: Medicines on time", url: "/health" }]);
  });
  it("skips reminders already shown, switched off, later today or on another date", () => {
    const s = {
      ...defaultFamily(),
      members: [dadi],
      reminders: [rem({ id: "a" }), rem({ id: "b", enabled: false }), rem({ id: "c", time: "22:00" }), rem({ id: "d", date: "2027-01-02" })],
    };
    expect(dueTexts(s, at, ["a"])).toEqual([]);
  });
  it("fetches the family again after 5 minutes, or when the clock went back", () => {
    const now = at.getTime();
    expect(isStale(now - 4 * 60_000, now)).toBe(false);
    expect(isStale(now - 5 * 60_000, now)).toBe(true);
    expect(isStale(now + 60_000, now)).toBe(true);
  });
});
