// Family profiles, health scope, daily checklist, rewards and milestones.
// Pure functions only (no React, no storage) so every rule is unit-tested.
// Everything is derived from the profile and the check-in log, so XP and badges can never drift.
import { mergeMedical, type Medical } from "./medical";
import { keyStamp, mergeStamps, newerSide, tickStamp, type Stamps } from "./stamps";
import type { Medicine } from "./dayplan";
import type { DrinkHabit, Kitchen } from "./kitchen";
import type { Commute } from "./daylog";
import type { DayProfile } from "./meals";
import * as c from "./calculators";
import { mergeShopping, type ShopItem } from "./shopping";
import type { GrowthEntry } from "./growth";
import { mergeDiary, type Diary } from "./diary";
import { CHALLENGE_XP, mergeChallenges, wonChallenges, type Challenge } from "./challenges";

// ---------- Types ----------

export type IconName =
  | "water" | "steps" | "flame" | "moon" | "apple" | "dumbbell" | "heart" | "leaf" | "pill" | "sun" | "eye"
  | "trophy" | "medal" | "medalplain" | "star" | "coin" | "shield" | "crown" | "scale" | "family" | "bell" | "sparkle"
  | "yoga" | "salt" | "nosugar" | "drop" | "gauge" | "play" | "bowl" | "baby" | "calendar" | "target"
  | "globe" | "phone" | "pin" | "lock" | "share" | "mail" | "user" | "chat" | "gear" | "download"
  | "cart" | "rocket" | "ruler";

export type Relation =
  | "self" | "spouse" | "father" | "mother" | "son" | "daughter" | "grandfather" | "grandmother" | "brother" | "sister" | "other";

export const RELATIONS: Record<Relation, string> = {
  self: "Me", spouse: "Spouse", father: "Father", mother: "Mother", son: "Son", daughter: "Daughter",
  grandfather: "Grandfather", grandmother: "Grandmother", brother: "Brother", sister: "Sister", other: "Other",
};

export type Condition = "diabetes" | "bp" | "thyroid" | "pcos" | "heart" | "pregnant";

export const CONDITIONS: Record<Condition, string> = {
  diabetes: "Diabetes or pre-diabetes",
  bp: "High blood pressure",
  thyroid: "Thyroid",
  pcos: "PCOS / PCOD",
  heart: "Heart condition",
  pregnant: "Pregnant",
};

export type Sport =
  | "walking" | "running" | "cricket" | "football" | "badminton" | "tabletennis" | "tennis" | "yoga" | "gym" | "swimming"
  | "cycling" | "dance" | "kabaddi" | "basketball" | "volleyball" | "homeworkout" | "other";
export const SPORTS: Record<Sport, string> = {
  walking: "Walking", running: "Running", cricket: "Cricket", football: "Football", badminton: "Badminton", tabletennis: "Table tennis",
  tennis: "Tennis", yoga: "Yoga", gym: "Gym", swimming: "Swimming", cycling: "Cycling", dance: "Dance", kabaddi: "Kabaddi",
  basketball: "Basketball", volleyball: "Volleyball", homeworkout: "Home workout", other: "Other sport",
};
export type WorkType = "desk" | "feet" | "physical" | "home" | "student" | "retired";
export const WORK_TYPES: Record<WorkType, string> = {
  desk: "Desk job", feet: "On my feet", physical: "Physical work", home: "Homemaker", student: "Student", retired: "Retired",
};
export type Routine = {
  sports: Sport[];
  /** Days a week they play or work out. */
  days: number;
  when: "morning" | "evening" | "varies";
  /** Pays for a gym, yoga class or club. */
  membership: boolean;
  wake: string; // "06:30"
  bed: string; // "23:00"
  work: WorkType;
  workStart: string;
  workEnd: string;
};

export type Goal = "lose" | "maintain" | "gain" | "fitness";
export const GOALS: Record<Goal, string> = { lose: "Lose weight", maintain: "Stay healthy", gain: "Gain weight", fitness: "Get fitter and stronger" };

export type Diet = "veg" | "egg" | "nonveg";
export const DIETS: Record<Diet, string> = { veg: "Vegetarian", egg: "Eggetarian", nonveg: "Non-vegetarian" };

export type Member = {
  id: string;
  name: string;
  relation: Relation;
  avatar: number; // colour index for the vector avatar
  birthYear: number;
  sex: c.Sex;
  heightCm: number;
  weightKg: number; // weight when the profile was created (start weight)
  waistCm: number | null;
  activity: c.ActivityLevel;
  goal: Goal;
  diet: Diet;
  conditions: Condition[];
  sleepHours: number; // typical night, as reported
  waterGlasses: number; // typical day, as reported
  createdAt: string; // ISO date
  /** Sports, work and sleep schedule. Missing on profiles made before it existed. */
  routine?: Routine;
  /** Set when this person lives away from the family home (grandparents in the village, a child at college). */
  region?: Region;
  /** Google account this profile belongs to (set when that person signs in, or picked in Settings). */
  account?: string;
  /** That account's Google profile picture, shown instead of the drawn avatar. */
  photo?: string;
  /** When this profile was last linked to or unlinked from an account, so the newest link wins on sync. */
  linkedAt?: string;
  /** Full date of birth (YYYY-MM-DD), asked for children so growth percentiles are accurate. */
  birthDate?: string;
  /** When consent to keep this profile's health data was given. */
  consentAt?: string;
  /** For a child or teen: when a parent or guardian confirmed they may add this profile. */
  guardianConsentAt?: string;
  /** Meal times, workout, rest and breaks, sport days and usual foods (see lib/meals.ts). */
  day?: DayProfile;
  /** Daily medicines with their times (see lib/dayplan.ts). Empty list = asked, takes none. */
  meds?: Medicine[];
  /** Usual tea and coffee: kind, sugar and when (see lib/kitchen.ts). Empty list = takes none. */
  drinks?: DrinkHabit[];
  /** How they get to work, school or college (see lib/daylog.ts). */
  commute?: Commute;
  /** Health file: emergency details, history of diagnoses and check-ups, home readings (see lib/medical.ts). */
  medical?: Medical;
};

/** Only Google's own picture links are kept, since the family copy is shared between phones. */
export const safePhoto = (url: unknown): string | undefined =>
  typeof url === "string" && url.length < 600 && /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(url) ? url : undefined;

/** Links one profile to a Google account (and its picture), unlinking any other profile from it. */
export function linkAccount(s: FamilyState, memberId: string | null, account: string, image: string | null | undefined, at = new Date().toISOString()): FamilyState {
  const photo = safePhoto(image);
  return {
    ...s,
    members: s.members.map((m) => {
      if (m.id === memberId) return { ...m, account, photo, linkedAt: at };
      if (m.account === account) {
        const { account: _a, photo: _p, ...rest } = m;
        return { ...rest, linkedAt: at };
      }
      return m;
    }),
  };
}

/** memberId -> taskId -> value (1 for a ticked task, a count for counters such as water) */
export type DayLog = Record<string, Record<string, number>>;
export type WeightEntry = { date: string; kg: number };
export type Reminder = {
  id: string;
  time: string;
  label: string;
  memberId: string | null;
  enabled: boolean;
  /** Page the notification opens (defaults to /today). */
  url?: string;
  /** Set by Fitly from the routine; editing the time or text clears it so Fitly stops moving it. */
  auto?: boolean;
  /** 1 = sent on every notification level, 2 = Balanced and Coach, 3 = Coach only. */
  tier?: 1 | 2 | 3;
  /** Only on this date (YYYY-MM-DD), for one-off reminders such as today's planned workout. */
  date?: string;
};

/** How many reminders a day: Light about 4, Balanced about 8, Coach about 12. */
export type NudgeLevel = "light" | "balanced" | "coach";
export const NUDGE_LEVELS: Record<NudgeLevel, { label: string; detail: string; max: 1 | 2 | 3 }> = {
  light: { label: "Light", detail: "About 4 a day: morning, tip, workout and streak", max: 1 },
  balanced: { label: "Balanced", detail: "About 8 a day: adds water, lunch and desk breaks", max: 2 },
  coach: { label: "Coach", detail: "About 12 a day: adds snacks, dinner and more check-ins", max: 3 },
};

/** Answers to the day's check-in questions, per member. */
export type Habit = {
  bed?: string; // went to bed last night, "23:15"
  wake?: string; // woke up today, "06:40"
  work?: number; // hours of work or study
  sit?: number; // hours sitting
  sports?: Sport[];
  minutes?: number; // minutes of sport or workout
  quality?: number; // how rested on waking, 1 (exhausted) to 5 (fresh)
  wakes?: number; // times woken in the night (3 means 3 or more)
  /** When each meal was eaten today, "08:15", or "skip". */
  meals?: Partial<Record<"breakfast" | "tiffin" | "lunch" | "snacks" | "dinner", string>>;
  /** Logs the person said they can't fill in for this day ("sleep", "steps"), so they stop being asked. */
  skip?: string[];
  /** Wellbeing (see components/app/WellbeingCard.tsx): mood 1 (low) to 5 (great), stress 1 (low) to 3 (high). */
  mood?: number;
  stress?: number;
  /** Hours of screen time outside work or study. */
  screen?: number;
  /** Minutes outdoors in daylight. */
  outdoor?: number;
  /** On her period that day. */
  period?: boolean;
  /** Cigarettes, bidis or tobacco pouches; alcoholic drinks. */
  tobacco?: number;
  drinks?: number;
  at?: string; // when last answered (ISO), to pick the newer side when syncing
};

