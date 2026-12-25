// Meals by slot (breakfast, tiffin, lunch, snacks, dinner, drinks), each person's daily routine
// and usual foods, and local suggestions that fill the day's nutrition gaps.
import { FOODS, type Food } from "@/data/foods";
import type { Micros } from "@/data/micros";
import type { Member, Region } from "./family";
import { dailyNeeds, liveEntries, NUTRIENTS, SUGARY, type FoodEntry, type Needs } from "./diary";

export type MealSlot = "breakfast" | "tiffin" | "lunch" | "snacks" | "dinner" | "drinks";
export type TimedSlot = Exclude<MealSlot, "drinks">;

export const SLOTS: { id: MealSlot; label: string; emoji: string; time: string; share: number }[] = [
  { id: "breakfast", label: "Breakfast", emoji: "🍳", time: "08:00", share: 0.25 },
  { id: "tiffin", label: "Tiffin", emoji: "🍱", time: "11:00", share: 0.1 },
  { id: "lunch", label: "Lunch", emoji: "🍛", time: "13:30", share: 0.3 },
  { id: "snacks", label: "Evening snacks", emoji: "🍪", time: "17:00", share: 0.1 },
  { id: "dinner", label: "Dinner", emoji: "🍽️", time: "20:30", share: 0.25 },
  { id: "drinks", label: "Drinks: tea, coffee, juice", emoji: "☕", time: "", share: 0 },
];
export const TIMED: TimedSlot[] = ["breakfast", "tiffin", "lunch", "snacks", "dinner"];
export const isSlot = (v: unknown): v is MealSlot => SLOTS.some((s) => s.id === v);

/** Which non-vegetarian foods a person eats. */
export type Eat = "egg" | "fish" | "prawns" | "chicken" | "mutton";
export const EATS: Record<Eat, { label: string; emoji: string }> = {
  egg: { label: "Egg", emoji: "🥚" },
  fish: { label: "Fish", emoji: "🐟" },
  prawns: { label: "Prawns", emoji: "🦐" },
  chicken: { label: "Chicken", emoji: "🍗" },
  mutton: { label: "Mutton", emoji: "🍖" },
};

export type UsualItem = { slug: string; qty: number };

/** A person's typical day: meal times, workout, rest and breaks, sport days and usual foods. */
export type DayProfile = {
  /** When each meal is eaten; a missing slot means they usually skip it. */
  meals: Partial<Record<TimedSlot, string>>;
  workoutAt?: string;
  /** When the workout usually ends. */
  workoutEnd?: string;
  /** Afternoon rest or nap. */
  restAt?: string;
  restEnd?: string;
  /** Minutes between short breaks while working or studying (0 = none). */
  breakEvery?: number;
  /** Days of the week with a game or sport (0 = Sunday). */
  sportDays?: number[];
  sportAt?: string;
  /** Non-vegetarian foods they eat (for non-vegetarians and eggetarians). */
  eats?: Eat[];
  /** What they usually have in each meal. */
  usual?: Partial<Record<MealSlot, UsualItem[]>>;
  savedAt?: string;
};

export const BREAK_CHOICES = [0, 30, 45, 60, 90];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function defaultDay(m: Member): DayProfile {
  const meals = Object.fromEntries(TIMED.map((id) => [id, SLOTS.find((s) => s.id === id)!.time])) as Record<TimedSlot, string>;
  return {
    meals,
    workoutAt: m.routine?.when === "morning" ? "06:30" : "18:30",
    workoutEnd: m.routine?.when === "morning" ? "07:15" : "19:15",
    breakEvery: m.routine?.work === "desk" || m.routine?.work === "student" ? 60 : 0,
    sportDays: [],
    eats: m.diet === "veg" ? [] : m.diet === "egg" ? ["egg"] : ["egg", "fish", "chicken"],
    usual: {},
  };
}

// ---------- Which foods a person eats ----------

