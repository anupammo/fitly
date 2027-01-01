import { afterEach, describe, expect, it } from "vitest";
import * as f from "./family";
import { insights } from "./habits";
import { addDays } from "./calculators";
import { ACTIVITY_LEVELS } from "./calculators";
import { _addDictForTest, _setLangForTest, t, type Lang } from "./i18n";
import { HI } from "./i18n-hi";
import { BN } from "./i18n-bn";
import { NUDGE_TEXT } from "./nudges";
import { COUNTRIES, INDIA_STATES, regionTips } from "./regions";

_addDictForTest("hi", HI);
_addDictForTest("bn", BN);

const today = "2026-12-10";
const base = (over: Partial<f.Member> = {}): f.Member => ({
  ...f.blankMember("self", today),
  id: "a",
  name: "Asha",
  sex: "female",
  birthYear: 1990,
  heightCm: 160,
  weightKg: 68,
  activity: "light",
  goal: "lose",
  ...over,
});

// A spread of profiles that between them reach every task, plan, milestone and note.
const people: f.Member[] = [
  base({ waistCm: 92, conditions: ["diabetes", "bp", "thyroid", "pcos", "heart"], sleepHours: 5, waterGlasses: 3 }),
  base({ id: "p", conditions: ["pregnant"], weightKg: 58, goal: "maintain" }),
  base({ id: "g", sex: "male", weightKg: 45, heightCm: 175, goal: "gain", diet: "nonveg" }),
  base({ id: "e", diet: "egg", goal: "fitness", weightKg: 55 }),
  base({ id: "s", birthYear: 1950, relation: "grandmother", goal: "maintain" }),
  base({ id: "c", birthYear: 2017, relation: "son", weightKg: 25, heightCm: 125, goal: "maintain" }),
  base({ id: "t", birthYear: 2011, relation: "daughter", weightKg: 45, heightCm: 155, goal: "maintain" }),
  base({ id: "r", routine: { ...f.defaultRoutine("adult"), sports: ["badminton", "gym"], days: 4, membership: true, work: "desk" } }),
  base({ id: "h", routine: { ...f.defaultRoutine("adult"), work: "home" } }),
];

const SCRIPT: Record<Exclude<Lang, "en">, RegExp> = { hi: /[ऀ-ॿ]/, bn: /[ঀ-৿]/ };
let script = SCRIPT.hi;
const missing = (texts: string[]) => [...new Set(texts)].filter((x) => x && !script.test(t(x)));