export type FamilyState = {
  version: 1;
  members: Member[];
  activeId: string | null;
  logs: Record<string, DayLog>;
  weights: Record<string, WeightEntry[]>;
  reminders: Reminder[];
  /** When this copy was last changed (ISO time). Used to pick the newer side when syncing. */
  savedAt?: string;
  /** Ids of deleted members, so a sync never brings them back. */
  removed?: string[];
  /** date -> memberId -> check-in answers */
  habits?: Record<string, Record<string, Habit>>;
  /** Set once the check-in reminders have been added to an older family. */
  checkins?: boolean;
  /** Set once the smart day-plan reminders have been added. */
  nudges?: boolean;
  nudgeLevel?: NudgeLevel;
  /** Where the family lives, for local food and weather tips. */
  region?: Region;
  /** Achievements shared to WhatsApp or social media. */
  shares?: number;
  /** Setup steps finished at least once (see lib/setup.ts). */
  setup?: string[];
  /** The family's shared shopping list (see lib/shopping.ts). */
  shopping?: ShopItem[];
  /** Family challenges, current and past (see lib/challenges.ts). */
  challenges?: Challenge[];
  /** Children's height and weight measurements by member (see lib/growth.ts). */
  /** What each person ate, drank and played, behind the checklist ticks (diary.ts). */
  diary?: Diary;
  growth?: Record<string, GrowthEntry[]>;
  /** Foods the family usually buys and cooks (see lib/kitchen.ts). */
  kitchen?: Kitchen;
  /** When each tick, profile, reminder, weigh-in and growth entry last changed (see lib/stamps.ts). */
  stamps?: Stamps;
};

/** Where someone lives. In India: state, district, block (tehsil or taluk), city/town/village and PIN code. */
export type Region = { country: string; state?: string; district?: string; block?: string; city?: string; pin?: string };

export const STORAGE_KEY = "fitly:family:v1";
export const MAX_MEMBERS = 8;

export const defaultReminders = (): Reminder[] => [
  { id: "r-breakfast", time: "08:30", label: "Breakfast with protein", memberId: null, enabled: false, tier: 3 },
  { id: "r-walk", time: "18:30", label: "Evening walk: 20 minutes", memberId: null, enabled: false, tier: 3 },
  { id: "r-sleep", time: "22:30", label: "Wind down: screens off, bed soon", memberId: null, enabled: false },
];

/**
 * The day plan: short nudges at the moments habits slip (mid-morning water, lunch, the 4 pm slump,
 * dinner, and a streak guard before bed). Their text is picked when they arrive, from the latest
 * numbers on the phone (see nudges.ts), so "3 of 8 glasses" is never stale.
 */
export const nudgeReminders = (): Reminder[] => [
  { id: "n-water-am", time: "10:30", label: "Water break: drink a glass", memberId: null, enabled: true, url: "/today?add=water", auto: true, tier: 2 },
  { id: "n-lunch", time: "13:00", label: "Lunch time: log your thali", memberId: null, enabled: true, url: "/tracker", auto: true, tier: 2 },
  { id: "n-water-pm", time: "15:30", label: "Water break: drink a glass", memberId: null, enabled: true, url: "/today?add=water", auto: true, tier: 2 },
  { id: "n-snack", time: "17:00", label: "Healthy snack time", memberId: null, enabled: true, url: "/tracker", auto: true, tier: 3 },
  { id: "n-dinner", time: "20:15", label: "Light dinner tonight, then log it", memberId: null, enabled: true, url: "/tracker", auto: true, tier: 3 },
  { id: "n-streak", time: "21:30", label: "Tick off today's checklist", memberId: null, enabled: true, url: "/today", auto: true, tier: 1 },
];

const Q_TIERS: Record<string, 1 | 2 | 3> = { "q-sleep": 1, "q-meals": 1, "q-tip": 1, "q-move": 1, "q-desk": 2, "q-water": 3, "q-work": 3 };

/** Turn the tiered reminders on or off for a notification level. Reminders without a tier are left alone. */
export function applyNudgeLevel(reminders: Reminder[], level: NudgeLevel): Reminder[] {
  const max = NUDGE_LEVELS[level].max;
  return reminders.map((r) => (r.tier ? { ...r, enabled: r.tier <= max } : r));
}

