// Children's growth against the WHO references: z-scores, percentiles and plain-language notes.
// LMS method as in WHO anthro/anthroplus: linear interpolation between monthly rows, and the
// "restricted" formula for weight and BMI beyond ±3 SD. A screening aid, not a diagnosis.
import { WHO, type Indicator, type LMSRow } from "@/data/whoGrowth";

export type Sex = "male" | "female";
export type { Indicator };

export const INDICATORS: Record<Indicator, { label: string; unit: string; maxMonths: number }> = {
  hfa: { label: "Height for age", unit: "cm", maxMonths: 228 },
  wfa: { label: "Weight for age", unit: "kg", maxMonths: 120 },
  bfa: { label: "BMI for age", unit: "kg/m²", maxMonths: 228 },
};

/** Whole and fractional months between a birth date and a date (both YYYY-MM-DD). */
export function ageMonths(birth: string, on: string): number {
  const days = (Date.parse(`${on}T00:00:00Z`) - Date.parse(`${birth}T00:00:00Z`)) / 86400000;
  return days / 30.4375;
}

export function lms(ind: Indicator, sex: Sex, months: number): [number, number, number] | null {
  const rows: LMSRow[] = WHO[ind][sex];
  if (months < 0 || months > rows[rows.length - 1][0]) return null;
  const i = Math.floor(months);
  const a = rows[i];
  const b = rows[Math.min(i + 1, rows.length - 1)];
  const f = months - i;
  return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f];
}

const valueAt = (L: number, M: number, S: number, z: number) => (L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L));

export function zScore(ind: Indicator, sex: Sex, months: number, value: number): number | null {
  const p = lms(ind, sex, months);
  if (!p || !(value > 0)) return null;
  const [L, M, S] = p;
  let z = L === 0 ? Math.log(value / M) / S : (Math.pow(value / M, L) - 1) / (L * S);
  if (ind !== "hfa") {
    // WHO restricted application of the LMS method for the skewed weight-based indicators.
    if (z > 3) {
      const sd3 = valueAt(L, M, S, 3);
      z = 3 + (value - sd3) / (sd3 - valueAt(L, M, S, 2));
    } else if (z < -3) {
      const sd3 = valueAt(L, M, S, -3);
      z = -3 - (sd3 - value) / (valueAt(L, M, S, -2) - sd3);
    }
  }
  return z;
}

/** Normal cumulative distribution (Abramowitz–Stegun 26.2.17), as a percentage. */
export function percentile(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return (z > 0 ? 1 - p : p) * 100;
}

/** The measurement at a given z (for drawing the percentile curves). */
export function curveValue(ind: Indicator, sex: Sex, months: number, z: number): number | null {
  const p = lms(ind, sex, months);
  return p ? valueAt(p[0], p[1], p[2], z) : null;
}

/** z for the 3rd, 15th, 50th, 85th and 97th percentiles. */
export const BANDS: [string, number][] = [
  ["3rd", -1.881],
  ["15th", -1.036],
  ["50th", 0],
  ["85th", 1.036],
  ["97th", 1.881],
];

export type Note = { tone: "ok" | "watch" | "doctor"; text: string };

/** WHO cut-offs in plain words. Under 5: WHO 2006 standards; 5–19: WHO 2007 reference. */
export function growthNote(ind: Indicator, z: number, months: number): Note {
  const under5 = months < 60;
  if (ind === "hfa") {
    if (z < -3) return { tone: "doctor", text: "Much shorter than most children this age. Please show the paediatrician." };
    if (z < -2) return { tone: "doctor", text: "Shorter than most children this age (stunting). Talk to your paediatrician about food and growth." };
    if (z > 3) return { tone: "watch", text: "Much taller than most children this age. Usually fine; mention it at the next check-up." };
    return { tone: "ok", text: "Height is in the healthy range for this age." };
  }
  if (ind === "wfa") {
    if (z < -3) return { tone: "doctor", text: "Severely underweight for this age. Please see a doctor soon." };
    if (z < -2) return { tone: "doctor", text: "Underweight for this age. Talk to your paediatrician about meals and snacks." };
    if (z > 2) return { tone: "watch", text: "Heavier than most children this age. Check BMI for age to see if weight fits height." };
    return { tone: "ok", text: "Weight is in the healthy range for this age." };
  }
  // BMI for age
  if (z < -3) return { tone: "doctor", text: under5 ? "Severely wasted (very thin for height). Please see a doctor soon." : "Severely thin for this age. Please see a doctor soon." };
  if (z < -2) return { tone: "doctor", text: under5 ? "Wasted (thin for height). Talk to your paediatrician." : "Thin for this age. Talk to your paediatrician about meals." };
  if (under5) {
    if (z > 3) return { tone: "doctor", text: "Obese for this age. Talk to your paediatrician." };
    if (z > 2) return { tone: "watch", text: "Overweight for this age. More play, fewer sweets and fried snacks." };
    if (z > 1) return { tone: "watch", text: "At risk of overweight. Keep an eye on sweets and screen time." };
  } else {
    if (z > 2) return { tone: "doctor", text: "Obese for this age. Talk to your paediatrician; small family changes help most." };
    if (z > 1) return { tone: "watch", text: "Overweight for this age. More outdoor play, fewer sugary drinks and fried snacks." };
  }
  return { tone: "ok", text: "BMI is in the healthy range for this age." };
}

export type GrowthEntry = { date: string; cm?: number; kg?: number };

/** Merge two phones' entries per member: one entry per date, the newer side's value wins. */
export function mergeGrowth(
  win: Record<string, GrowthEntry[]> | undefined,
  lose: Record<string, GrowthEntry[]> | undefined,
  keep: Set<string>,
): Record<string, GrowthEntry[]> | undefined {
  const out: Record<string, GrowthEntry[]> = {};
  for (const mid of keep) {
    const by = new Map<string, GrowthEntry>();
    for (const e of lose?.[mid] ?? []) by.set(e.date, e);
    for (const e of win?.[mid] ?? []) by.set(e.date, { ...by.get(e.date), ...e });
    if (by.size) out[mid] = [...by.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-200);
  }
  return Object.keys(out).length ? out : undefined;
}

export const bmiOf = (kg: number, cm: number) => kg / Math.pow(cm / 100, 2);
