// What each person actually ate, drank and played today, behind the checklist ticks.
// Picking "Guava" on the fruit task adds a serving and remembers the guava, so Fitly can
// show the vitamins and minerals of the day and recommend what is still missing.
import { FOODS, type Food } from "@/data/foods";
import type { Micros } from "@/data/micros";
import { stageOf, ageOf, isPregnant, type Member, type Sport } from "./family";
import { eatsOk, type MealSlot } from "./meals";

/** One thing eaten or drunk. `task` is the checklist task it was picked for ("" from the meal log); `qty` is servings. */
import type { DoseEntry, PlanEntry } from "./dayplan";
import type { RestEntry, StepEntry } from "./daylog";
export type FoodEntry = { id: string; slug: string; task: string; at: string; gone?: boolean; slot?: MealSlot; qty?: number };
export type MoveKind = Sport | "play" | "skipping" | "stretching";
export type MoveEntry = { id: string; sport: MoveKind; minutes: number; at: string; gone?: boolean };
export type DiaryDay = { food?: FoodEntry[]; moves?: MoveEntry[]; plans?: PlanEntry[]; doses?: DoseEntry[]; steps?: StepEntry[]; rests?: RestEntry[] };
/** date -> memberId -> that day's entries */
export type Diary = Record<string, Record<string, DiaryDay>>;

// Names match SPORTS in family.ts (not imported here: family.ts imports this file).
export const MOVES: Record<MoveKind, string> = {
  walking: "Walking", running: "Running", cricket: "Cricket", football: "Football", badminton: "Badminton", tabletennis: "Table tennis",
  tennis: "Tennis", yoga: "Yoga", gym: "Gym", swimming: "Swimming", cycling: "Cycling", dance: "Dance", kabaddi: "Kabaddi",
  basketball: "Basketball", volleyball: "Volleyball", homeworkout: "Home workout", other: "Other sport",
  play: "Active play", skipping: "Skipping rope", stretching: "Stretching",
};

/** Effort of each activity in METs (Compendium of Physical Activities, moderate pace). */
export const MET: Record<MoveKind, number> = {
  walking: 3.8, running: 9, cricket: 4.8, football: 7, badminton: 5.5, tabletennis: 4, tennis: 7.3, yoga: 2.5, gym: 5,
  swimming: 6, cycling: 7, dance: 5, kabaddi: 6, basketball: 6.5, volleyball: 4, homeworkout: 4.5, other: 5, play: 5, skipping: 11, stretching: 2.3,
};

export const moveKcal = (sport: MoveKind, minutes: number, kg: number) => Math.round((MET[sport] * kg * minutes) / 60);
/** Rough steps from walking and running minutes. */
export const moveSteps = (sport: MoveKind, minutes: number) => (sport === "walking" ? 105 : sport === "running" ? 160 : 0) * minutes;

// ---------- Which foods count for which task ----------

const SALAD_VEG = new Set(["Vegetables & Salad"]);
const VEG_DISHES = new Set(["aloo-gobi", "bhindi-masala", "mixed-veg", "palak-paneer", "sambar", "sprouts-salad"]);
/** Drinks that count as a glass of water, and those that do not because of sugar. */
const FLUIDS = ["coconut-water", "nimbu-pani", "chaas", "green-tea", "chai-no-sugar", "black-tea", "lemon-tea", "milk-coffee", "black-coffee", "masala-chai", "filter-coffee", "haldi-doodh", "sattu-drink", "sattu-namkeen", "sattu-meetha", "sattu-milk", "toned-milk"];
const CAFFEINE = new Set(["green-tea", "chai-no-sugar", "black-tea", "lemon-tea", "milk-coffee", "black-coffee", "masala-chai", "filter-coffee"]);
export const SUGARY = ["soft-drink", "sugarcane-juice", "sweet-lassi", "orange-juice", "jalebi", "gulab-jamun", "rasgulla", "besan-ladoo", "kheer", "mishti-doi", "masala-chai", "sugar", "jaggery"];
export const SWAPS = ["nimbu-pani", "chaas", "coconut-water", "guava", "orange", "roasted-chana", "roasted-makhana", "curd"];
const HIGH_SUGAR_FRUIT = new Set(["mango", "grapes", "chikoo", "dates", "litchi", "banana", "sweet-potato", "orange-juice", "sugarcane-juice", "sweet-corn"]);

const dietOk = (m: Member, f: Food) => eatsOk(m, f);