// ---------- Routine and check-in reminders ----------

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const hhmmOf = (mins: number) => {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
export const validTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export function defaultRoutine(stage: Stage): Routine {
  const young = stage === "child" || stage === "teen";
  return {
    sports: [],
    days: 0,
    when: "evening",
    membership: false,
    wake: young ? "06:30" : "06:30",
    bed: stage === "child" ? "21:30" : stage === "teen" ? "22:30" : "23:00",
    work: young ? "student" : stage === "senior" ? "retired" : "desk",
    workStart: young ? "08:00" : "09:30",
    workEnd: young ? "14:00" : "18:30",
  };
}

export const isWorking = (r: Routine) => r.work === "desk" || r.work === "feet" || r.work === "physical";

/**
 * The questions Fitly asks during the day, timed to the main user's routine:
 * sleep after waking, water at lunch, work at the end of the work day, workouts in the evening.
 */
export function checkinReminders(m?: Member): Reminder[] {
  const r = m?.routine;
  const wake = r && validTime(r.wake) ? toMin(r.wake) : toMin("06:30");
  const out: Reminder[] = [
    { id: "q-sleep", time: hhmmOf(Math.max(wake + 30, toMin("05:30"))), label: "Good morning! How did you sleep? Log your bedtime and wake-up", memberId: null, enabled: true, url: "/checkin?q=sleep", auto: true },
    { id: "q-water", time: "12:30", label: "Water check: how many glasses so far?", memberId: null, enabled: true, url: "/checkin?q=water", auto: true },
    { id: "q-tip", time: "13:30", label: "Your daily health tip", memberId: null, enabled: true, url: "/checkin", auto: true },
  ];
  if (!r || isWorking(r) || r.work === "student") {
    const start = r && validTime(r.workStart) ? toMin(r.workStart) : toMin("09:30");
    const end = r && validTime(r.workEnd) ? toMin(r.workEnd) : toMin("18:30");
    if (!r || r.work === "desk")
      out.push({ id: "q-desk", time: hhmmOf(start + Math.max(60, Math.round((end - start) / 2))), label: "Desk break: stand up and walk for 5 minutes", memberId: null, enabled: true, url: "/today", auto: true });
    out.push({ id: "q-work", time: hhmmOf(end + 15), label: "How was your day? Log work hours and sitting time", memberId: null, enabled: true, url: "/checkin?q=work", auto: true });
  }
  const moveAt = r?.when === "morning" ? Math.min(wake + 120, toMin("10:00")) : toMin("19:00");
  out.push({ id: "q-move", time: hhmmOf(moveAt), label: "Did you play or work out today? Log it", memberId: null, enabled: true, url: "/checkin?q=move", auto: true });
  const dinner = m?.day?.meals?.dinner && validTime(m.day.meals.dinner) ? toMin(m.day.meals.dinner) : toMin("20:30");
  out.push({ id: "q-meals", time: hhmmOf(Math.min(dinner + 45, toMin("23:00"))), label: "Log today's meal times and what you ate", memberId: null, enabled: true, url: "/checkin?q=meals", auto: true });
  return out.map((x) => ({ ...x, tier: Q_TIERS[x.id], enabled: Q_TIERS[x.id] <= 2 }));
}

/** Re-time the reminders Fitly manages after the main user's routine changes. Edited ones stay put. */
export function retimeReminders(reminders: Reminder[], m: Member): Reminder[] {
  const fresh = checkinReminders(m);
  const byId = new Map(fresh.map((x) => [x.id, x]));
  const kept = reminders
    .filter((x) => !(x.auto && x.id.startsWith("q-") && !byId.has(x.id)))
    .map((x) => (x.auto && byId.has(x.id) ? { ...x, time: byId.get(x.id)!.time } : x));
  const have = new Set(kept.map((x) => x.id));
  const added = fresh.filter((x) => !have.has(x.id));
  // Wind-down 30 minutes before the bedtime target.
  const bed = bedTarget(m, targets(m, m.createdAt));
  // Breakfast and the evening walk follow the meal and workout times from the daily routine.
  const breakfast = m.day?.meals?.breakfast;
  const workout = m.day?.workoutAt;
  return [...kept, ...added].map((x) =>
    x.id === "r-sleep" && x.auto !== false
      ? { ...x, time: hhmmOf(toMin(bed) - 30) }
      : x.id === "r-breakfast" && breakfast && validTime(breakfast)
        ? { ...x, time: breakfast }
        : x.id === "r-walk" && workout && validTime(workout)
          ? { ...x, time: workout }
          : x,
  );
}

/** The main user on this family: the "Me" profile, else the first one. */
export const mainMember = (s: Pick<FamilyState, "members">) => s.members.find((x) => x.relation === "self") ?? s.members[0];

/** The reminder level a brand-new family starts with; the owner sets it in /admin (appConfig). */
let newFamilyNudge: NudgeLevel = "balanced";
export const setDefaultNudge = (l: NudgeLevel) => {
  newFamilyNudge = l;
};
export const defaultNudge = () => newFamilyNudge;

export const defaultFamily = (): FamilyState => ({
  version: 1, members: [], activeId: null, logs: {}, weights: {}, habits: {}, checkins: true, nudges: true, nudgeLevel: "balanced",
  reminders: applyNudgeLevel([...defaultReminders(), ...checkinReminders(), ...nudgeReminders()], "balanced"),
});

export function parseFamily(raw: string | null): FamilyState {
  if (!raw) return defaultFamily();
  try {
    const s = JSON.parse(raw);
    if (s?.version !== 1 || !Array.isArray(s.members)) return defaultFamily();
    const out: FamilyState = {
      ...defaultFamily(),
      ...s,
      logs: s.logs && typeof s.logs === "object" ? s.logs : {},
      weights: s.weights && typeof s.weights === "object" ? s.weights : {},
      habits: s.habits && typeof s.habits === "object" ? s.habits : {},
      reminders: Array.isArray(s.reminders) ? s.reminders : defaultReminders(),
      stamps: s.stamps && typeof s.stamps === "object" && !Array.isArray(s.stamps) ? s.stamps : undefined,
    };
    if (!out.stamps) delete out.stamps;
    // Families from before the daily check-ins get them once.
    if (!s.checkins) {
      const have = new Set(out.reminders.map((r) => r.id));
      out.reminders = [...out.reminders, ...checkinReminders(mainMember(out)).filter((r) => !have.has(r.id))];
      out.checkins = true;
    }
    if (!s.nudges) Object.assign(out, addNudges(out));
    // The evening meal-times question came later: add it once to families that have the others.
    if (out.reminders.some((r) => r.id === "q-sleep") && !out.reminders.some((r) => r.id === "q-meals")) {
      const q = checkinReminders(mainMember(out)).find((r) => r.id === "q-meals");
      if (q) out.reminders = [...out.reminders, q];
    }
    return out;
  } catch {
    return defaultFamily();
  }
}

/** Older families: add the day plan, tag the built-in reminders with tiers, and switch off the
 *  fixed water and checklist reminders the smart ones replace (unless the user changed them). */
function addNudges(s: FamilyState): Pick<FamilyState, "reminders" | "nudges" | "nudgeLevel"> {
  const level = s.nudgeLevel ?? "balanced";
  const replaced: Record<string, string> = {
    "r-water-1": "Water break: drink a glass", "r-water-2": "Water break: drink a glass", "r-water-3": "Water break: drink a glass",
    "r-checkin": "Tick off today's checklist",
  };
  const tiers: Record<string, 1 | 2 | 3> = { ...Q_TIERS, "r-breakfast": 3, "r-walk": 3 };
  const kept = s.reminders
    .filter((r) => !(replaced[r.id] && r.label === replaced[r.id]))
    .map((r) => (tiers[r.id] && r.tier === undefined && (r.auto || r.id.startsWith("r-")) ? { ...r, tier: tiers[r.id] } : r));
  const have = new Set(kept.map((r) => r.id));
  const reminders = applyNudgeLevel([...kept, ...nudgeReminders().filter((r) => !have.has(r.id))], level);
  return { reminders, nudges: true, nudgeLevel: level };
}

export const newId = () => Math.random().toString(36).slice(2, 10);

export function blankMember(relation: Relation, todayIso: string, avatar = 0): Member {
  const adultMale = relation === "father" || relation === "grandfather" || relation === "son" || relation === "brother";
  const year = Number(todayIso.slice(0, 4));
  const age = { self: 30, spouse: 30, father: 58, mother: 55, son: 10, daughter: 10, grandfather: 75, grandmother: 72, brother: 25, sister: 25, other: 30 }[relation];
  return {
    id: newId(),
    name: "",
    relation,
    avatar,
    birthYear: year - age,
    sex: ["mother", "grandmother", "daughter", "sister"].includes(relation) ? "female" : "male",
    heightCm: age < 15 ? 135 : adultMale ? 170 : 158,
    weightKg: age < 15 ? 32 : adultMale ? 70 : 60,
    waistCm: null,
    activity: "light",
    goal: "maintain",
    diet: "veg",
    conditions: [],
    sleepHours: age < 15 ? 9 : 7,
    waterGlasses: 6,
    createdAt: todayIso,
  };
}

// ---------- Dates ----------

/** Local calendar date (the user's day, not UTC). */
export function localIso(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const ageOf = (m: Member, todayIso: string) => Math.max(0, Number(todayIso.slice(0, 4)) - m.birthYear);

export type Stage = "child" | "teen" | "adult" | "senior";
export function stageOf(age: number): Stage {
  if (age < 13) return "child";
  if (age < 18) return "teen";
  if (age < 60) return "adult";
  return "senior";
}

export const isPregnant = (m: Member) => m.conditions.includes("pregnant");

/** Age in whole months, from the full birth date when known (asked for children), else the birth year. */
export function ageMonths(m: Member, todayIso: string): number {
  if (m.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(m.birthDate)) {
    const [by, bm, bd] = m.birthDate.split("-").map(Number);
    const [ty, tm, td] = todayIso.split("-").map(Number);
    return Math.max(0, (ty - by) * 12 + (tm - bm) - (td < bd ? 1 : 0));
  }
  return ageOf(m, todayIso) * 12;
}

/** Babies under 2 get their own checklist: no water, play or food-serving targets, which suit older
 *  children. Interim safety rule until the clinical review (docs/handoff/23-clinical-review-pack.md). */
export const isBaby = (m: Member, todayIso: string) => ageMonths(m, todayIso) < 24;
export const currentWeight = (s: FamilyState, m: Member) => {
  const w = s.weights[m.id];
  return w && w.length ? w[w.length - 1].kg : m.weightKg;
};

// ---------- Targets ----------

const ACTIVITY_MINUTES: Record<c.ActivityLevel, number> = { sedentary: 0, light: 20, moderate: 40, active: 60, athlete: 90 };

export function sleepRange(stage: Stage): [number, number] {
  return { child: [9, 12], teen: [8, 10], adult: [7, 9], senior: [7, 8] }[stage] as [number, number];
}

export function targets(m: Member, todayIso: string, weightKg = m.weightKg) {
  const age = ageOf(m, todayIso);
  const stage = stageOf(age);
  const pregnant = isPregnant(m);
  const grown = stage === "adult" || stage === "senior";
  let water: number;
  if (stage === "child") water = age < 9 ? 6 : 8;
  else if (stage === "teen") water = 9;
  else water = Math.min(12, Math.max(8, Math.round(c.waterIntakeMl(weightKg, ACTIVITY_MINUTES[m.activity], false) / 250)));
  if (pregnant) water = Math.min(14, water + 2);

  let calories: number | null = null;
  let proteinG: number | null = null;
  if (grown && !pregnant) {
    const t = c.tdee(c.bmr(weightKg, m.heightCm, age, m.sex), m.activity);
    calories = c.calorieTarget(t, m.goal === "fitness" ? "maintain" : m.goal, m.sex);
    const pg: c.ProteinGoal = stage === "senior" ? "senior" : m.goal === "lose" ? "loss" : m.goal === "fitness" || m.goal === "gain" ? "active" : "sedentary";
    proteinG = c.proteinGrams(weightKg, pg)[0];
  }

  let steps: number | null = null;
  if (grown) steps = pregnant ? 5000 : stage === "senior" ? 6000 : m.goal === "lose" || m.goal === "fitness" ? 8000 : 7000;

  // Babies: no water target (breast milk or formula until 6 months), and longer sleep.
  const months = ageMonths(m, todayIso);
  if (months < 24) water = 0;
  const sleep: [number, number] = months < 12 ? [12, 16] : months < 24 ? [11, 14] : sleepRange(stage);

  return { age, stage, water, calories, proteinG, steps, sleep, healthyRange: grown ? c.healthyWeightRange(m.heightCm) : null };
}

// ---------- Daily checklist ----------

export type Task = { id: string; title: string; detail: string; icon: IconName; xp: number; target: number; unit?: string };

const PROTEIN_IDEAS: Record<Diet, string> = {
  veg: "dal, paneer, curd, chana, rajma or soya",
  egg: "eggs, dal, paneer, curd or chana",
  nonveg: "eggs, chicken, fish, dal or curd",
};

export function dailyTasks(m: Member, todayIso: string): Task[] {
  const t = targets(m, todayIso);
  if (isBaby(m, todayIso)) {
    const bed = bedTarget(m, t);
    return [
      { id: "feeds", title: "Feeds as usual", detail: "Breast milk or formula as your doctor advises. No water before 6 months unless the doctor says so", icon: "bowl", xp: 15, target: 1 },
      { id: "floorplay", title: "Floor play, no screens", detail: "Tummy time, crawling or play on the floor. No screen time under 2 years", icon: "play", xp: 10, target: 1 },
      { id: "sleep", title: `In bed by ${bed}`, detail: `Aim for ${t.sleep[0]} to ${t.sleep[1]} hours of sleep, naps included`, icon: "moon", xp: 10, target: 1 },
    ];
  }
  const young = t.stage === "child" || t.stage === "teen";
  const tasks: Task[] = [
    { id: "water", title: `Drink ${t.water} glasses of water`, detail: "Tap + after every glass (250 ml)", icon: "water", xp: 15, target: t.water, unit: "glasses" },
  ];

  if (young) {
    tasks.push({ id: "play", title: "60 minutes of active play", detail: "Cycling, running, sport or dance", icon: "play", xp: 15, target: 1 });
  } else {
    tasks.push({
      id: "steps",
      title: `Walk ${t.steps!.toLocaleString("en-IN")} steps`,
      detail: isPregnant(m) ? "Gentle walking, only if your doctor agrees" : "A 20-minute brisk walk is about 2,500 steps",
      icon: "steps",
      xp: 15,
      target: 1,
    });
  }

  tasks.push({ id: "fruitveg", title: "5 servings of fruit and vegetables", detail: "A serving is one fruit or a katori of sabzi", icon: "apple", xp: 10, target: 5, unit: "servings" });

  if (!young) tasks.push({ id: "protein", title: "Protein in every meal", detail: `Try ${PROTEIN_IDEAS[m.diet]}`, icon: "bowl", xp: 10, target: 1 });

  const bed = bedTarget(m, t);
  tasks.push({ id: "sleep", title: `In bed by ${bed}`, detail: `Aim for ${t.sleep[0]} to ${t.sleep[1]} hours of sleep`, icon: "moon", xp: 10, target: 1 });

  if (t.stage === "senior") tasks.push({ id: "balance", title: "5 minutes of balance exercises", detail: "Stand on one leg holding a chair, heel-to-toe walk", icon: "yoga", xp: 10, target: 1 });
  else if (young) tasks.push({ id: "screen", title: "Screen time under 2 hours", detail: "Outside school work", icon: "eye", xp: 10, target: 1 });
  else if (m.routine?.sports.length && m.routine.days > 0)
    tasks.push({ id: "workout", title: "Your workout or sport", detail: "30 minutes or more of your routine", icon: "dumbbell", xp: 15, target: 1 });
  else tasks.push({ id: "stretch", title: "10 minutes of yoga or stretching", detail: "Surya namaskar, or any stretch routine", icon: "yoga", xp: 10, target: 1 });
  if (!young && m.routine?.work === "desk")
    tasks.push({ id: "breaks", title: "Move every hour at work", detail: "Stand up and walk for 2 to 5 minutes each hour", icon: "steps", xp: 10, target: 1 });

  if (!young && (m.goal === "lose" || m.conditions.includes("diabetes") || m.conditions.includes("pcos")))
    tasks.push({ id: "nosugar", title: "No sugary drinks or sweets", detail: "Swap for chaas, nimbu pani without sugar, or fruit", icon: "nosugar", xp: 10, target: 1 });

  const meds = m.conditions.filter((x) => x !== "pcos");
  if (meds.length)
    tasks.push({
      id: "meds",
      title: isPregnant(m) && meds.length === 1 ? "Prenatal vitamins as prescribed" : "Medicines on time",
      detail: "Exactly as your doctor prescribed",
      icon: "pill",
      xp: 10,
      target: 1,
    });
  if (m.conditions.includes("diabetes")) tasks.push({ id: "sugar", title: "Check and note blood sugar", detail: "As often as your doctor advised", icon: "drop", xp: 10, target: 1 });
  if (m.conditions.includes("bp")) tasks.push({ id: "salt", title: "Low salt today", detail: "Under 1 teaspoon in total; go easy on pickle, papad and namkeen", icon: "salt", xp: 10, target: 1 });

  return tasks;
}

/** Bedtime that still gives the minimum sleep before the usual wake-up. */
export function bedTarget(m: Member, t: { stage: Stage; sleep: [number, number] }): string {
  const fallback = t.stage === "child" ? "21:30" : t.stage === "teen" ? "22:30" : "23:00";
  const wake = m.routine?.wake;
  if (!validTime(wake)) return fallback;
  // Round down to the quarter hour.
  const mins = toMin(wake) - t.sleep[0] * 60;
  return hhmmOf(Math.floor(mins / 15) * 15);
}

export const isDone = (task: Task, value: number | undefined) => (value ?? 0) >= task.target;

export function dayProgress(m: Member, log: DayLog | undefined, dateIso: string) {
  const tasks = dailyTasks(m, dateIso);
  const values = log?.[m.id] ?? {};
  const done = tasks.filter((t) => isDone(t, values[t.id])).length;
  return { tasks, values, done, total: tasks.length, pct: tasks.length ? done / tasks.length : 0 };
}

// ---------- XP, levels, streaks ----------

export const PERFECT_DAY_BONUS = 20;
export const FAMILY_DAY_BONUS = 30;

const activeThreshold = (total: number) => Math.min(3, total);

export function dayXp(m: Member, log: DayLog | undefined, dateIso: string): number {
  const p = dayProgress(m, log, dateIso);
  let xp = 0;
  for (const t of p.tasks) {
    const v = p.values[t.id] ?? 0;
    if (isDone(t, v)) xp += t.xp;
    else if (t.target > 1) xp += Math.floor((t.xp * Math.min(v, t.target)) / t.target / 2); // partial credit, half rate
  }
  if (p.total && p.done === p.total) xp += PERFECT_DAY_BONUS;
  return xp;
}

export const isActiveDay = (m: Member, log: DayLog | undefined, dateIso: string) => {
  const p = dayProgress(m, log, dateIso);
  return p.total > 0 && p.done >= activeThreshold(p.total);
};

/**
 * Consecutive active days ending today, or yesterday so a streak survives until the user checks in today.
 * Streak freeze: one missed day in any 7 days is forgiven, as long as the days on both sides were active.
 * Frozen days keep the streak alive but do not add to its length.
 */
export function streakInfo(test: (iso: string) => boolean, todayIso: string): { days: number; frozen: string[] } {
  let cursor = test(todayIso) ? todayIso : c.addDays(todayIso, -1);
  let n = 0;
  const frozen: string[] = [];
  for (let guard = 0; guard < 3660; guard++) {
    if (test(cursor)) {
      n++;
    } else {
      const before = c.addDays(cursor, -1);
      const recentFreeze = frozen.some((f) => c.daysBetween(cursor, f) < 7);
      if (recentFreeze || !test(before)) break;
      frozen.push(cursor);
    }
    cursor = c.addDays(cursor, -1);
  }
  return { days: n, frozen };
}

export const currentStreak = (test: (iso: string) => boolean, todayIso: string) => streakInfo(test, todayIso).days;

export function bestStreak(test: (iso: string) => boolean, dates: string[]): number {
  const sorted = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    if (!test(d)) {
      run = 0;
      prev = d;
      continue;
    }
    run = prev && c.daysBetween(prev, d) === 1 && run > 0 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export const LEVEL_TITLES = ["Beginner", "Starter", "Mover", "Achiever", "Fit Warrior", "Champion", "Yodha", "Legend", "Fit Guru", "Grandmaster"];

/** XP needed to reach a level: 0, 100, 300, 600, 1000 ... (50 × n × (n − 1)) */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelFor(xp: number) {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)], xpInto: xp - base, xpSpan: next - base, next };
}

