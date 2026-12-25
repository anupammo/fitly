// Routine check-ups for each person, by age, sex and health conditions, and when each is next due.
// Intervals follow common Indian practice (the national NCD screening for people 30+: BP, sugar,
// and oral, breast and cervical cancer every 5 years) and widely used guidance. They are a
// reminder to ask the doctor, not a prescription: a doctor's own schedule always comes first.
import { addDays } from "./calculators";
import { ageOf, type Member } from "./family";
import { liveHistory, type HealthEntry } from "./medical";

export type Checkup = {
  id: string;
  emoji: string;
  title: string;
  why: string;
  /** Months between checks for this person, or null when it does not apply. */
  every: (m: Member, age: number) => number | null;
};

const has = (m: Member, c: Member["conditions"][number]) => m.conditions.includes(c);
const female = (m: Member) => m.sex === "female";
const smokes = (m: Member) => m.medical?.lifestyle?.smoke === "yes";

export const CHECKUPS: Checkup[] = [
  { id: "bp", emoji: "🩺", title: "Blood pressure check", why: "High BP has no symptoms but damages the heart, brain and kidneys.", every: (m, a) => (a < 18 ? null : has(m, "bp") ? 3 : a >= 40 ? 6 : 12) },
  {
    id: "sugar", emoji: "🩸", title: "Blood sugar (fasting sugar or HbA1c)", why: "Finds diabetes and pre-diabetes early, when habits can still turn it around.",
    every: (m, a) => (has(m, "diabetes") ? 3 : a >= 30 || has(m, "pcos") || has(m, "bp") || m.medical?.lifestyle?.family?.includes("diabetes") ? 12 : a >= 18 ? 36 : null),
  },
  { id: "lipid", emoji: "🫀", title: "Cholesterol (lipid profile)", why: "High LDL cholesterol silently clogs arteries.", every: (m, a) => (a < 20 ? null : a >= 40 || has(m, "diabetes") || has(m, "bp") || has(m, "heart") ? 12 : 60) },
  { id: "kidney", emoji: "🫘", title: "Kidney tests (creatinine, urine protein)", why: "Diabetes and high BP can harm the kidneys without warning signs.", every: (m) => (has(m, "diabetes") || has(m, "bp") ? 12 : null) },
  { id: "ecg", emoji: "📈", title: "ECG", why: "Checks the heart's rhythm, as your doctor advised.", every: (m, a) => (has(m, "heart") ? 12 : a >= 45 && (has(m, "diabetes") || has(m, "bp")) ? 12 : null) },
  { id: "thyroid", emoji: "🦋", title: "Thyroid test (TSH)", why: "To keep the thyroid dose right.", every: (m) => (has(m, "thyroid") ? 12 : has(m, "pregnant") ? 9 : null) },
  { id: "cbc", emoji: "🧪", title: "Haemoglobin (CBC) for anaemia", why: "Anaemia is very common in Indian women and causes tiredness and breathlessness.", every: (m, a) => (female(m) && a >= 15 && a <= 50 ? 12 : a >= 60 ? 24 : null) },
  { id: "eye", emoji: "👁️", title: "Eye check", why: "Glasses, cataract, glaucoma and diabetic eye damage are easier to treat early.", every: (m, a) => (has(m, "diabetes") ? 12 : a >= 3 && a < 18 ? 24 : a >= 40 ? 24 : null) },
  { id: "dental", emoji: "🦷", title: "Dental check", why: "Cavities and gum disease are painless at first.", every: (m, a) => (a >= 2 ? 12 : null) },
  { id: "oral", emoji: "👄", title: "Mouth cancer check", why: "Tobacco and supari raise the risk; a quick look by a doctor or dentist finds it early.", every: (m, a) => (a < 30 ? null : smokes(m) ? 12 : 60) },
  { id: "breast", emoji: "🎀", title: "Breast check by a doctor", why: "Finds lumps early. Also check yourself once a month.", every: (m, a) => (female(m) && a >= 30 && a <= 65 ? 60 : null) },
  { id: "cervical", emoji: "🌸", title: "Cervical cancer screening (VIA, Pap or HPV)", why: "Cervical cancer is preventable when found early.", every: (m, a) => (female(m) && a >= 30 && a <= 65 ? 60 : null) },
  { id: "foot", emoji: "🦶", title: "Diabetic foot check", why: "Numb feet hide small wounds that can turn serious.", every: (m) => (has(m, "diabetes") ? 12 : null) },
  { id: "bone", emoji: "🦴", title: "Bone density (DEXA)", why: "Weak bones break easily in a fall.", every: (m, a) => ((female(m) && a >= 65) || a >= 70 ? 24 : null) },
  { id: "hearing", emoji: "👂", title: "Hearing check", why: "Hearing loss creeps in slowly and isolates people.", every: (m, a) => (a >= 60 ? 24 : null) },
  { id: "flu", emoji: "💉", title: "Flu vaccine", why: "Protects older people and those with diabetes or heart disease from serious flu.", every: (m, a) => (a >= 65 || has(m, "diabetes") || has(m, "heart") || has(m, "pregnant") ? 12 : null) },
  { id: "child", emoji: "🧒", title: "Child health check (growth, vaccines)", why: "Tracks growth and keeps vaccines on time.", every: (m, a) => (a < 5 ? 6 : a < 18 ? 12 : null) },
  { id: "antenatal", emoji: "🤰", title: "Pregnancy check-up", why: "Regular visits keep mother and baby safe.", every: (m) => (has(m, "pregnant") ? 1 : null) },
];

export type CheckupStatus = {
  c: Checkup;
  months: number;
  last: HealthEntry | null;
  due: string | null; // null when never recorded
  state: "overdue" | "soon" | "ok" | "unknown";
};

const addMonths = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
};

/** The check-ups for one person, most urgent first. */
export function checkupPlan(m: Member, today: string): CheckupStatus[] {
  const age = ageOf(m, today);
  const hist = liveHistory(m);
  const out: CheckupStatus[] = [];
  for (const c of CHECKUPS) {
    const months = c.every(m, age);
    if (!months) continue;
    const last = hist.find((e) => e.checkup === c.id) ?? null;
    const due = last ? addMonths(last.date, months) : null;
    const state = !due ? "unknown" : due <= today ? "overdue" : due <= addDays(today, 30) ? "soon" : "ok";
    out.push({ c, months, last, due, state });
  }
  const rank = { overdue: 0, unknown: 1, soon: 2, ok: 3 };
  return out.sort((a, b) => rank[a.state] - rank[b.state] || (a.due ?? "").localeCompare(b.due ?? ""));
}

/** How often, in words. */
export function everyText(months: number): { text: string; n?: number } {
  if (months === 1) return { text: "Every month" };
  if (months < 12) return { text: "Every {n} months", n: months };
  if (months === 12) return { text: "Every year" };
  return { text: "Every {n} years", n: months / 12 };
}

/** Check-ups that need attention now: overdue, or never recorded. */
export const checkupsDue = (m: Member, today: string) => checkupPlan(m, today).filter((x) => x.state === "overdue" || x.state === "unknown");
