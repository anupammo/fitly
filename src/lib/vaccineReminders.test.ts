import { describe, expect, it } from "vitest";
import { defaultFamily, type FamilyState, type Member } from "./family";
import { vaccineReminders, MAX_VAX_REMINDERS } from "./vaccineReminders";
import { buildSchedule } from "./push";

const baby = (birthDate: string, extra: Partial<Member> = {}): FamilyState => {
  const f = defaultFamily();
  const m = { id: "kid1", name: "Riya", birthYear: Number(birthDate.slice(0, 4)), birthDate, sex: "female", heightCm: 60, weightKg: 5, ...extra } as Member;
  return { ...f, members: [m] };
};

describe("vaccine reminders", () => {
  it("announces the next dose day a week before, the evening before and on the day", () => {
    // Born 2026-11-10: the 6-week doses are due 2026-12-22.
    const r = vaccineReminders(baby("2026-11-10"), "2026-12-10");
    const six = r.filter((x) => !x.id.startsWith("vx-o-") && x.date && x.date <= "2026-12-22");
    expect(six.map((x) => [x.date, x.time])).toEqual([
      ["2026-12-15", "09:00"],
      ["2026-12-21", "19:00"],
      ["2026-12-22", "08:30"],
    ]);
    expect(six[0].label).toContain("Pentavalent 1");
    // The birth doses were never ticked, so they get a weekly reminder too.
    expect(r.filter((x) => x.id.startsWith("vx-o-"))[0].label).toContain("BCG");
    expect(six.every((x) => x.memberId === "kid1" && x.tier === 1 && x.url?.endsWith("#vaccines"))).toBe(true);
  });

  it("stops once the doses are ticked as given", () => {
    const f = baby("2026-11-10");
    const plan = vaccineReminders(f, "2026-12-10");
    const history = ["bcg", "opv0", "hepb0", "penta1", "opv1", "rota1", "ipv1", "pcv1"].map((id, i) => ({ id: `h${i}`, kind: "vaccine", date: "2026-12-22", title: id, checkup: `v:${id}`, at: "2026-12-22T10:00:00Z" }));
    const done = vaccineReminders(baby("2026-11-10", { medical: { entries: history } } as unknown as Partial<Member>), "2026-12-23");
    expect(plan.length).toBeGreaterThan(0);
    expect(done.some((x) => x.date === "2026-12-22")).toBe(false);
    expect(done.some((x) => x.id.startsWith("vx-o-"))).toBe(false);
  });

  it("reminds weekly about recently missed doses, on dates that do not move day to day", () => {
    const a = vaccineReminders(baby("2026-09-01"), "2026-12-01").filter((x) => x.id.startsWith("vx-o-"));
    const b = vaccineReminders(baby("2026-09-01"), "2026-12-02").filter((x) => x.id.startsWith("vx-o-"));
    expect(a).toHaveLength(3);
    expect(a[1].date).toBe(b[0].date === a[0].date ? a[1].date : b[0].date);
    expect(new Set([...a, ...b].map((x) => x.date)).size).toBeLessThanOrEqual(4);
  });

  it("leaves out older children with unrecorded doses and adults", () => {
    expect(vaccineReminders(baby("2015-01-01"), "2026-12-10").filter((x) => x.id.startsWith("vx-o-"))).toHaveLength(0);
    expect(vaccineReminders(baby("1990-01-01"), "2026-12-10")).toHaveLength(0);
  });

  it("is capped and survives the push schedule", () => {
    const r = vaccineReminders(baby("2026-12-01"), "2026-12-05");
    expect(r.length).toBeLessThanOrEqual(MAX_VAX_REMINDERS);
    const s = buildSchedule(r, [{ id: "kid1", name: "Riya" }], 330);
    expect(s.every((e) => e.on && e.url.startsWith("/health?m=kid1"))).toBe(true);
    expect(s[0].body.startsWith("Riya: ")).toBe(true);
  });
});