/** The foods offered on a checklist task, best first for this person. */
export function choicesFor(task: string, m: Member, todayIso: string, ctx: { activeMin?: number } = {}): Choice[] {
  let list: Food[] = [];
  if (task === "fruitveg") list = FOODS.filter((f) => f.category === "Fruits" || SALAD_VEG.has(f.category) || VEG_DISHES.has(f.slug));
  else if (task === "protein") list = FOODS.filter((f) => f.protein >= 6 && f.category !== "Sweets" && f.category !== "Snacks" && !["naan", "bhatura", "aloo-paratha"].includes(f.slug));
  else if (task === "water") list = FLUIDS.map((s) => FOODS.find((f) => f.slug === s)!).filter(Boolean);
  else if (task === "nosugar") list = SWAPS.map((s) => FOODS.find((f) => f.slug === s)!).filter(Boolean);
  list = list.filter((f) => dietOk(m, f));
  return list.map((f) => scoreFood(f, task, m, todayIso, ctx)).sort((a, b) => b.score - a.score);
}

export type Choice = { food: Food; score: number; why: string[]; caution?: string; counts: boolean };

const needOf = (m: Member, todayIso: string) => dailyNeeds(m, todayIso);

export function scoreFood(f: Food, task: string, m: Member, todayIso: string, ctx: { activeMin?: number } = {}): Choice {
  const n = needOf(m, todayIso);
  const mi = f.micros;
  const pct = (k: keyof Micros) => (mi ? mi[k] / n[k] : 0);
  const why: string[] = [];
  let score = 0;
  let caution: string | undefined;
  const age = ageOf(m, todayIso);
  const stage = stageOf(age);
  const female = m.sex === "female";

  // General goodness: fibre and the vitamins and minerals families in India most often fall short on.
  score += Math.min(1, f.fiber / 5) + Math.min(1, pct("vitC")) * 0.8 + Math.min(1, pct("vitA")) * 0.6 + Math.min(1, pct("iron") * 3) * 0.8 + Math.min(1, pct("calcium") * 3) * 0.6 + Math.min(1, pct("potassium") * 4) * 0.5 + Math.min(1, pct("folate") * 3) * 0.5;
  if (task === "protein") score += f.protein / 6;

  if (pct("vitC") >= 0.5) why.push("Vitamin C");
  if (pct("vitA") >= 0.25) why.push("Vitamin A");
  if (pct("iron") >= 0.08) why.push("Iron");
  if (pct("calcium") >= 0.12) why.push("Calcium");
  if (pct("potassium") >= 0.1) why.push("Potassium");
  if (pct("folate") >= 0.15) why.push("Folate");
  if (f.fiber >= 3) why.push("Fibre");
  if (task === "protein" || f.protein >= 6) why.push("Protein");

  if (m.conditions.includes("diabetes") || m.conditions.includes("pcos")) {
    if (HIGH_SUGAR_FRUIT.has(f.slug) || SUGARY.includes(f.slug)) {
      score -= 1.5;
      caution = "Small portion: raises blood sugar fast";
    }
    if (["guava", "amla", "jamun", "pear", "apple", "orange", "cucumber", "karela-sabzi", "kachumber", "sprouts-salad"].includes(f.slug)) score += 1;
  }
  if (m.conditions.includes("bp")) {
    if (pct("potassium") >= 0.1) score += 0.8;
    if (["aloo-posto", "sambar", "rasam"].includes(f.slug)) caution ??= "Go easy on salt in this dish";
  }
  if (isPregnant(m) && (pct("folate") >= 0.15 || pct("iron") >= 0.08)) score += 1;
  if (female && stage !== "child" && stage !== "senior" && pct("iron") >= 0.08) score += 0.6;
  if ((stage === "child" || stage === "teen" || stage === "senior") && pct("calcium") >= 0.12) score += 0.6;
  if (m.goal === "lose") score += f.kcal <= 60 ? 0.6 : f.kcal > 150 ? -0.8 : 0;
  if ((ctx.activeMin ?? 0) >= 30 || (m.routine?.sports.length ?? 0) > 0) {
    if (["banana", "coconut-water", "chaas", "sattu-drink", "sattu-namkeen", "sattu-milk", "watermelon", "dates"].includes(f.slug)) {
      score += 0.8;
      why.unshift("Refuels after sport");
    }
    if (task === "protein") score += f.protein / 12;
  }
  if (task === "water" && CAFFEINE.has(f.slug)) {
    caution ??= "Counts, but keep tea and coffee to 2 or 3 cups";
    score -= 0.5;
  }
  if (f.slug === "masala-chai" || f.slug === "filter-coffee") score -= 0.5;
  return { food: f, score, why: why.slice(0, 3), caution, counts: true };
}

// ---------- Daily needs (ICMR-NIN 2020, rounded) ----------

export type Needs = Micros & { fiber: number };

