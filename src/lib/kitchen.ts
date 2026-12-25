// The family kitchen: what the family usually buys and cooks (vegetables, fruit, eggs, fish and
// meat, dairy, nuts, drinks), with what is in season near them, what those foods give in
// vitamins and minerals, and each person's tea and coffee habit (kind, sugar, how many cups).
import { FOODS, getFood, type Food } from "@/data/foods";
import type { Micros } from "@/data/micros";
import { inSeason, peakNow } from "@/data/season";
import { dailyNeeds, NUTRIENTS, SUGARY, type Needs } from "./diary";
import { ageOf, isPregnant, mainMember, type FamilyState, type Member } from "./family";
import { LOCAL, zoneOf } from "./meals";

export type Kitchen = { items: string[]; at: string };

export type KGroup = { id: string; label: string; emoji: string; slugs: string[] };
export const KITCHEN_GROUPS: KGroup[] = [
  {
    id: "veg", label: "Vegetables", emoji: "🥬",
    slugs: ["onion", "potato", "tomato", "carrot", "cucumber", "cabbage", "cauliflower", "green-peas", "brinjal", "pumpkin", "french-beans", "capsicum", "beetroot", "radish", "sweet-potato", "sweet-corn", "lemon", "palak-sabzi", "methi-sabzi", "lal-shak", "lauki-sabzi", "karela-sabzi", "bhindi-masala", "drumstick-sabzi", "sarson-saag"],
  },
  {
    id: "fruit", label: "Fruits", emoji: "🍎",
    slugs: ["banana", "apple", "orange", "guava", "papaya", "mango", "watermelon", "muskmelon", "grapes", "pomegranate", "mosambi", "pineapple", "pear", "chikoo", "litchi", "jamun", "jackfruit", "custard-apple", "amla", "coconut"],
  },
  { id: "protein", label: "Eggs, fish and meat", emoji: "🥚", slugs: ["boiled-egg", "omelette", "fish-curry", "rohu-jhol", "small-fish", "hilsa", "pomfret-fry", "prawn-curry", "chicken-curry", "grilled-chicken-breast", "mutton-curry", "keema"] },
  { id: "dairy", label: "Milk, paneer and pulses", emoji: "🧀", slugs: ["toned-milk", "curd", "paneer", "chaas", "tofu", "soya-chunks", "moong-dal", "dal-tadka", "rajma", "chole", "sprouts-salad", "roasted-chana"] },
  { id: "grains", label: "Rice, roti and grains", emoji: "🌾", slugs: ["white-rice", "brown-rice", "roti", "dalia", "oats-milk", "poha", "upma", "idli", "ragi-porridge", "muri"] },
  { id: "nuts", label: "Nuts and seeds", emoji: "🥜", slugs: ["almonds", "cashews", "walnuts", "roasted-peanuts", "roasted-makhana", "flax-seeds", "til-seeds", "raisins", "dates"] },
  {
    id: "drinks", label: "Drinks", emoji: "🥤",
    slugs: ["sattu-drink", "sattu-namkeen", "sattu-meetha", "sattu-milk", "masala-chai", "chai-no-sugar", "black-tea", "lemon-tea", "green-tea", "milk-coffee", "filter-coffee", "black-coffee", "haldi-doodh", "nimbu-pani", "coconut-water", "chaas"],
  },
];
const ALL = new Set(KITCHEN_GROUPS.flatMap((g) => g.slugs));
export const isKitchenItem = (slug: string) => ALL.has(slug);

/** What the family eats overall: fish and meat only if someone eats them. */
export function familyDiet(s: Pick<FamilyState, "members">): "veg" | "egg" | "nonveg" {
  const d = s.members.map((m) => m.diet);
  return d.includes("nonveg") ? "nonveg" : d.includes("egg") ? "egg" : "veg";
}
const dietOk = (f: Food, diet: "veg" | "egg" | "nonveg") => f.diet === "veg" || diet === "nonveg" || (diet === "egg" && f.diet === "egg");

export function groupsFor(s: FamilyState): (KGroup & { foods: Food[] })[] {
  const diet = familyDiet(s);
  return KITCHEN_GROUPS.map((g) => ({ ...g, foods: g.slugs.map(getFood).filter((f): f is Food => !!f && dietOk(f, diet)) })).filter((g) => g.foods.length);
}