describe("Hindi", () => {
  afterEach(() => _setLangForTest("en"));

  it("stays English by default and fills placeholders", () => {
    expect(t("Level {n}", { n: 3 })).toBe("Level 3");
    expect(t("Drink 8 glasses of water")).toBe("Drink 8 glasses of water");
  });

  it("translates fixed strings, placeholders and text built in the library", () => {
    _setLangForTest("hi");
    expect(t("Level {n}", { n: 3 })).toBe("लेवल 3");
    expect(t("Drink 8 glasses of water")).toBe("8 गिलास पानी पिएं");
    expect(t("Walk 8,000 steps")).toBe("8,000 कदम चलें");
    // Captured words are translated too.
    expect(t("Try eggs, dal, paneer, curd or chana")).toBe("अंडे, दाल, पनीर, दही या चना लें");
    expect(t("BMI 26.6 (Overweight, Asian cut-offs)")).toBe("BMI 26.6 (ज़्यादा वज़न, एशियाई मानक)");
    // Unknown text is left alone, and number-only templates do not swallow words.
    expect(t("Something new")).toBe("Something new");
    expect(t("Height of the 50 to tall")).toBe("Height of the 50 to tall");
  });

  it.each(["hi", "bn"] as const)("has %s for every string the health library can produce", (lang) => {
    _setLangForTest(lang);
    script = SCRIPT[lang];
    const s: f.FamilyState = { ...f.defaultFamily(), members: people };
    const texts: string[] = [
      ...Object.values(f.RELATIONS), ...Object.values(f.CONDITIONS), ...Object.values(f.GOALS), ...Object.values(f.DIETS),
      ...f.LEVEL_TITLES, ...Object.values(ACTIVITY_LEVELS).map((a) => a.label),
      ...s.reminders.map((r) => r.label),
      ...["Great", "Good, room to grow", "Needs attention"],
      ...Object.values(f.SPORTS), ...Object.values(f.WORK_TYPES),
      ...people.flatMap((m) => f.checkinReminders(m).map((r) => r.label)),
    ];
    // Habits that trigger every tip.
    const busy: f.FamilyState = { ...s, habits: {} };
    const calm: f.FamilyState = { ...s, habits: {} };
    for (let i = 0; i < 7; i++) {
      busy.habits![addDays(today, -i)] = Object.fromEntries(people.map((m) => [m.id, { bed: i % 2 ? "00:45" : "22:00", wake: "05:30", sit: 9, work: 11, minutes: 0 }]));
      calm.habits![addDays(today, -i)] = Object.fromEntries(people.map((m) => [m.id, { bed: "22:15", wake: "06:30", sit: 3, work: 0, minutes: 40 }]));
      busy.logs[addDays(today, -i)] = Object.fromEntries(people.map((m) => [m.id, { water: 2 }]));
    }
    for (const st of [s, busy, calm])
      for (const m of people) for (const x of insights(st, m, today)) texts.push(t(x.title, x.vars), t(x.text, x.vars));
    for (const m of people) {
      for (const task of f.dailyTasks(m, today)) texts.push(task.title, task.detail, task.unit ?? "");
      const a = f.analyze(s, m, today);
      texts.push(...a.notes, ...a.parts.flatMap((p) => [p.label, p.note]));
      for (const p of [...a.focus, ...a.care]) texts.push(p.title, p.why, ...p.steps);
      for (const x of f.milestones(s, m, today)) texts.push(x.title, x.detail);
      for (const [pct, streak, hour, water] of [[1, 0, 9, 0], [0.2, 0, 23, 2], [0, 0, 23, 2], [0.2, 5, 20, 2], [0.6, 0, 14, 3], [0.6, 0, 14, 1], [0.6, 0, 14, 0], [0.2, 0, 14, 2], [0, 0, 8, 8], [0, 0, 14, 8]])
        texts.push(f.coachLine(m, pct, streak, hour, water).text);
    }
    for (const b of f.badges(s, today)) texts.push(b.title, b.detail);
    texts.push(...f.reportText(f.weeklyReport(s, today), "https://example.com").split("\n"));
    // Day plan, notification levels, local tips and the places in the picker.
    texts.push(...Object.values(NUDGE_TEXT).flat(), ...f.nudgeReminders().map((r) => r.label));
    texts.push(...Object.values(f.NUDGE_LEVELS).flatMap((l) => [l.label, l.detail]));
    texts.push(...Object.keys(INDIA_STATES), ...Object.keys(COUNTRIES));
    for (let month = 1; month <= 12; month++)
      for (const r of [...Object.keys(INDIA_STATES).map((st) => ({ country: "India", state: st })), ...Object.keys(COUNTRIES).map((c) => ({ country: c }))])
        texts.push(...regionTips(r, month));
    expect(missing(texts)).toEqual([]);
  });
});

describe("Bengali", () => {
  afterEach(() => _setLangForTest("en"));
  it("covers every Hindi string, with the same placeholders", () => {
    const ph = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();
    expect(Object.keys(HI).filter((k) => !(k in BN))).toEqual([]);
    expect(Object.keys(BN).filter((k) => ph(k) !== ph(BN[k]))).toEqual([]);
    expect(Object.keys(HI).filter((k) => ph(k) !== ph(HI[k]))).toEqual([]);
  });
  it("translates fixed strings, placeholders and library text", () => {
    _setLangForTest("bn");
    expect(t("Level {n}", { n: 3 })).toBe("লেভেল 3");
    expect(t("Drink 8 glasses of water")).toBe("8 গ্লাস জল খান");
    expect(t("Try eggs, dal, paneer, curd or chana")).toBe("ডিম, ডাল, পনির, দই বা ছোলা খান");
    expect(t("West Bengal")).toBe("পশ্চিমবঙ্গ");
    expect(t("Something new")).toBe("Something new");
  });
});