export function meatOf(f: Pick<Food, "slug" | "diet">): Eat | null {
  if (f.diet === "veg") return null;
  if (/prawn/.test(f.slug)) return "prawns";
  if (/fish|rohu|hilsa|pomfret/.test(f.slug)) return "fish";
  if (/chicken/.test(f.slug)) return "chicken";
  if (/mutton|keema/.test(f.slug)) return "mutton";
  return f.diet === "egg" ? "egg" : null;
}

/** Fits the person's diet and, for meat and fish, what they said they eat. */
export function eatsOk(m: Member, f: Food): boolean {
  if (f.diet === "veg") return true;
  if (m.diet === "veg") return false;
  if (f.diet === "nonveg" && m.diet !== "nonveg") return false;
  const kind = meatOf(f);
  const eats = m.day?.eats;
  return !kind || !eats || eats.length === 0 || eats.includes(kind);
}

// ---------- Slots and totals ----------

const toMin = (hhmm: string) => {
  const [h, mm] = hhmm.split(":").map(Number);
  return h * 60 + mm;
};

/** The meal slot a moment belongs to: the latest meal whose time has come (drinks never). */
export function slotAt(day: DayProfile | undefined, at: Date): TimedSlot {
  const now = at.getHours() * 60 + at.getMinutes();
  const times = TIMED.map((id) => ({ id, t: toMin(day?.meals?.[id] ?? SLOTS.find((s) => s.id === id)!.time) })).sort((a, b) => a.t - b.t);
  let pick = times[0].id;
  for (const x of times) if (now >= x.t - 45) pick = x.id;
  return pick;
}

const DRINK_CATS = new Set(["Drinks"]);

/** The slot an entry shows in: its own, else drinks for drinks, else by the time it was logged. */
export function slotOf(e: FoodEntry, day: DayProfile | undefined, f?: Food): MealSlot {
  if (e.slot && isSlot(e.slot)) return e.slot;
  if (f && DRINK_CATS.has(f.category)) return "drinks";
  return slotAt(day, new Date(e.at));
}

export type Totals = { kcal: number; protein: number; carbs: number; fat: number; fiber: number } & Micros;
const zero = (): Totals => ({ kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, vitC: 0, vitA: 0, iron: 0, calcium: 0, potassium: 0, folate: 0 });

export function addInto(t: Totals, f: Food, qty = 1) {
  t.kcal += f.kcal * qty;
  t.protein += f.protein * qty;
  t.carbs += f.carbs * qty;
  t.fat += f.fat * qty;
  t.fiber += f.fiber * qty;
  if (f.micros) for (const k of Object.keys(f.micros) as (keyof Micros)[]) t[k] += f.micros[k] * qty;
}

export type SlotLog = { slot: MealSlot; entries: { e: FoodEntry; f: Food }[]; totals: Totals };

/** The day's food grouped by slot, with totals per slot and for the day. */
export function mealDay(entries: FoodEntry[] | undefined, m: Member) {
  const by = new Map<MealSlot, SlotLog>(SLOTS.map((s) => [s.id, { slot: s.id, entries: [], totals: zero() }]));
  const total = zero();
  for (const e of liveEntries(entries)) {
    const f = FOODS.find((x) => x.slug === e.slug);
    if (!f) continue;
    const log = by.get(slotOf(e, m.day, f))!;
    log.entries.push({ e, f });
    addInto(log.totals, f, e.qty ?? 1);
    addInto(total, f, e.qty ?? 1);
  }
  return { slots: [...by.values()], total };
}

/** How much of the day's calories each meal should roughly carry. */
export function slotTarget(slot: MealSlot, dayKcal: number | null, day?: DayProfile): number | null {
  if (!dayKcal || slot === "drinks") return null;
  const on = TIMED.filter((id) => !day || day.meals[id]);
  const shares = SLOTS.filter((s) => on.includes(s.id as TimedSlot));
  const sum = shares.reduce((a, s) => a + s.share, 0) || 1;
  const mine = SLOTS.find((s) => s.id === slot)!;
  return on.includes(slot as TimedSlot) ? Math.round((dayKcal * mine.share) / sum / 10) * 10 : null;
}