/** Good picks for this family right now: local to where they live and in season. */
export function suggestKitchen(s: FamilyState, month: number): string[] {
  const diet = familyDiet(s);
  const zone = zoneOf(mainMember(s)?.region ?? s.region) ?? "north";
  const local = new Set(LOCAL[zone]);
  const basics = ["onion", "potato", "tomato", "carrot", "cucumber", "lemon", "banana", "curd", "toned-milk", "moong-dal", "dal-tadka", "roasted-chana"];
  const out = new Set<string>();
  for (const slug of basics) out.add(slug);
  for (const g of KITCHEN_GROUPS)
    for (const slug of g.slugs) {
      const f = getFood(slug);
      if (!f || !dietOk(f, diet)) continue;
      if (peakNow(slug, month) || (local.has(slug) && inSeason(slug, month))) out.add(slug);
    }
  if (diet !== "veg") out.add("boiled-egg");
  return [...out];
}

export const seasonalNow = (s: FamilyState, month: number) => {
  const diet = familyDiet(s);
  return [...ALL].filter((slug) => peakNow(slug, month) && (getFood(slug) ? dietOk(getFood(slug)!, diet) : false));
};

export type Coverage = { key: keyof Needs | "protein"; label: string; best: Food[]; ok: boolean; add: Food[] };

/**
 * What the kitchen gives: for each nutrient, the kitchen foods richest in it per serving. A
 * nutrient with no food giving at least 15% of a day's need is a gap, with in-season foods to add.
 */
export function kitchenCoverage(items: string[], m: Member | undefined, today: string, month: number, diet: "veg" | "egg" | "nonveg"): Coverage[] {
  if (!m) return [];
  const need = dailyNeeds(m, today);
  const foods = items.map(getFood).filter((f): f is Food => !!f && !SUGARY.includes(f.slug));
  const amount = (f: Food, key: keyof Needs | "protein") => (key === "protein" ? f.protein : key === "fiber" ? f.fiber : f.micros?.[key as keyof Micros] ?? 0);
  const goal = (key: keyof Needs | "protein") => (key === "protein" ? 50 : need[key]);
  const keys: { key: keyof Needs | "protein"; label: string }[] = [{ key: "protein", label: "Protein" }, ...NUTRIENTS.map((n) => ({ key: n.key, label: n.label }))];
  const have = new Set(items);
  return keys.map(({ key, label }) => {
    const ranked = foods.filter((f) => amount(f, key) > 0).sort((a, b) => amount(b, key) - amount(a, key));
    const ok = ranked.some((f) => amount(f, key) >= goal(key) * 0.15);
    const add = ok
      ? []
      : FOODS.filter((f) => ALL.has(f.slug) && !have.has(f.slug) && dietOk(f, diet) && inSeason(f.slug, month) && amount(f, key) >= goal(key) * 0.15)
          .sort((a, b) => Number(peakNow(b.slug, month)) - Number(peakNow(a.slug, month)) || amount(b, key) - amount(a, key))
          .slice(0, 3);
    return { key, label, best: ranked.slice(0, 3), ok, add };
  });
}

// ---------- Tea and coffee ----------

export type DrinkKind = "milk-tea" | "masala-chai" | "black-tea" | "lemon-tea" | "green-tea" | "milk-coffee" | "filter-coffee" | "black-coffee";
export type Sweet = "none" | "sugar" | "jaggery";
export type DrinkTime = "wake" | "breakfast" | "morning" | "lunch" | "evening" | "night";
export type DrinkHabit = { id: string; kind: DrinkKind; sweet: Sweet; tsp: number; times: DrinkTime[] };

/** Each drink is logged as its unsweetened food plus the sugar or jaggery as its own entry. */
export const DRINKS: Record<DrinkKind, { label: string; emoji: string; slug: string; caffeine: number; coffee: boolean }> = {
  "milk-tea": { label: "Tea with milk", emoji: "🍵", slug: "chai-no-sugar", caffeine: 40, coffee: false },
  "masala-chai": { label: "Masala chai", emoji: "☕", slug: "chai-no-sugar", caffeine: 40, coffee: false },
  "black-tea": { label: "Black tea (lal cha)", emoji: "🫖", slug: "black-tea", caffeine: 45, coffee: false },
  "lemon-tea": { label: "Lemon tea", emoji: "🍋", slug: "lemon-tea", caffeine: 40, coffee: false },
  "green-tea": { label: "Green tea", emoji: "🍃", slug: "green-tea", caffeine: 30, coffee: false },
  "milk-coffee": { label: "Coffee with milk", emoji: "☕", slug: "milk-coffee", caffeine: 80, coffee: true },
  "filter-coffee": { label: "Filter coffee", emoji: "☕", slug: "milk-coffee", caffeine: 100, coffee: true },
  "black-coffee": { label: "Black coffee", emoji: "☕", slug: "black-coffee", caffeine: 95, coffee: true },
};
export const SWEETS: Record<Sweet, string> = { none: "No sugar", sugar: "Sugar", jaggery: "Jaggery (gur)" };
export const TSP_CHOICES = [0.5, 1, 1.5, 2, 3];
export const DRINK_TIMES: Record<DrinkTime, { label: string; emoji: string; at: string }> = {
  wake: { label: "On waking", emoji: "🌅", at: "06:30" },
  breakfast: { label: "With breakfast", emoji: "🍳", at: "08:30" },
  morning: { label: "Mid-morning", emoji: "🕚", at: "11:00" },
  lunch: { label: "After lunch", emoji: "🍛", at: "14:00" },
  evening: { label: "Evening", emoji: "🌇", at: "17:30" },
  night: { label: "After dinner", emoji: "🌙", at: "21:30" },
};
export const MAX_DRINKS = 4;