export function dailyNeeds(m: Member, todayIso: string): Needs {
  const age = ageOf(m, todayIso);
  const stage = stageOf(age);
  const female = m.sex === "female";
  if (stage === "child") return age < 4 ? { vitC: 30, vitA: 390, iron: 8, calcium: 500, potassium: 1100, folate: 120, fiber: 15 } : { vitC: 40, vitA: 500, iron: 13, calcium: 600, potassium: 2000, folate: 150, fiber: 20 };
  if (stage === "teen") return { vitC: female ? 65 : 75, vitA: female ? 740 : 840, iron: female ? 28 : 32, calcium: 1050, potassium: 3000, folate: 250, fiber: 30 };
  if (isPregnant(m)) return { vitC: 80, vitA: 900, iron: 27, calcium: 1000, potassium: 3500, folate: 570, fiber: 30 };
  return female
    ? { vitC: 65, vitA: 840, iron: stage === "senior" ? 19 : 29, calcium: stage === "senior" ? 1200 : 1000, potassium: 3500, folate: 220, fiber: 25 }
    : { vitC: 80, vitA: 1000, iron: 19, calcium: stage === "senior" ? 1200 : 1000, potassium: 3500, folate: 300, fiber: 30 };
}

export const NUTRIENTS: { key: keyof Needs; label: string; unit: string; helps: string }[] = [
  { key: "vitC", label: "Vitamin C", unit: "mg", helps: "Immunity, and helps the body absorb iron" },
  { key: "vitA", label: "Vitamin A", unit: "µg", helps: "Eyesight and skin" },
  { key: "iron", label: "Iron", unit: "mg", helps: "Healthy blood; prevents anaemia" },
  { key: "calcium", label: "Calcium", unit: "mg", helps: "Strong bones and teeth" },
  { key: "potassium", label: "Potassium", unit: "mg", helps: "Steady blood pressure and muscles" },
  { key: "folate", label: "Folate", unit: "µg", helps: "New blood cells; vital in pregnancy" },
  { key: "fiber", label: "Fibre", unit: "g", helps: "Digestion and steady blood sugar" },
];

/** Totals of today's picks against the day's needs (0..1+ per nutrient). */
export function dayNutrients(entries: FoodEntry[] | undefined, m: Member, todayIso: string) {
  const need = dailyNeeds(m, todayIso);
  const sum: Needs = { vitC: 0, vitA: 0, iron: 0, calcium: 0, potassium: 0, folate: 0, fiber: 0 };
  let kcal = 0;
  let protein = 0;
  for (const e of live(entries)) {
    const f = FOODS.find((x) => x.slug === e.slug);
    if (!f) continue;
    const q = e.qty ?? 1;
    kcal += f.kcal * q;
    protein += f.protein * q;
    sum.fiber += f.fiber * q;
    if (f.micros) for (const k of Object.keys(f.micros) as (keyof Micros)[]) sum[k] += f.micros[k] * q;
  }
  return { sum, need, kcal: Math.round(kcal), protein: Math.round(protein), lowest: NUTRIENTS.filter((n) => n.key !== "fiber").sort((a, b) => sum[a.key] / need[a.key] - sum[b.key] / need[b.key])[0] };
}

/** A food rich in the nutrient that is lowest today, to suggest next. */
export function fillGap(key: keyof Needs, m: Member, todayIso: string): Food[] {
  const need = dailyNeeds(m, todayIso)[key];
  const amount = (f: Food) => (key === "fiber" ? f.fiber : f.micros?.[key as keyof Micros] ?? 0);
  return FOODS.filter((f) => dietOk(m, f) && f.category !== "Drinks" && !SUGARY.includes(f.slug) && amount(f) >= need * 0.08)
    .sort((a, b) => amount(b) / need - amount(a) / need + (a.kcal - b.kcal) / 2000)
    .slice(0, 4);
}

// ---------- Activity ----------

export function dayMoves(moves: MoveEntry[] | undefined, kg: number) {
  const list = live(moves);
  const minutes = list.reduce((a, x) => a + x.minutes, 0);
  const kcal = list.reduce((a, x) => a + moveKcal(x.sport, x.minutes, kg), 0);
  const steps = list.reduce((a, x) => a + moveSteps(x.sport, x.minutes), 0);
  const sport = list.filter((x) => x.sport !== "walking" && x.sport !== "stretching").reduce((a, x) => a + x.minutes, 0);
  const stretch = list.filter((x) => x.sport === "yoga" || x.sport === "stretching").reduce((a, x) => a + x.minutes, 0);
  return { list, minutes, kcal, steps, sport, stretch };
}

/** Checklist tasks that today's activity has earned. */
export function movesComplete(taskIds: string[], moves: MoveEntry[] | undefined, stepGoal: number | null, kg: number): string[] {
  const d = dayMoves(moves, kg);
  const out: string[] = [];
  for (const id of taskIds) {
    if (id === "steps" && ((stepGoal && d.steps >= stepGoal) || d.minutes >= 30)) out.push(id);
    if (id === "play" && d.minutes >= 60) out.push(id);
    if (id === "workout" && d.sport >= 30) out.push(id);
    if (id === "stretch" && d.stretch >= 10) out.push(id);
    if (id === "balance" && d.stretch >= 5) out.push(id);
  }
  return out;
}