// ---------- Member stats, milestones ----------

export type Milestone = { id: string; title: string; detail: string; icon: IconName; xp: number; progress: number; done: boolean };

export function memberStats(s: FamilyState, m: Member, todayIso: string) {
  const dates = Object.keys(s.logs).filter((d) => d <= todayIso);
  const active = (d: string) => isActiveDay(m, s.logs[d], d);
  let tasksDone = 0;
  let perfectDays = 0;
  let waterDays = 0;
  let xp = 0;
  for (const d of dates) {
    const p = dayProgress(m, s.logs[d], d);
    tasksDone += p.done;
    if (p.total && p.done === p.total) perfectDays++;
    const w = p.tasks.find((t) => t.id === "water");
    if (w && isDone(w, p.values.water)) waterDays++;
    xp += dayXp(m, s.logs[d], d);
  }
  const info = streakInfo(active, todayIso);
  return {
    tasksDone,
    perfectDays,
    waterDays,
    activeDays: dates.filter(active).length,
    streak: info.days,
    frozen: info.frozen,
    best: Math.max(bestStreak(active, dates), info.days),
    taskXp: xp,
  };
}

export function milestones(s: FamilyState, m: Member, todayIso: string): Milestone[] {
  const st = memberStats(s, m, todayIso);
  const t = targets(m, todayIso);
  const ms: Milestone[] = [];
  const add = (id: string, title: string, detail: string, icon: IconName, xp: number, value: number, goal: number) =>
    ms.push({ id, title, detail, icon, xp, progress: Math.max(0, Math.min(1, value / goal)), done: value >= goal });

  add("first", "First check-in", "Tick your first task", "sparkle", 20, st.tasksDone, 1);
  add("streak3", "3-day streak", "Be active 3 days in a row", "flame", 30, st.best, 3);
  add("water7", "Hydration hero", "Hit your water goal on 7 days", "water", 50, st.waterDays, 7);
  add("streak7", "7-day streak", "A full week of check-ins", "flame", 70, st.best, 7);
  add("perfect1", "Perfect day", "Finish every task in one day", "star", 20, st.perfectDays, 1);
  add("perfect10", "10 perfect days", "All tasks done on 10 days", "medal", 100, st.perfectDays, 10);

  const weight = currentWeight(s, m);
  const range = t.healthyRange;
  if (range && !isPregnant(m)) {
    const start = m.weightKg;
    if (m.goal === "lose" && start > range[1]) {
      const lost = Math.max(0, start - weight);
      add("kg1", "First kilogram", "Lose your first 1 kg", "scale", 50, lost, 1);
      add("pct5", "5% lighter", `Lose ${(start * 0.05).toFixed(1)} kg, 5% of your start weight`, "target", 150, lost, start * 0.05);
      add("healthy", "Healthy BMI", `Reach ${range[1]} kg (BMI under 23)`, "trophy", 300, lost, start - range[1]);
    } else if (m.goal === "gain" && start < range[0]) {
      const gained = Math.max(0, weight - start);
      add("kg1", "First kilogram", "Gain your first 1 kg", "scale", 50, gained, 1);
      add("healthy", "Healthy BMI", `Reach ${range[0]} kg (BMI 18.5)`, "trophy", 300, gained, range[0] - start);
    }
  }
  const weighWeeks = new Set((s.weights[m.id] ?? []).map((w) => Math.floor(c.daysBetween("2024-01-01", w.date) / 7))).size;
  add("weigh4", "Weekly weigh-ins", "Log your weight in 4 different weeks", "calendar", 40, weighWeeks, 4);
  add("streak30", "30-day streak", "A month without a break", "crown", 300, st.best, 30);
  return ms;
}

