import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, type FamilyState, type Member } from "./family";
import { checkupPlan, checkupsDue } from "./checkups";
import { cleanEntry, cleanReading, saveEntry, saveReading, withMedical } from "./medical";
import { judge } from "./readings";
import { lifestyleRisks } from "./risks";

const today = "2026-12-21";
const base = (over: Partial<Member>): Member => ({ ...blankMember("self", today, 0), id: "a", name: "Asha", ...over });
const ids = (m: Member) => checkupPlan(m, today).map((x) => x.c.id).sort();

describe("routine check-ups", () => {
  it("fit the person's age, sex and conditions", () => {
    expect(ids(base({ birthYear: 1999, sex: "male", conditions: [] }))).toEqual(["bp", "dental", "lipid", "sugar"]);
    const w = ids(base({ birthYear: 1981, sex: "female", conditions: ["diabetes"] }));
    expect(w).toEqual(expect.arrayContaining(["breast", "cervical", "cbc", "kidney", "foot", "eye", "flu"]));
    expect(ids(base({ birthYear: 2023, sex: "male", conditions: [] }))).toEqual(["child", "dental", "eye"]);
  });
  it("move the due date when one is recorded", () => {
    const m = base({ birthYear: 1980, sex: "male", conditions: ["bp"] });
    expect(checkupPlan(m, today).find((x) => x.c.id === "bp")!.state).toBe("unknown");
    const s: FamilyState = { ...defaultFamily(), members: [m] };
    const e = cleanEntry({ kind: "checkup", checkup: "bp", title: "BP", date: "2026-11-01" })!;
    const m2 = saveEntry(s, "a", e).members[0];
    const bp = checkupPlan(m2, today).find((x) => x.c.id === "bp")!;
    expect(bp).toMatchObject({ months: 3, due: "2027-02-01", state: "ok" });
    expect(checkupsDue(m2, today).some((x) => x.c.id === "bp")).toBe(false);
    const old = saveEntry(s, "a", cleanEntry({ kind: "checkup", checkup: "bp", title: "BP", date: "2026-08-01" })!).members[0];
    expect(checkupPlan(old, today).find((x) => x.c.id === "bp")!.state).toBe("overdue");
  });
});

describe("readings", () => {
  const m = base({ birthYear: 1980, sex: "male" });
  const r = (x: object) => cleanReading({ date: today, ...x } as never)!;
  it("explain what the number means", () => {
    expect(judge(r({ kind: "bp", a: 118, b: 76 }), m).tone).toBe("good");
    expect(judge(r({ kind: "bp", a: 134, b: 82 }), m).label).toBe("Raised");
    expect(judge(r({ kind: "bp", a: 185, b: 100 }), m).label).toBe("Very high");
    expect(judge(r({ kind: "sugar", a: 110, tag: "fasting" }), m).label).toBe("Pre-diabetes range");
    expect(judge(r({ kind: "sugar", a: 60 }), m).tone).toBe("bad");
    expect(judge(r({ kind: "spo2", a: 90 }), m).tone).toBe("bad");
    expect(judge(r({ kind: "waist", a: 92 }), m).tone).toBe("warn");
  });
});

describe("lifestyle risks", () => {
  it("say nothing without data, and ask for more", () => {
    const m = base({ birthYear: 1990, sex: "male", heightCm: 175, weightKg: 68 });
    const rep = lifestyleRisks({ ...defaultFamily(), members: [m] }, m, today);
    expect(rep.risks).toEqual([]);
    expect(rep.missing.length).toBeGreaterThan(1);
  });
  it("flag short sleep, weight, readings, tobacco and family history", () => {
    const m = base({ birthYear: 1980, sex: "male", heightCm: 170, weightKg: 82 });
    let s: FamilyState = { ...defaultFamily(), members: [m], habits: {} };
    for (let i = 0; i < 6; i++) {
      const d = `2026-12-${String(15 + i).padStart(2, "0")}`;
      s.habits![d] = { a: { bed: "01:30", wake: "06:30" } };
    }
    s = saveReading(s, "a", cleanReading({ kind: "bp", date: today, a: 150, b: 95 })!);
    s = withMedical(s, "a", (md) => ({ ...md, lifestyle: { smoke: "yes", family: ["diabetes"] } }));
    const r = lifestyleRisks(s, s.members[0], today).risks;
    const byId = Object.fromEntries(r.map((x) => [x.id, x.level]));
    expect(byId).toMatchObject({ sleep: "high", late: "watch", bmi: "high", bp: "high", smoke: "high", family: "watch" });
    expect(r[0].level).toBe("high");
  });
});

import { cycles } from "./periods";
describe("periods and wellbeing", () => {
  const w = base({ birthYear: 1992, sex: "female", heightCm: 160, weightKg: 55 });
  const mark = (s: FamilyState, d: string, h: object) => ({ ...s, habits: { ...s.habits, [d]: { ...s.habits?.[d], a: { ...s.habits?.[d]?.a, ...h } } } });
  it("finds cycles and the next date", () => {
    let s: FamilyState = { ...defaultFamily(), members: [w], habits: {} };
    for (const start of ["2026-09-01", "2026-09-29", "2026-10-27", "2026-11-24"]) for (let i = 0; i < 4; i++) { const d = new Date(`${start}T12:00:00`); d.setDate(d.getDate() + i); s = mark(s, d.toISOString().slice(0, 10), { period: true }); }
    const c = cycles(s, w);
    expect(c).toMatchObject({ starts: ["2026-09-01", "2026-09-29", "2026-10-27", "2026-11-24"], avg: 28, next: "2026-12-22", irregular: false, periodDays: 4 });
  });
  it("flags low mood, stress and screens over two weeks", () => {
    let s: FamilyState = { ...defaultFamily(), members: [w], habits: {} };
    for (let i = 10; i <= 20; i++) s = mark(s, `2026-12-${i}`, { mood: 2, stress: 3, screen: 5, outdoor: 0 });
    const ids = lifestyleRisks(s, w, today).risks.map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(["mood", "stress", "screen", "outdoor"]));
  });
});