/** After sport: extra water and a refuel idea. */
export function recovery(minutes: number) {
  if (minutes < 20) return null;
  return { glasses: Math.max(1, Math.round(minutes / 30)), foods: ["banana", "chaas", "coconut-water", "sprouts-salad", "boiled-egg", "roasted-chana"] };
}

// ---------- Storage and sync ----------

const live = <T extends { gone?: boolean }>(xs: T[] | undefined) => (xs ?? []).filter((x) => !x.gone);
export const liveEntries = live;

export const newId = () => Math.random().toString(36).slice(2, 10);

export function addFood(
  d: Diary | undefined, date: string, memberId: string, slug: string, task: string, now = new Date().toISOString(), extra: { slot?: MealSlot; qty?: number } = {},
): Diary {
  const day = d?.[date]?.[memberId] ?? {};
  const e: FoodEntry = { id: newId(), slug, task, at: now, ...(extra.slot ? { slot: extra.slot } : {}), ...(extra.qty && extra.qty !== 1 ? { qty: Math.min(5, Math.max(0.5, extra.qty)) } : {}) };
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, food: [...(day.food ?? []), e] } } };
}

/** Change how many servings an entry was. */
export function setQty(d: Diary | undefined, date: string, memberId: string, id: string, qty: number, now = new Date().toISOString()): Diary {
  const day = d?.[date]?.[memberId];
  if (!day) return d ?? {};
  const q = Math.min(5, Math.max(0.5, Math.round(qty * 2) / 2));
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, food: day.food?.map((x) => (x.id === id ? { ...x, qty: q, at: now } : x)) } } };
}

export function addMove(d: Diary | undefined, date: string, memberId: string, sport: MoveKind, minutes: number, now = new Date().toISOString()): Diary {
  const day = d?.[date]?.[memberId] ?? {};
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, moves: [...(day.moves ?? []), { id: newId(), sport, minutes: Math.max(1, Math.min(600, Math.round(minutes))), at: now }] } } };
}

export function removeEntry(d: Diary | undefined, date: string, memberId: string, id: string, now = new Date().toISOString()): Diary {
  const day = d?.[date]?.[memberId];
  if (!day) return d ?? {};
  const drop = <T extends { id: string; at: string; gone?: boolean }>(xs?: T[]) => xs?.map((x) => (x.id === id ? { ...x, gone: true, at: now } : x));
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, food: drop(day.food), moves: drop(day.moves), ...(day.steps ? { steps: drop(day.steps) } : {}), ...(day.rests ? { rests: drop(day.rests) } : {}) } } };
}

const KEEP_DAYS = 45;

/** Union of both phones' entries; the newer copy of an entry (for example a removal) wins. */
export function mergeDiary(a: Diary | undefined, b: Diary | undefined, keep: Set<string>, today = new Date().toISOString().slice(0, 10)): Diary | undefined {
  if (!a && !b) return undefined;
  const cutoff = new Date(Date.parse(today) - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
  const out: Diary = {};
  const pick = <T extends { id: string; at: string }>(x?: T[], y?: T[]) => {
    const m = new Map<string, T>();
    for (const e of [...(x ?? []), ...(y ?? [])]) {
      const prev = m.get(e.id);
      if (!prev || e.at > prev.at) m.set(e.id, e);
    }
    return m.size ? [...m.values()].sort((p, q) => p.at.localeCompare(q.at)) : undefined;
  };
  for (const date of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (date < cutoff) continue;
    for (const mid of new Set([...Object.keys(a?.[date] ?? {}), ...Object.keys(b?.[date] ?? {})])) {
      if (!keep.has(mid)) continue;
      const x = a?.[date]?.[mid];
      const y = b?.[date]?.[mid];
      const food = pick(x?.food, y?.food);
      const moves = pick(x?.moves, y?.moves);
      const plans = pick(x?.plans, y?.plans);
      const doses = pick(x?.doses, y?.doses);
      const steps = pick(x?.steps, y?.steps);
      const rests = pick(x?.rests, y?.rests);
      if (food || moves || plans || doses || steps || rests)
        (out[date] ??= {})[mid] = {
          ...(food ? { food } : {}), ...(moves ? { moves } : {}), ...(plans ? { plans } : {}), ...(doses ? { doses } : {}), ...(steps ? { steps } : {}), ...(rests ? { rests } : {}),
        };
    }
  }
  return Object.keys(out).length ? out : undefined;
}