export function memberXp(s: FamilyState, m: Member, todayIso: string): number {
  const st = memberStats(s, m, todayIso);
  const bonus = milestones(s, m, todayIso).filter((x) => x.done).reduce((a, x) => a + x.xp, 0);
  return st.taskXp + bonus;
}

// ---------- Family ----------

export function familyDay(s: FamilyState, dateIso: string) {
  const log = s.logs[dateIso];
  const per = s.members.map((m) => ({ m, ...dayProgress(m, log, dateIso) }));
  const done = per.reduce((a, p) => a + p.done, 0);
  const total = per.reduce((a, p) => a + p.total, 0);
  return { per, done, total, pct: total ? done / total : 0, allPerfect: per.length > 0 && per.every((p) => p.total > 0 && p.done === p.total) };
}

export function familyStats(s: FamilyState, todayIso: string) {
  const dates = Object.keys(s.logs).filter((d) => d <= todayIso);
  const allActive = (d: string) => s.members.length > 0 && s.members.every((m) => isActiveDay(m, s.logs[d], d));
  const familyPerfect = dates.filter((d) => familyDay(s, d).allPerfect).length;
  const memberXps = s.members.map((m) => memberXp(s, m, todayIso));
  const xp = memberXps.reduce((a, b) => a + b, 0) + (s.members.length > 1 ? familyPerfect * FAMILY_DAY_BONUS : 0) + SETUP_STEP_XP * (s.setup?.length ?? 0) + CHALLENGE_XP * wonChallenges(s, todayIso).length;
  const streak = currentStreak(allActive, todayIso);
  return { xp, familyPerfect, streak, best: Math.max(streak, bestStreak(allActive, dates)), memberXps };
}

/** Kept equal to lib/setup.ts (SETUP_IDS.length, SETUP_XP); a test checks it. */
export const SETUP_STEPS = 7;
export const SETUP_STEP_XP = 20;

export type Badge = { id: string; title: string; detail: string; icon: IconName; earned: boolean; progress: number };

/** The unearned badge closest to being earned, to dangle in reminders. */
export function nextBadge(s: FamilyState, todayIso: string): Badge | null {
  return badges(s, todayIso)
    .filter((b) => !b.earned && b.id !== "share" && b.progress > 0)
    .sort((a, b) => b.progress - a.progress)[0] ?? null;
}

export function badges(s: FamilyState, todayIso: string): Badge[] {
  const per = s.members.map((m) => memberStats(s, m, todayIso));
  const fam = familyStats(s, todayIso);
  const max = (f: (x: ReturnType<typeof memberStats>) => number) => per.reduce((a, x) => Math.max(a, f(x)), 0);
  const sum = (f: (x: ReturnType<typeof memberStats>) => number) => per.reduce((a, x) => a + f(x), 0);
  const lostAny = s.members.reduce((a, m) => Math.max(a, m.goal === "lose" ? m.weightKg - currentWeight(s, m) : 0), 0);
  const level = levelFor(fam.xp).level;
  const list: [string, string, string, IconName, number, number][] = [
    ["first-step", "First step", "Tick your first task", "sparkle", sum((x) => x.tasksDone), 1],
    ["profile", "Know yourself", "Create a health profile", "heart", s.members.length, 1],
    ["squad", "Family squad", "Add 3 family members", "family", s.members.length, 3],
    ["streak-3", "On fire", "3-day streak", "flame", max((x) => x.best), 3],
    ["streak-7", "Week warrior", "7-day streak", "shield", max((x) => x.best), 7],
    ["streak-30", "Unstoppable", "30-day streak", "crown", max((x) => x.best), 30],
    ["hydration", "Hydration hero", "Water goal on 7 days", "water", max((x) => x.waterDays), 7],
    ["perfect", "Perfect day", "Every task in a day", "star", max((x) => x.perfectDays), 1],
    ["perfect-10", "Perfectionist", "10 perfect days", "medal", max((x) => x.perfectDays), 10],
    ["family-day", "Team Fitly", "Whole family finishes the day", "trophy", s.members.length > 1 ? fam.familyPerfect : 0, 1],
    ["century", "Century", "100 tasks done", "target", sum((x) => x.tasksDone), 100],
    ["kg-1", "Lighter", "Lose your first kilogram", "scale", lostAny, 1],
    ["level-5", "Fit Warrior", "Reach level 5", "dumbbell", level, 5],
    ["challenge", "Team spirit", "Win a family challenge", "rocket", wonChallenges(s, todayIso).length, 1],
    ["all-set", "All set", "Finish setting up your family", "gear", s.setup?.length ?? 0, SETUP_STEPS],
    ["share", "Inspiration", "Share an achievement with friends", "sparkle", s.shares ?? 0, 1],
  ];
  return list.map(([id, title, detail, icon, v, goal]) => ({ id, title, detail, icon, earned: v >= goal, progress: Math.max(0, Math.min(1, v / goal)) }));
}

// ---------- Health scope (score, focus areas, tips) ----------

export type Part = { key: string; label: string; score: number; max: number; note: string };
export type Focus = { key: string; title: string; why: string; steps: string[]; icon: IconName };

/** Share of the last 7 logged days on which a task was done, or null with fewer than 3 logged days. */
function recentRate(s: FamilyState, m: Member, taskId: string, todayIso: string, measure?: (v: number, target: number) => number): number | null {
  let days = 0;
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const d = c.addDays(todayIso, -i);
    const values = s.logs[d]?.[m.id];
    if (!values || Object.keys(values).length === 0) continue;
    const task = dailyTasks(m, d).find((t) => t.id === taskId);
    if (!task) continue;
    days++;
    const v = values[taskId] ?? 0;
    total += measure ? measure(v, task.target) : isDone(task, v) ? 1 : 0;
  }
  return days >= 3 ? total / days : null;
}

export function analyze(s: FamilyState, m: Member, todayIso: string) {
  const weight = currentWeight(s, m);
  const t = targets(m, todayIso, weight);
  const pregnant = isPregnant(m);
  const grown = t.stage === "adult" || t.stage === "senior";
  const baby = isBaby(m, todayIso);
  const parts: Part[] = [];
  const b = grown ? c.bmi(weight, m.heightCm) : null;

  if (grown && !pregnant && b !== null) {
    const label = c.bmiCategory(b);
    const score = label === "Normal" ? 20 : label === "Overweight" ? 12 : label === "Underweight" ? 10 : 5;
    parts.push({ key: "weight", label: "Weight", score, max: 20, note: `BMI ${b} (${label}, Asian cut-offs)` });
  }
  if (grown && !pregnant && m.waistCm) {
    const limit = m.sex === "male" ? 90 : 80;
    parts.push({ key: "waist", label: "Waist", score: m.waistCm < limit ? 20 : m.waistCm < limit + 10 ? 10 : 5, max: 20, note: `${m.waistCm} cm (healthy under ${limit} cm)` });
  }

  const moveTask = grown ? "steps" : "play";
  const moveRate = recentRate(s, m, moveTask, todayIso);
  const days = m.routine?.days ?? 0;
  const reported = Math.max({ sedentary: 4, light: 10, moderate: 16, active: 20, athlete: 20 }[m.activity], days >= 5 ? 20 : days >= 3 ? 16 : days >= 1 ? 10 : 0);
  // Babies are scored on sleep only: activity, water and food targets do not apply under 2.
  if (!baby) parts.push({
    key: "activity",
    label: "Activity",
    score: moveRate === null ? reported : Math.round(moveRate * 20),
    max: 20,
    note: moveRate === null ? c.ACTIVITY_LEVELS[m.activity].label : `Goal met on ${Math.round(moveRate * 100)}% of recent days`,
  });

  const sleepRate = recentRate(s, m, "sleep", todayIso);
  const [lo, hi] = t.sleep;
  const sleepReported = m.sleepHours >= lo && m.sleepHours <= hi ? 20 : m.sleepHours >= lo - 1 && m.sleepHours <= hi + 1 ? 12 : 5;
  parts.push({
    key: "sleep",
    label: "Sleep",
    score: sleepRate === null ? sleepReported : Math.round(sleepRate * 20),
    max: 20,
    note: sleepRate === null ? `About ${m.sleepHours} h a night (aim ${lo} to ${hi} h)` : `On time to bed on ${Math.round(sleepRate * 100)}% of recent days`,
  });

  const waterRate = recentRate(s, m, "water", todayIso, (v, target) => Math.min(1, v / target));
  if (!baby) parts.push({
    key: "water",
    label: "Water",
    score: Math.round((waterRate ?? Math.min(1, m.waterGlasses / t.water)) * 20),
    max: 20,
    note: waterRate === null ? `About ${m.waterGlasses} of ${t.water} glasses a day` : `${Math.round(waterRate * 100)}% of your water goal recently`,
  });

  const foodRate = recentRate(s, m, "fruitveg", todayIso, (v, target) => Math.min(1, v / target));
  if (!baby) parts.push({
    key: "food",
    label: "Food",
    score: foodRate === null ? 10 : Math.round(foodRate * 20),
    max: 20,
    note: foodRate === null ? "Log fruit and vegetables to score this" : `${Math.round(foodRate * 100)}% of your fruit and veg goal recently`,
  });

  const sumMax = parts.reduce((a, p) => a + p.max, 0);
  const score = Math.round((parts.reduce((a, p) => a + p.score, 0) / sumMax) * 100);

  const weak = parts.filter((p) => p.score / p.max < 0.75).sort((a, b2) => a.score / a.max - b2.score / b2.max);
  const focus = weak.slice(0, 3).map((p) => focusFor(p.key, m, t, weight, b)).filter((f): f is Focus => !!f);
  const care = m.conditions.map((cond) => careFor(cond, m, todayIso));
  const notes: string[] = [];
  if (grown && !pregnant && !m.waistCm) notes.push("Add your waist size for a more accurate score.");
  if (baby) notes.push("For babies under 2, feeding, growth and vaccines are best checked with your paediatrician.");
  if (!grown) notes.push("Adult BMI does not apply under 18. Ask your paediatrician to plot height and weight on a growth chart.");

  return { weight, bmi: b, bmiLabel: b === null ? null : c.bmiCategory(b), targets: t, parts, score, focus, care, notes };
}

