import { describe, expect, it } from "vitest";
import { activeChallenge, challengeProgress, startChallenge, stopChallenge, wonChallenges, CHALLENGE_XP } from "./challenges";
import { addDays } from "./calculators";
import { badges, blankMember, dailyTasks, defaultFamily, familyStats, mergeFamily } from "./family";

const START = "2026-12-01";
function fam() {
  const a = { ...blankMember("self", START), id: "a", name: "Asha" };
  const b = { ...blankMember("spouse", START), id: "b", name: "Ravi" };
  return { ...defaultFamily(), members: [a, b] };
}
function water(s: ReturnType<typeof fam>, days: number) {
  const logs = { ...s.logs };
  for (let i = 0; i < days; i++) {
    const d = addDays(START, i);
    logs[d] = {};
    for (const m of s.members) {
      const t = dailyTasks(m, d).find((x) => x.id === "water")!;
      logs[d][m.id] = { water: t.target };
    }
  }
  return { ...s, logs };
}

describe("family challenges", () => {
  it("starts one at a time and scores from the checklist", () => {
    let s = startChallenge(fam(), "water", START);
    s = startChallenge(s, "steps", START);
    expect(s.challenges).toHaveLength(1);
    s = water(s, 3);
    const p = challengeProgress(s, s.challenges![0], addDays(START, 2))!;
    expect(p.done).toBe(6);
    expect(p.goal).toBe(14);
    expect(p.day).toBe(3);
    expect(p.won).toBe(false);
  });
  it("wins at 80% and pays XP once the week is over", () => {
    let s = water(startChallenge(fam(), "water", START), 6);
    const end = addDays(START, 7);
    expect(wonChallenges(s, end)).toHaveLength(1);
    const before = familyStats({ ...s, challenges: [] }, end).xp;
    expect(familyStats(s, end).xp - before).toBe(CHALLENGE_XP);
    expect(badges(s, end).find((b) => b.id === "challenge")?.earned).toBe(true);
    s = stopChallenge(s, s.challenges![0].id);
    expect(wonChallenges(s, end)).toHaveLength(0);
    expect(activeChallenge(s, START)).toBeNull();
  });
  it("merges across phones by newest change", () => {
    const a = startChallenge(fam(), "water", START, "2026-12-01T08:00:00Z");
    const b = stopChallenge(a, a.challenges![0].id, "2026-12-02T08:00:00Z");
    const m = mergeFamily(a, { ...b, savedAt: "2000" });
    expect(m.challenges![0].stopped).toBe(true);
  });
});