// ---------- Local suggestions ----------

export type Zone = "east" | "northeast" | "south" | "west" | "north";

const ZONES: Record<Zone, string[]> = {
  east: ["West Bengal", "Odisha", "Bihar", "Jharkhand", "Andaman and Nicobar Islands"],
  northeast: ["Assam", "Tripura", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Arunachal Pradesh", "Sikkim"],
  south: ["Andhra Pradesh", "Telangana", "Karnataka", "Kerala", "Tamil Nadu", "Puducherry", "Lakshadweep"],
  west: ["Gujarat", "Maharashtra", "Goa", "Rajasthan", "Dadra and Nagar Haveli and Daman and Diu"],
  north: ["Delhi", "Punjab", "Haryana", "Chandigarh", "Uttar Pradesh", "Uttarakhand", "Himachal Pradesh", "Jammu and Kashmir", "Ladakh", "Madhya Pradesh", "Chhattisgarh"],
};

export function zoneOf(r?: Region | null): Zone | null {
  if (!r) return null;
  if (r.country === "Bangladesh") return "east";
  if (r.country !== "India" || !r.state) return null;
  return (Object.keys(ZONES) as Zone[]).find((z) => ZONES[z].includes(r.state!)) ?? null;
}

/** Foods that are easy to find and commonly eaten in each part of India. */
export const LOCAL: Record<Zone, string[]> = {
  east: [
    "rohu-jhol", "small-fish", "hilsa", "prawn-curry", "fish-curry", "egg-curry", "chicken-curry", "mutton-curry", "lal-shak", "palak-sabzi", "drumstick-sabzi", "shukto",
    "moong-dal", "white-rice", "muri", "sattu-drink", "sattu-namkeen", "litti-chokha", "sattu-paratha", "guava", "papaya", "banana", "amla", "jamun", "litchi", "curd", "mishti-doi", "roasted-chana", "til-seeds",
  ],
  northeast: ["fish-curry", "small-fish", "chicken-stew", "egg-curry", "white-rice", "lal-shak", "cabbage", "pineapple", "orange", "banana", "papaya", "roasted-chana", "sprouts-salad"],
  south: [
    "idli", "plain-dosa", "pesarattu", "ragi-porridge", "sambar", "rasam", "curd-rice", "coconut-chutney", "drumstick-sabzi", "fish-curry", "pomfret-fry", "prawn-curry",
    "chicken-curry", "egg-curry", "banana", "papaya", "guava", "coconut-water", "chaas", "filter-coffee", "til-seeds", "roasted-peanuts",
  ],
  west: [
    "poha", "upma", "dhokla", "thepla", "besan-chilla", "kadhi", "methi-sabzi", "bhindi-masala", "pomfret-fry", "fish-fry", "prawn-curry", "chicken-curry", "egg-bhurji",
    "chaas", "roasted-peanuts", "til-seeds", "guava", "papaya", "banana", "chikoo", "mango", "sprouts-salad", "curd",
  ],
  north: [
    "roti", "sattu-namkeen", "sattu-paratha", "dalia", "besan-chilla", "rajma", "chole", "dal-tadka", "palak-paneer", "sarson-saag", "methi-sabzi", "aloo-gobi", "paneer", "curd", "chaas", "toned-milk",
    "tandoori-chicken", "chicken-curry", "keema", "egg-bhurji", "guava", "apple", "orange", "amla", "pear", "almonds", "walnuts", "roasted-chana", "flax-seeds",
  ],
};

export type Gap = { key: keyof Needs | "protein"; label: string; have: number; need: number; unit: string; foods: Food[] };

/**
 * What the day is still short of (protein and vitamins and minerals under 70%), each with
 * up to four foods that fill it: local foods first, then anything that fits the diet.
 */
export function dayGaps(total: Totals, m: Member, todayIso: string, region?: Region | null, proteinG?: number | null, prefer?: Set<string>): Gap[] {
  const need = dailyNeeds(m, todayIso);
  const local = new Set(LOCAL[zoneOf(m.region ?? region) ?? "north"]);
  const usable = FOODS.filter((f) => eatsOk(m, f) && !SUGARY.includes(f.slug) && f.slug !== "soft-drink" && f.slug !== "instant-noodles");
  const out: Gap[] = [];
  const pick = (amount: (f: Food) => number, needAmt: number) =>
    usable
      .filter((f) => amount(f) >= needAmt * 0.08)
      .map((f) => ({ f, score: amount(f) / needAmt + (local.has(f.slug) ? 0.25 : 0) + (prefer?.has(f.slug) ? 0.35 : 0) - f.kcal / 2500 - (f.category === "Drinks" ? 0.2 : 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.f);
  if (proteinG && total.protein < proteinG * 0.7) {
    out.push({ key: "protein", label: "Protein", have: total.protein, need: proteinG, unit: "g", foods: pick((f) => f.protein, proteinG) });
  }
  for (const n of NUTRIENTS) {
    const have = total[n.key];
    if (have >= need[n.key] * 0.7) continue;
    out.push({ key: n.key, label: n.label, have, need: need[n.key], unit: n.unit, foods: pick((f) => (n.key === "fiber" ? f.fiber : f.micros?.[n.key as keyof Micros] ?? 0), need[n.key]) });
  }
  return out.sort((a, b) => a.have / a.need - b.have / b.need);
}

/** Popular local picks for the questionnaire's "what do you usually eat" lists. */
export function commonFor(slot: MealSlot, m: Member, region?: Region | null): Food[] {
  const zone = zoneOf(m.region ?? region) ?? "north";
  const local = LOCAL[zone];
  const cats: Record<MealSlot, string[]> = {
    breakfast: ["Breakfast", "Breads", "Dairy", "Fruits"],
    tiffin: ["Fruits", "Snacks", "Nuts & Seeds", "Protein", "Breakfast"],
    lunch: ["Rice", "Breads", "Dal & Curry", "Vegetables & Salad", "Fish & Meat", "Dairy"],
    snacks: ["Snacks", "Fruits", "Nuts & Seeds", "Protein"],
    dinner: ["Breads", "Rice", "Dal & Curry", "Vegetables & Salad", "Fish & Meat"],
    drinks: ["Drinks", "Dairy"],
  };
  const fits = FOODS.filter((f) => eatsOk(m, f) && cats[slot].includes(f.category));
  return fits.sort((a, b) => Number(local.includes(b.slug)) - Number(local.includes(a.slug)) || cats[slot].indexOf(a.category) - cats[slot].indexOf(b.category)).slice(0, 12);
}

export const cleanUsual = (xs: unknown): UsualItem[] =>
  Array.isArray(xs)
    ? xs
        .filter((x): x is UsualItem => !!x && typeof x.slug === "string" && FOODS.some((f) => f.slug === x.slug))
        .map((x) => ({ slug: x.slug, qty: Math.min(5, Math.max(0.5, Number(x.qty) || 1)) }))
        .slice(0, 12)
    : [];

/** The day's calorie budget: the adult target, else a rough ICMR-NIN figure for children, teens and pregnancy. */
export function dayKcal(m: Member, t: { age: number; calories: number | null }, pregnant: boolean): number {
  if (t.calories) return t.calories;
  const a = t.age;
  const f = m.sex === "female";
  if (a < 4) return 1050;
  if (a < 7) return 1350;
  if (a < 10) return 1700;
  if (a < 13) return f ? 1950 : 2100;
  if (a < 18) return f ? 2200 : 2700;
  return (f ? 1900 : 2300) + (pregnant ? 350 : 0);
}