export function scoreLabel(score: number): { label: string; tone: "good" | "warn" | "bad" } {
  if (score >= 80) return { label: "Great", tone: "good" };
  if (score >= 60) return { label: "Good, room to grow", tone: "warn" };
  return { label: "Needs attention", tone: "bad" };
}

function focusFor(key: string, m: Member, t: ReturnType<typeof targets>, weight: number, b: number | null): Focus | null {
  const protein = PROTEIN_IDEAS[m.diet];
  const young = t.stage === "child" || t.stage === "teen";
  switch (key) {
    case "weight": {
      // No weight-gain or weight-loss plan in pregnancy (interim rule until the clinical review).
      if (b === null || !t.healthyRange || isPregnant(m)) return null;
      if (b < 18.5)
        return {
          key, icon: "scale", title: "Build a healthy weight",
          why: `BMI ${b} is under 18.5. Gaining ${(t.healthyRange[0] - weight).toFixed(1)} kg brings you into the healthy range.`,
          steps: [
            "Add one extra snack a day: a banana shake, peanut chikki or a handful of nuts",
            `Include ${protein} in every meal`,
            "Strength exercise 3 days a week so the weight you gain is muscle",
            "Weigh yourself once a week and log it here",
          ],
        };
      return {
        key, icon: "scale", title: "Reach a healthy weight",
        why: `BMI ${b} is above the Asian healthy limit of 22.9. Losing ${(weight - t.healthyRange[1]).toFixed(1)} kg brings you into the healthy range.`,
        steps: [
          "Week 1: fill half your plate with sabzi or salad at lunch and dinner",
          "Week 2: swap one roti or one serving of rice for an extra katori of dal or curd",
          "Week 3: walk 10 minutes after each main meal",
          "Every week: weigh yourself on the same day and log it; aim for 0.5 kg a week",
        ],
      };
    }
    case "waist":
      return {
        key, icon: "target", title: "Trim belly fat",
        why: `A waist of ${m.waistCm} cm raises the risk of diabetes and heart disease for Indians.`,
        steps: ["Cut fried snacks and sweets to twice a week", "Brisk walk 30 minutes, 5 days a week", "Sleep 7 or more hours; short sleep adds belly fat", "Measure your waist every 2 weeks at the navel"],
      };
    case "activity":
      return young
        ? { key, icon: "play", title: "Play 60 minutes a day", why: "Children need an hour of active play every day for strong bones, focus and sleep.", steps: ["Start with 20 minutes outdoors after school", "Make it a family game: badminton, cycling or a dance-off", "Swap one hour of screens for play on weekends"] }
        : {
            key, icon: "steps", title: "Move more every day",
            why: `Your goal is ${t.steps?.toLocaleString("en-IN")} steps. Regular walking lowers blood pressure, sugar and stress.`,
            steps: [
              "Week 1: a 15-minute walk after dinner",
              "Week 2: reach 5,000 steps a day; take stairs, walk while on calls",
              "Week 3: add 2 days of 20-minute strength work (squats, wall push-ups)",
              `Week 4: hit ${t.steps?.toLocaleString("en-IN")} steps on 5 days`,
            ],
          };
    case "sleep":
      return {
        key, icon: "moon", title: `Sleep ${t.sleep[0]} to ${t.sleep[1]} hours`,
        why: "Good sleep controls hunger, mood, immunity and recovery.",
        steps: ["Fix one wake-up time, weekends too", "Screens off 30 minutes before bed", "No tea or coffee after 4 pm", "Keep the room dark and cool"],
      };
    case "water":
      return {
        key, icon: "water", title: `Drink ${t.water} glasses a day`,
        why: "Indian summers and long commutes dehydrate you faster than you notice.",
        steps: ["One glass as soon as you wake up", "Keep a 1-litre bottle on your desk and refill it twice", "One glass before every meal", "Tap + in Fitly after each glass"],
      };
    case "food":
      return {
        key, icon: "apple", title: "Eat a balanced Indian plate",
        why: "Half vegetables, a quarter protein and a quarter grains keeps energy steady.",
        steps: ["Add one seasonal fruit to breakfast", "A katori of sabzi or salad with lunch and dinner", `Protein in every meal: ${protein}`, "Prefer millets, whole-wheat roti or brown rice"],
      };
  }
  return null;
}

function careFor(cond: Condition, m: Member, todayIso: string): Focus {
  switch (cond) {
    case "diabetes":
      return { key: cond, icon: "drop", title: "Keep blood sugar steady", why: "Small daily habits make the biggest difference to sugar control.", steps: ["Take medicines at the same time every day", "Pair carbs with protein; prefer millets and whole grains", "Walk 10 to 15 minutes after meals", "Check sugar as your doctor advised and keep a record"] };
    case "bp":
      return { key: cond, icon: "gauge", title: "Keep blood pressure in check", why: "Salt, stress and inactivity push blood pressure up.", steps: ["Under 1 teaspoon (5 g) of salt a day, counting pickle, papad and namkeen", "30 minutes of walking on most days", "Check BP at home weekly at the same time", "Never stop BP tablets without asking your doctor"] };
    case "thyroid":
      return { key: cond, icon: "pill", title: "Manage thyroid", why: "Thyroid tablets work best when taken the same way every day.", steps: ["Take the tablet on an empty stomach, 30 to 60 minutes before breakfast", "Keep tea, coffee, calcium and iron 4 hours away from it", "Test TSH as often as your doctor advises"] };
    case "pcos":
      return { key: cond, icon: "heart", title: "Support PCOS with lifestyle", why: "Regular exercise and steady meals improve PCOS symptoms.", steps: ["150 minutes of exercise a week, with strength work twice", "Protein and fibre in every meal; fewer sweets and refined flour", "Sleep 7 to 9 hours at regular times"] };
    case "heart":
      return { key: cond, icon: "heart", title: "Protect your heart", why: "Daily routine matters as much as medicine for heart health.", steps: ["Medicines exactly as prescribed", "Only the activity your cardiologist approved", "Avoid smoking and second-hand smoke", "Seek help at once for chest pain or breathlessness"] };
    case "pregnant": {
      const gain = c.pregnancyWeightGain(m.weightKg, m.heightCm);
      return { key: cond, icon: "baby", title: "Healthy pregnancy", why: `Recommended total weight gain for your pre-pregnancy BMI (${gain.bmi}) is ${gain.range[0]} to ${gain.range[1]} kg.`, steps: ["Iron, folic acid and calcium exactly as prescribed", "Do not skip antenatal check-ups", "Gentle walking only if your doctor agrees", "Eat small, frequent meals with protein"] };
    }
  }
  void todayIso;
  throw new Error(`unknown condition ${cond as string}`);
}

// ---------- Reminders: calendar links ----------

