import { describe, expect, it } from "vitest";
import { blankMember } from "./family";
import { addFood, addMove, choicesFor, dayMoves, dayNutrients, mergeDiary, movesComplete, removeEntry } from "./diary";

const d = "2026-12-13";
const adult = { ...blankMember("self", d, 0), id: "a", birthYear: 1985, sex: "male" as const, diet: "veg" as const, weightKg: 70 };

describe("food choices", () => {
  it("offers salad vegetables and fruits, and only foods that fit the diet", () => {
    const fv = choicesFor("fruitveg", adult, d).map((c) => c.food.slug);
    expect(fv).toContain("cucumber");
    expect(fv).toContain("onion");
    expect(fv).toContain("guava");
    const pr = choicesFor("protein", adult, d).map((c) => c.food.slug);
    expect(pr).not.toContain("grilled-chicken-breast");
    expect(pr).toContain("paneer");
  });
  it("warns people with diabetes about sweet fruit and ranks guava above mango", () => {
    const dia = { ...adult, conditions: ["diabetes" as const] };
    const list = choicesFor("fruitveg", dia, d);
    const mango = list.find((c) => c.food.slug === "mango")!;
    expect(mango.caution).toBeTruthy();
    expect(list.findIndex((c) => c.food.slug === "guava")).toBeLessThan(list.findIndex((c) => c.food.slug === "mango"));
  });
  it("counts tea and coffee as fluid with a caution", () => {
    const w = choicesFor("water", adult, d);
    expect(w.find((c) => c.food.slug === "black-coffee")?.caution).toBeTruthy();
    expect(w.map((c) => c.food.slug)).not.toContain("soft-drink");
  });
});

describe("diary", () => {
  it("sums vitamins and minerals of the day's picks", () => {
    let x = addFood(undefined, d, "a", "guava", "fruitveg");
    x = addFood(x, d, "a", "palak-sabzi", "fruitveg");
    const n = dayNutrients(x[d].a.food, adult, d);
    expect(n.sum.vitC).toBeGreaterThan(200);
    expect(n.sum.iron).toBeGreaterThan(3);
  });
  it("credits walking and sport to the checklist", () => {
    let x = addMove(undefined, d, "a", "cricket", 45);
    expect(movesComplete(["steps", "workout"], x[d].a.moves, 7000, 70)).toEqual(["steps", "workout"]);
    x = addMove(undefined, d, "a", "walking", 20);
    expect(movesComplete(["steps", "workout"], x[d].a.moves, 7000, 70)).toEqual([]);
    expect(dayMoves(x[d].a.moves, 70).kcal).toBeGreaterThan(50);
  });
  it("merges two phones and keeps removals", () => {
    const a = addFood(undefined, d, "a", "guava", "fruitveg", "2026-12-13T08:00:00Z");
    const b = addFood(undefined, d, "a", "apple", "fruitveg", "2026-12-13T09:00:00Z");
    const id = a[d].a.food![0].id;
    const a2 = removeEntry(a, d, "a", id, "2026-12-13T10:00:00Z");
    const m = mergeDiary(a2, mergeDiary(a, b, new Set(["a"]), d), new Set(["a"]), d)!;
    expect(m[d].a.food!.filter((e) => !e.gone).map((e) => e.slug)).toEqual(["apple"]);
  });
});

describe("sport names", () => {
  it("match the profile's sports", async () => {
    const { SPORTS } = await import("./family");
    const { MOVES } = await import("./diary");
    for (const [k, v] of Object.entries(SPORTS)) expect(MOVES[k as keyof typeof MOVES]).toBe(v);
  });
});

describe("filling the day's gap", () => {
  it("suggests real iron sources, not tea", async () => {
    const { fillGap } = await import("./diary");
    const list = fillGap("iron", { ...adult, sex: "female" as const }, d).map((f) => f.slug);
    expect(list.length).toBeGreaterThan(0);
    expect(list).not.toContain("green-tea");
  });
});
