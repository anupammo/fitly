import { describe, expect, it } from "vitest";
import { FOODS } from "@/data/foods";
import { foodEmoji } from "@/data/emoji";
import { blankMember, retimeReminders, defaultReminders, type Member } from "./family";
import { addFood, dayNutrients, setQty } from "./diary";
import { commonFor, dayGaps, defaultDay, eatsOk, mealDay, meatOf, slotAt, slotTarget, zoneOf } from "./meals";

const d = "2026-12-13";
const base = { ...blankMember("self", d, 0), id: "a", birthYear: 1985, sex: "female" as const, weightKg: 60 };
const fishOnly: Member = { ...base, diet: "nonveg", day: { ...defaultDay({ ...base, diet: "nonveg" }), eats: ["fish", "egg"] } };
const food = (slug: string) => FOODS.find((f) => f.slug === slug)!;

describe("what a person eats", () => {
  it("knows which meat or fish a dish is", () => {
    expect(meatOf(food("hilsa"))).toBe("fish");
    expect(meatOf(food("prawn-curry"))).toBe("prawns");
    expect(meatOf(food("keema"))).toBe("mutton");
    expect(meatOf(food("tandoori-chicken"))).toBe("chicken");
    expect(meatOf(food("egg-bhurji"))).toBe("egg");
    expect(meatOf(food("dal-tadka"))).toBeNull();
  });
  it("respects the diet and the non-veg foods they said they eat", () => {
    expect(eatsOk(fishOnly, food("rohu-jhol"))).toBe(true);
    expect(eatsOk(fishOnly, food("mutton-curry"))).toBe(false);
    expect(eatsOk({ ...base, diet: "veg" }, food("boiled-egg"))).toBe(false);
    expect(eatsOk({ ...base, diet: "egg" }, food("boiled-egg"))).toBe(true);
    expect(eatsOk({ ...base, diet: "egg" }, food("fish-curry"))).toBe(false);
  });
  it("has a picture for every food", () => {
    for (const f of FOODS) expect(foodEmoji(f)).not.toBe("🍽️");
  });
});

describe("meal slots and totals", () => {
  it("puts a moment in the meal whose time has come", () => {
    const day = defaultDay(base);
    expect(slotAt(day, new Date("2026-12-13T08:10:00"))).toBe("breakfast");
    expect(slotAt(day, new Date("2026-12-13T13:00:00"))).toBe("lunch");
    expect(slotAt(day, new Date("2026-12-13T21:00:00"))).toBe("dinner");
    expect(slotAt(day, new Date("2026-12-13T05:00:00"))).toBe("breakfast");
  });
  it("adds up calories by slot with servings, and drinks go to drinks", () => {
    let diary = addFood(undefined, d, "a", "roti", "", "2026-12-13T13:30:00Z", { slot: "lunch", qty: 2 });
    diary = addFood(diary, d, "a", "masala-chai", "water", "2026-12-13T09:00:00Z");
    const m = { ...base, day: defaultDay(base) };
    const day = mealDay(diary[d].a.food, m);
    const lunch = day.slots.find((s) => s.slot === "lunch")!;
    expect(lunch.totals.kcal).toBe(224);
    expect(day.slots.find((s) => s.slot === "drinks")!.entries).toHaveLength(1);
    const id = diary[d].a.food![0].id;
    diary = setQty(diary, d, "a", id, 3);
    expect(mealDay(diary[d].a.food, m).total.kcal).toBe(336 + food("masala-chai").kcal);
    expect(dayNutrients(diary[d].a.food, m, d).kcal).toBe(336 + food("masala-chai").kcal);
  });
  it("shares the calorie budget over the meals they eat", () => {
    const day = defaultDay(base);
    expect(slotTarget("lunch", 2000, day)).toBe(600);
    const noTiffin = { ...day, meals: { ...day.meals, tiffin: undefined, snacks: undefined } };
    delete noTiffin.meals.tiffin;
    delete noTiffin.meals.snacks;
    expect(slotTarget("lunch", 2000, noTiffin)).toBe(750);
    expect(slotTarget("tiffin", 2000, noTiffin)).toBeNull();
  });
});

describe("local suggestions", () => {
  it("maps states to regions", () => {
    expect(zoneOf({ country: "India", state: "West Bengal" })).toBe("east");
    expect(zoneOf({ country: "India", state: "Kerala" })).toBe("south");
    expect(zoneOf({ country: "Bangladesh" })).toBe("east");
    expect(zoneOf({ country: "Other" })).toBeNull();
  });
  it("fills an empty day's gaps with local foods the person eats", () => {
    const bengal = { ...fishOnly, region: { country: "India", state: "West Bengal" } };
    const gaps = dayGaps(mealDay([], bengal).total, bengal, d, null, 50);
    expect(gaps.map((g) => g.key)).toContain("protein");
    const all = gaps.flatMap((g) => g.foods.map((f) => f.slug));
    expect(all.some((s) => ["small-fish", "rohu-jhol", "lal-shak", "drumstick-sabzi"].includes(s))).toBe(true);
    expect(all).not.toContain("mutton-curry");
    expect(all).not.toContain("soft-drink");
  });
  it("offers popular local foods per meal", () => {
    const south = { ...base, diet: "veg" as const, region: { country: "India", state: "Tamil Nadu" } };
    const b = commonFor("breakfast", south).map((f) => f.slug);
    expect(b.slice(0, 5)).toContain("idli");
    expect(commonFor("drinks", south).every((f) => f.category === "Drinks" || f.category === "Dairy")).toBe(true);
  });
});

describe("routine times reminders", () => {
  it("moves breakfast and walk reminders to the routine's times", () => {
    const m = { ...base, day: { ...defaultDay(base), meals: { breakfast: "07:15" }, workoutAt: "06:00" } };
    const r = retimeReminders(defaultReminders(), m);
    expect(r.find((x) => x.id === "r-breakfast")!.time).toBe("07:15");
    expect(r.find((x) => x.id === "r-walk")!.time).toBe("06:00");
  });
});