/** A Google Calendar link that adds one daily recurring event (works on Android without any file). */
export function googleCalendarLink(r: Reminder, todayIso: string, timeZone = "Asia/Kolkata"): string {
  const d = todayIso.replaceAll("-", "");
  const [h, mi] = r.time.split(":").map(Number);
  const end = h * 60 + mi + 5;
  const hhmm = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}${String(mins % 60).padStart(2, "0")}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Fitly: ${r.label}`,
    details: "Daily reminder from Fitly. Open the app to tick it off.",
    dates: `${d}T${hhmm(h * 60 + mi)}/${d}T${hhmm(end)}`,
    ctz: timeZone,
    recur: "RRULE:FREQ=DAILY",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** An .ics file with every enabled reminder as a daily event with an alarm (iPhone, Samsung, Outlook). */
export function remindersIcs(reminders: Reminder[], todayIso: string, url: string): string {
  const d = todayIso.replaceAll("-", "");
  const esc = (s: string) => s.replace(/[\\;,]/g, (ch) => `\\${ch}`);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fitly//Reminders//EN", "CALSCALE:GREGORIAN"];
  for (const r of reminders.filter((x) => x.enabled)) {
    const [h, mi] = r.time.split(":");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${r.id}-${d}@fitly`,
      `DTSTAMP:${d}T000000Z`,
      `DTSTART:${d}T${h}${mi}00`,
      "DURATION:PT5M",
      "RRULE:FREQ=DAILY",
      `SUMMARY:${esc(`Fitly: ${r.label}`)}`,
      `URL:${url}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(r.label)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/** Reminders due now: time reached within the last `windowMin` minutes and not yet fired today. */
export function dueReminders(reminders: Reminder[], now: Date, fired: Set<string>, windowMin = 30): Reminder[] {
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = localIso(now);
  return reminders.filter((r) => {
    if (!r.enabled || fired.has(r.id) || (r.date && r.date !== today)) return false;
    const [h, m] = r.time.split(":").map(Number);
    const at = h * 60 + m;
    return mins >= at && mins - at < windowMin;
  });
}

export function nextReminder(reminders: Reminder[], now: Date): Reminder | null {
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = localIso(now);
  const on = reminders.filter((r) => r.enabled && (!r.date || r.date === today)).map((r) => {
    const [h, m] = r.time.split(":").map(Number);
    return { r, at: h * 60 + m };
  });
  const later = on.filter((x) => x.at > mins).sort((a, b) => a.at - b.at);
  if (later.length) return later[0].r;
  const first = on.sort((a, b) => a.at - b.at)[0];
  return first ? first.r : null;
}

// ---------- Weekly report ----------

export type MemberWeek = {
  m: Member;
  pct: number; // share of tasks done this week
  prevPct: number; // the week before
  activeDays: number;
  waterAvg: number;
  waterTarget: number;
  xp: number;
  best: { title: string; rate: number } | null;
  weakest: { title: string; rate: number } | null;
};

function weekOf(s: FamilyState, m: Member, endIso: string) {
  let done = 0;
  let total = 0;
  let activeDays = 0;
  let water = 0;
  let xp = 0;
  const perTask = new Map<string, { title: string; done: number; days: number }>();
  for (let i = 0; i < 7; i++) {
    const d = c.addDays(endIso, -i);
    if (d < m.createdAt) continue;
    const p = dayProgress(m, s.logs[d], d);
    done += p.done;
    total += p.total;
    if (isActiveDay(m, s.logs[d], d)) activeDays++;
    water += p.values.water ?? 0;
    xp += dayXp(m, s.logs[d], d);
    for (const t of p.tasks) {
      const e = perTask.get(t.id) ?? { title: t.title, done: 0, days: 0 };
      e.days++;
      if (isDone(t, p.values[t.id])) e.done++;
      perTask.set(t.id, e);
    }
  }
  const rates = [...perTask.values()].filter((e) => e.days > 0).map((e) => ({ title: e.title, rate: e.done / e.days }));
  rates.sort((a, b) => b.rate - a.rate);
  const days = Math.max(1, Math.min(7, c.daysBetween(m.createdAt, endIso) + 1));
  return { pct: total ? done / total : 0, activeDays, waterAvg: water / days, xp, rates };
}

export function weeklyReport(s: FamilyState, todayIso: string) {
  const members: MemberWeek[] = s.members.map((m) => {
    const w = weekOf(s, m, todayIso);
    const prev = weekOf(s, m, c.addDays(todayIso, -7));
    const best = w.rates[0] && w.rates[0].rate > 0 ? w.rates[0] : null;
    const weakest = w.rates.length > 1 && w.rates[w.rates.length - 1].rate < 1 ? w.rates[w.rates.length - 1] : null;
    return { m, pct: w.pct, prevPct: prev.pct, activeDays: w.activeDays, waterAvg: Math.round(w.waterAvg * 10) / 10, waterTarget: targets(m, todayIso).water, xp: w.xp, best, weakest };
  });
  const xp = members.reduce((a, x) => a + x.xp, 0);
  const pct = members.length ? members.reduce((a, x) => a + x.pct, 0) / members.length : 0;
  const star = [...members].sort((a, b) => b.pct - a.pct || b.xp - a.xp)[0] ?? null;
  return { from: c.addDays(todayIso, -6), to: todayIso, members, xp, pct, star };
}

export function reportText(r: ReturnType<typeof weeklyReport>, url: string): string {
  const lines = [`Our Fitly family week (${r.from} to ${r.to})`, `Family score: ${Math.round(r.pct * 100)}% of daily tasks · ${r.xp} XP`];
  if (r.star && r.members.length > 1) lines.push(`Star of the week: ${r.star.m.name}`);
  for (const x of r.members) lines.push(`${x.m.name}: ${Math.round(x.pct * 100)}% · active ${x.activeDays}/7 days${x.best ? ` · best at "${x.best.title}"` : ""}`);
  lines.push(`Make your family's plan free: ${url}`);
  return lines.join("\n");
}

// ---------- Coach (the mascot's line) ----------

export type Mood = "wave" | "cheer" | "proud" | "sleepy" | "worried";

export type DayPhase = "morning" | "afternoon" | "evening" | "night" | "working";

/**
 * Where someone is in their own day, from their routine rather than the clock alone: a night
 * shift at 3 am is "working", and someone who wakes at noon gets "morning" at 1 pm.
 */