export function cleanDrinks(xs: unknown): DrinkHabit[] {
  if (!Array.isArray(xs)) return [];
  return xs
    .filter((x): x is DrinkHabit => !!x && typeof x === "object" && (x as DrinkHabit).kind in DRINKS)
    .slice(0, MAX_DRINKS)
    .map((x) => ({
      id: typeof x.id === "string" && x.id ? x.id.slice(0, 16) : Math.random().toString(36).slice(2, 10),
      kind: x.kind,
      sweet: x.sweet in SWEETS ? x.sweet : "none",
      tsp: x.sweet === "none" || !x.sweet ? 0 : Math.min(3, Math.max(0.5, Number(x.tsp) || 1)),
      times: [...new Set((Array.isArray(x.times) ? x.times : []).filter((t) => t in DRINK_TIMES))].sort((a, b) => DRINK_TIMES[a].at.localeCompare(DRINK_TIMES[b].at)),
    }))
    .filter((x) => x.times.length);
}

export const cupsOf = (h: DrinkHabit[] | undefined) => (h ?? []).reduce((n, x) => n + x.times.length, 0);

/** One cup's nutrition: the drink and its sugar or jaggery. */
export function cupFoods(h: Pick<DrinkHabit, "kind" | "sweet" | "tsp">): { food: Food; qty: number }[] {
  const out = [{ food: getFood(DRINKS[h.kind].slug)!, qty: 1 }];
  if (h.sweet !== "none" && h.tsp > 0) out.push({ food: getFood(h.sweet)!, qty: h.tsp });
  return out;
}

/** A usual day of tea and coffee: calories, added sugar, caffeine and what to watch. */
export function drinkDay(m: Member, today: string) {
  const habits = m.drinks ?? [];
  let kcal = 0;
  let sugarG = 0;
  let caffeine = 0;
  let calcium = 0;
  for (const h of habits) {
    const n = h.times.length;
    for (const { food, qty } of cupFoods(h)) {
      kcal += food.kcal * qty * n;
      if (food.slug === "sugar" || food.slug === "jaggery") sugarG += food.carbs * qty * n;
      calcium += (food.micros?.calcium ?? 0) * qty * n;
    }
    caffeine += DRINKS[h.kind].caffeine * n;
  }
  const age = ageOf(m, today);
  const cap = age < 18 ? 100 : isPregnant(m) ? 200 : 400;
  const tips: { text: string; vars?: Record<string, string | number>; tone: "warn" | "good" | "info" }[] = [];
  if (age < 12 && caffeine > 0) tips.push({ text: "Children are better off with milk, haldi doodh or sattu than tea or coffee", tone: "warn" });
  else if (caffeine > cap) tips.push({ text: "About {n} mg caffeine a day is above the {cap} mg limit. Try one cup less, or swap one for green tea", vars: { n: caffeine, cap }, tone: "warn" });
  if (sugarG >= 25) tips.push({ text: "{g} g of added sugar a day from tea and coffee alone: WHO advises under 25 g. Cut half a spoon per cup", vars: { g: Math.round(sugarG) }, tone: "warn" });
  else if (sugarG === 0 && habits.length) tips.push({ text: "No added sugar in your tea or coffee. Great habit!", tone: "good" });
  if (habits.some((h) => h.times.some((t) => t === "breakfast" || t === "lunch")))
    tips.push({ text: "Tea or coffee with meals cuts the iron you absorb from food. Have it an hour before or after", tone: "info" });
  if (habits.some((h) => h.times.includes("night") && DRINKS[h.kind].caffeine >= 40))
    tips.push({ text: "Caffeine after dinner can keep you awake. Try haldi doodh or warm water instead", tone: "info" });
  if (m.conditions.includes("diabetes") && sugarG > 0) tips.push({ text: "With diabetes, tea and coffee are best without sugar or jaggery", tone: "warn" });
  return { cups: cupsOf(habits), kcal: Math.round(kcal), sugarG: Math.round(sugarG), caffeine, calcium: Math.round(calcium), tips };
}
