import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, mergeFamily, type FamilyState } from "./family";
import { cleanDrinks, cupFoods, drinkDay, familyDiet, groupsFor, kitchenCoverage, seasonalNow, suggestKitchen } from "./kitchen";
import { inSeason, peakNow } from "@/data/season";
import { getFood } from "@/data/foods";
import { KITCHEN_GROUPS } from "./kitchen";

const d = "2026-12-14";
const me = { ...blankMember("self", d, 0), id: "a", name: "Anu", birthYear: 1985, createdAt: "2026-12-01", diet: "veg" as "veg" | "egg" | "nonveg", region: { country: "India", state: "West Bengal" } };
const fam = (extra: Partial<FamilyState> = {}, members = [me]): FamilyState => ({ ...defaultFamily(), members, ...extra });

describe("kitchen foods", () => {
  it("every kitchen item exists in the food data", () => {
    for (const g of KITCHEN_GROUPS) for (const slug of g.slugs) expect(getFood(slug), slug).toBeTruthy();
  });
  it("shows fish and meat only when someone eats them", () => {
    expect(familyDiet(fam())).toBe("veg");
    expect(groupsFor(fam()).some((g) => g.id === "protein" && g.foods.some((f) => f.diet === "nonveg"))).toBe(false);
    const both = fam({}, [me, { ...me, id: "b", diet: "nonveg" }]);
    expect(familyDiet(both)).toBe("nonveg");
    expect(groupsFor(both).find((g) => g.id === "protein")!.foods.map((f) => f.slug)).toContain("hilsa");
  });
  it("knows the season", () => {
    expect(peakNow("cauliflower", 12)).toBe(true);
    expect(peakNow("mango", 12)).toBe(false);
    expect(inSeason("mango", 5)).toBe(true);
    expect(inSeason("potato", 7)).toBe(true);
    expect(seasonalNow(fam(), 12)).toEqual(expect.arrayContaining(["cauliflower", "green-peas", "orange", "guava"]));
    expect(seasonalNow(fam(), 12)).not.toContain("mango");
  });
  it("suggests local, in-season basics that fit the diet", () => {
    const s = suggestKitchen(fam(), 12);
    expect(s).toEqual(expect.arrayContaining(["onion", "potato", "cauliflower", "guava"]));
    expect(s).not.toContain("hilsa");
    expect(s).not.toContain("boiled-egg");
  });
  it("finds nutrient gaps and in-season foods to fill them", () => {
    const cov = kitchenCoverage(["white-rice", "potato", "onion"], me, d, 12, "veg");
    const vitA = cov.find((c) => c.key === "vitA")!;
    expect(vitA.ok).toBe(false);
    expect(vitA.add.length).toBeGreaterThan(0);
    const full = kitchenCoverage(["carrot", "guava", "palak-sabzi", "curd", "moong-dal", "banana", "paneer"], me, d, 12, "veg");
    expect(full.filter((c) => !c.ok).map((c) => c.key)).toEqual([]);
  });
  it("keeps the newer kitchen when syncing", () => {
    const a = fam({ kitchen: { items: ["onion"], at: "2026-12-14T01:00:00Z" } });
    const b = fam({ kitchen: { items: ["onion", "potato"], at: "2026-12-14T02:00:00Z" } });
    expect(mergeFamily(a, b).kitchen?.items).toEqual(["onion", "potato"]);
    expect(mergeFamily(b, a).kitchen?.items).toEqual(["onion", "potato"]);
  });
});

describe("tea and coffee", () => {
  const drinks = cleanDrinks([
    { id: "t", kind: "milk-tea", sweet: "sugar", tsp: 2, times: ["evening", "wake", "breakfast"] },
    { id: "c", kind: "black-coffee", sweet: "none", tsp: 2, times: ["morning"] },
    { id: "x", kind: "nope", sweet: "none", tsp: 0, times: ["wake"] },
  ]);
  it("cleans habits", () => {
    expect(drinks).toHaveLength(2);
    expect(drinks[0].times).toEqual(["wake", "breakfast", "evening"]);
    expect(drinks[1].tsp).toBe(0);
  });
  it("logs a cup as the drink plus its sugar", () => {
    expect(cupFoods(drinks[0]).map((x) => [x.food.slug, x.qty])).toEqual([["chai-no-sugar", 1], ["sugar", 2]]);
    expect(cupFoods(drinks[1]).map((x) => x.food.slug)).toEqual(["black-coffee"]);
  });
  it("adds up a usual day with sugar, caffeine and tips", () => {
    const day = drinkDay({ ...me, drinks }, d);
    expect(day.cups).toBe(4);
    expect(day.sugarG).toBe(24);
    expect(day.caffeine).toBe(3 * 40 + 95);
    expect(day.kcal).toBe(3 * (35 + 32) + 2);
    expect(day.tips.map((t) => t.text).join(" ")).toMatch(/iron you absorb/);
    const kid = drinkDay({ ...me, birthYear: 2018, drinks }, d);
    expect(kid.tips[0].text).toMatch(/Children/);
    const lots = drinkDay({ ...me, drinks: cleanDrinks([{ kind: "milk-tea", sweet: "sugar", tsp: 2, times: ["wake", "breakfast", "morning", "lunch", "evening", "night"] }]) }, d);
    expect(lots.tips.map((t) => t.text).join(" ")).toMatch(/WHO advises/);
  });
});