export function dayPhase(m: Pick<Member, "routine"> | null | undefined, now: Date = new Date()): DayPhase {
  const t = now.getHours() * 60 + now.getMinutes();
  const within = (a: number, b: number) => (a <= b ? t >= a && t < b : t >= a || t < b);
  const r = m?.routine;
  const ok = (x?: string) => !!x && /^\d\d:\d\d$/.test(x);
  if (r && (isWorking(r) || r.work === "student") && ok(r.workStart) && ok(r.workEnd)) {
    const ws = toMin(r.workStart), we = toMin(r.workEnd);
    // Late or overnight hours at work: not "good night".
    if (ws !== we && within(ws, we) && (t >= 21 * 60 || t < 6 * 60)) return "working";
  }
  if (r && ok(r.wake) && ok(r.bed)) {
    const wake = toMin(r.wake), bed = toMin(r.bed);
    const awake = (bed - wake + 1440) % 1440;
    // Only trust a routine with a sensible 12 to 20 waking hours.
    if (awake >= 12 * 60 && awake <= 20 * 60) {
      if (!within(wake, bed)) return "night";
      const since = (t - wake + 1440) % 1440;
      if (since < 5 * 60) return "morning";
      if (since < 9 * 60) return "afternoon";
      return awake - since <= 60 ? "night" : "evening";
    }
  }
  const h = now.getHours();
  if (h < 5 || h >= 23) return "night";
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

export const GREETING: Record<DayPhase, string> = {
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  night: "Good night",
  working: "Working late",
};

export function coachLine(m: Member, pct: number, streak: number, hour: number, waterLeft: number, phase?: DayPhase): { mood: Mood; text: string } {
  const ph = phase ?? (hour >= 22 || hour < 5 ? "night" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening");
  if (pct >= 1) return { mood: "proud", text: `Perfect day, ${m.name}! Every task done. See you tomorrow.` };
  if (ph === "working") return { mood: "cheer", text: "Working late? Keep water nearby and stand up for 2 minutes every hour." };
  if (ph === "night") return { mood: "sleepy", text: pct > 0 ? "Great effort today. Tick what you finished, then off to bed!" : "Quick: tick anything you did today before bed." };
  if (hour >= 19 && streak >= 3 && pct < 0.4) return { mood: "worried", text: `Your ${streak}-day streak needs 3 tasks today. You can do it!` };
  if (pct >= 0.5) return { mood: "cheer", text: waterLeft > 0 ? `Halfway there! ${waterLeft} more glass${waterLeft === 1 ? "" : "es"} of water to go.` : "More than halfway. Keep going!" };
  if (pct > 0) return { mood: "cheer", text: "Nice start! Every tick earns XP." };
  if (ph === "morning") return { mood: "wave", text: `Good morning, ${m.name}! Start with a glass of water.` };
  return { mood: "wave", text: "Let's tick off the first task. A glass of water counts!" };
}

// ---------- Moving profiles between phones ----------

export const SHARE_PREFIX = "fitly1.";

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64Url(code: string): string {
  const b64 = code.replaceAll("-", "+").replaceAll("_", "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
}

/** Profiles only (no check-ins), for the link that copies a family onto another phone. */
export function encodeMembers(members: Member[]): string {
  // Health files stay out of links: they can be long and are private (sync carries them).
  return SHARE_PREFIX + toBase64Url(JSON.stringify(members.map(({ medical: _m, ...rest }) => rest)));
}

export function decodeMembers(code: string): Member[] | null {
  try {
    if (!code.startsWith(SHARE_PREFIX)) return null;
    const list = JSON.parse(fromBase64Url(code.slice(SHARE_PREFIX.length)));
    if (!Array.isArray(list)) return null;
    const ok = list.filter(
      (x) => x && typeof x.id === "string" && typeof x.name === "string" && typeof x.birthYear === "number" && typeof x.heightCm === "number" && typeof x.weightKg === "number" && x.relation in RELATIONS,
    );
    return ok.slice(0, MAX_MEMBERS).map((x) => ({ ...blankMember(x.relation, x.createdAt ?? "2026-01-01"), ...x, conditions: Array.isArray(x.conditions) ? x.conditions.filter((k: string) => k in CONDITIONS) : [] }));
  } catch {
    return null;
  }
}

/** Adds profiles that are not on this phone yet (matched by id). Returns the new state and how many were added. */
export function mergeMembers(s: FamilyState, incoming: Member[]): { state: FamilyState; added: number } {
  const have = new Set(s.members.map((m) => m.id));
  const fresh = incoming.filter((m) => !have.has(m.id)).slice(0, Math.max(0, MAX_MEMBERS - s.members.length));
  return { state: { ...s, members: [...s.members, ...fresh], activeId: s.activeId ?? fresh[0]?.id ?? null }, added: fresh.length };
}


// ---------- Cloud sync ----------

const newer = (a: FamilyState, b: FamilyState) => ((a.savedAt ?? "") >= (b.savedAt ?? "") ? a : b);

/** Check-in answers older than this are dropped when syncing, to keep the family small. */
export const HABIT_DAYS = 400;

/**
 * Merge two copies of the family (this phone and the cloud, or two phones).
 *
 * Each item is decided on its own: a tick, a profile, a reminder, a weigh-in or a growth entry
 * takes the side that changed it last (see lib/stamps.ts), and a deletion is just the newer side
 * not having it. Items neither side has stamped (data from before stamps) keep the old rules:
 * ticks keep the higher count, everything else follows the copy saved last. Deleted members stay
 * deleted.
 */
export function mergeFamily(local: FamilyState, remote: FamilyState, today = new Date()): FamilyState {
  const win = newer(local, remote);
  const lose = win === local ? remote : local;
  const sa = local.stamps;
  const sb = remote.stamps;
  const removed = [...new Set([...(local.removed ?? []), ...(remote.removed ?? [])])];
  const gone = new Set(removed);
  /** For one stamped item: the copy from the side that changed it last (undefined = deleted). */
  const pick = <T,>(key: string, a: T | undefined, b: T | undefined, legacy: () => T | undefined): T | undefined => {
    const side = newerSide(keyStamp(sa, key), keyStamp(sb, key));
    return side === "a" ? a : side === "b" ? b : legacy();
  };

  // Profiles: in the saved-last copy's order, then any only the other side has.
  const members: Member[] = [];
  const others = new Map<string, Member>();
  const byIdA = new Map(local.members.map((m) => [m.id, m]));
  const byIdB = new Map(remote.members.map((m) => [m.id, m]));
  const seen = new Set<string>();
  for (const m of [...win.members, ...lose.members]) {
    if (seen.has(m.id) || gone.has(m.id)) continue;
    seen.add(m.id);
    const a = byIdA.get(m.id);
    const b = byIdB.get(m.id);
    // A profile only one side has is new there (deletions travel in "removed"), so keep it.
    const chosen = a && b ? pick(`m:${m.id}`, a, b, () => (win === local ? a : b))! : (a ?? b)!;
    const other = chosen === a ? b : a;
    const md = other ? mergeMedical(chosen.medical, other.medical) : chosen.medical;
    members.push(md && md !== chosen.medical ? { ...chosen, medical: md } : chosen);
    if (other) others.set(m.id, other);
  }
  members.splice(MAX_MEMBERS);
  // Who is linked to which Google account is set on that person's own phone, so it travels on its
  // own clock: an older copy of the family never wipes a newer link (or unlink) and its photo.
  for (let i = 0; i < members.length; i++) {
    const other = others.get(members[i].id);
    if (other && (other.linkedAt ?? "") > (members[i].linkedAt ?? "")) {
      const { account: _a, photo: _p, linkedAt: _l, ...rest } = members[i];
      members[i] = { ...rest, ...(other.account ? { account: other.account, photo: other.photo } : {}), linkedAt: other.linkedAt };
    }
  }
  const owners = new Map<string, string>();
  for (let i = 0; i < members.length; i++) {
    const a = members[i].account;
    if (!a) continue;
    const prev = owners.get(a);
    const keepThis = !prev || (members[i].linkedAt ?? "") > (members.find((x) => x.id === prev)?.linkedAt ?? "");
    if (prev && keepThis) {
      const j = members.findIndex((x) => x.id === prev);
      const { account: _a, photo: _p, ...rest } = members[j];
      members[j] = rest;
    }
    if (keepThis) owners.set(a, members[i].id);
    else {
      const { account: _a, photo: _p, ...rest } = members[i];
      members[i] = rest;
    }
  }
  const keep = new Set(members.map((m) => m.id));

  // Ticks, per cell: the side that changed it last; unstamped cells keep the higher count.
  const logs: Record<string, DayLog> = {};
  for (const date of new Set([...Object.keys(local.logs ?? {}), ...Object.keys(remote.logs ?? {})])) {
    const da = local.logs?.[date];
    const db = remote.logs?.[date];
    for (const mid of new Set([...Object.keys(da ?? {}), ...Object.keys(db ?? {})])) {
      if (!keep.has(mid)) continue;
      const ta = da?.[mid];
      const tb = db?.[mid];
      for (const task of new Set([...Object.keys(ta ?? {}), ...Object.keys(tb ?? {})])) {
        const va = typeof ta?.[task] === "number" ? ta[task] : undefined;
        const vb = typeof tb?.[task] === "number" ? tb[task] : undefined;
        if (va === undefined && vb === undefined) continue;
        const side = newerSide(tickStamp(sa, date, mid, task), tickStamp(sb, date, mid, task));
        const v = side === "a" ? va ?? 0 : side === "b" ? vb ?? 0 : Math.max(va ?? 0, vb ?? 0);
        ((logs[date] ??= {})[mid] ??= {})[task] = v;
      }
    }
  }

  // Weigh-ins and growth entries, per member and date.
  const byDate = <E extends { date: string }>(kind: string, a?: Record<string, E[]>, b?: Record<string, E[]>, legacy?: (x: E | undefined, y: E | undefined) => E | undefined) => {
    const out: Record<string, E[]> = {};
    for (const mid of keep) {
      const x = new Map((a?.[mid] ?? []).map((e) => [e.date, e]));
      const y = new Map((b?.[mid] ?? []).map((e) => [e.date, e]));
      const list: E[] = [];
      for (const date of new Set([...x.keys(), ...y.keys()])) {
        const wx = win === local ? x.get(date) : y.get(date);
        const lx = win === local ? y.get(date) : x.get(date);
        const e = pick(`${kind}:${mid}:${date}`, x.get(date), y.get(date), () => (legacy ? legacy(wx, lx) : wx ?? lx));
        if (e) list.push(e);
      }
      if (list.length) out[mid] = list.sort((p, q) => p.date.localeCompare(q.date));
    }
    return out;
  };
  const weights = byDate("w", local.weights, remote.weights);
  const growthAll = byDate("g", local.growth, remote.growth, (w, l) => (w || l ? ({ ...l, ...w } as GrowthEntry) : undefined));
  for (const mid of Object.keys(growthAll)) growthAll[mid] = growthAll[mid].slice(-200);

  // Check-in answers: per member per day, the side answered most recently wins (meal times are
  // combined per meal). Very old ones go.
  const habitCutoff = new Date(today.getTime() - HABIT_DAYS * 864e5).toISOString().slice(0, 10);
  const habits: Record<string, Record<string, Habit>> = {};
  for (const src of [lose.habits, win.habits])
    for (const [date, day] of Object.entries(src ?? {}))
      for (const [mid, h] of Object.entries(day ?? {})) {
        if (date < habitCutoff || !keep.has(mid) || !h) continue;
        const prev = habits[date]?.[mid];
        const [older, newer] = !prev || (h.at ?? "") >= (prev.at ?? "") ? [prev, h] : [h, prev];
        // Meal times answered on different phones (lunch on one, dinner on the other) are both kept,
        // and so are "can't fill in" marks.
        const meals = older?.meals || newer.meals ? { ...older?.meals, ...newer.meals } : undefined;
        const skip = older?.skip?.length || newer.skip?.length ? [...new Set([...(older?.skip ?? []), ...(newer.skip ?? [])])] : undefined;
        // Last night's sleep answered on the other phone is kept too.
        const sleep = !newer.bed && older?.bed ? { bed: older.bed, wake: older.wake } : {};
        (habits[date] ??= {})[mid] = { ...newer, ...sleep, ...(meals ? { meals } : {}), ...(skip ? { skip } : {}) };
      }

  // Reminders, per id, in the saved-last copy's order. Unstamped: the saved-last list decides.
  const remA = new Map(local.reminders.map((r) => [r.id, r]));
  const remB = new Map(remote.reminders.map((r) => [r.id, r]));
  const remWin = win === local ? remA : remB;
  const reminders: Reminder[] = [];
  for (const id of new Set([...win.reminders.map((r) => r.id), ...lose.reminders.map((r) => r.id)])) {
    const r = pick(`r:${id}`, remA.get(id), remB.get(id), () => remWin.get(id));
    if (r) reminders.push(r.memberId && !keep.has(r.memberId) ? { ...r, memberId: null } : r);
  }

  const activeId = local.activeId && keep.has(local.activeId) ? local.activeId : members[0]?.id ?? null;
  const region = pick("region", local.region, remote.region, () => win.region ?? lose.region);
  const nudgeLevel = pick("nudge", local.nudgeLevel, remote.nudgeLevel, () => win.nudgeLevel ?? lose.nudgeLevel);
  const stamps = mergeStamps(sa, sb, today);
  return {
    version: 1, members, activeId, logs, weights, reminders, savedAt: win.savedAt, removed, habits, checkins: true,
    nudges: win.nudges || lose.nudges ? true : undefined,
    nudgeLevel: nudgeLevel ?? win.nudgeLevel ?? lose.nudgeLevel,
    region,
    shares: Math.max(win.shares ?? 0, lose.shares ?? 0) || undefined,
    setup: union(win.setup, lose.setup),
    shopping: mergeShopping(win.shopping, lose.shopping),
    challenges: mergeChallenges(win.challenges, lose.challenges),
    growth: Object.keys(growthAll).length ? growthAll : undefined,
    diary: mergeDiary(win.diary, lose.diary, keep),
    kitchen: (win.kitchen?.at ?? "") >= (lose.kitchen?.at ?? "") ? win.kitchen ?? lose.kitchen : lose.kitchen,
    ...(stamps ? { stamps } : {}),
  };
}

function union(a?: string[], b?: string[]): string[] | undefined {
  const all = [...new Set([...(a ?? []), ...(b ?? [])])].sort();
  return all.length ? all : undefined;
}

/** True when two copies hold the same data (ignoring which member is open on this phone). */
export function sameFamily(a: FamilyState, b: FamilyState): boolean {
  const strip = (s: FamilyState) => JSON.stringify({ ...s, activeId: null, savedAt: null });
  return strip(a) === strip(b);
}
