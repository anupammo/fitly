// Period tracking from the days marked in "How was today?": cycle starts, average cycle length, the
// next expected date, and whether cycles look irregular enough to mention to a doctor.
import { addDays } from "./calculators";
import type { FamilyState, Member } from "./family";

export type Cycles = { starts: string[]; lengths: number[]; avg: number | null; next: string | null; irregular: boolean; periodDays: number | null };

const diff = (a: string, b: string) => Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 86400000);

export function cycles(s: FamilyState, m: Member): Cycles {
  const days = Object.entries(s.habits ?? {})
    .filter(([, h]) => h?.[m.id]?.period)
    .map(([d]) => d)
    .sort();
  // A new period starts after at least 10 days without one.
  const starts: string[] = [];
  const runs: number[] = [];
  let prev: string | null = null;
  for (const d of days) {
    if (!prev || diff(prev, d) > 10) {
      starts.push(d);
      runs.push(1);
    } else runs[runs.length - 1] += diff(prev, d) === 1 ? 1 : diff(prev, d);
    prev = d;
  }
  const lengths = starts.slice(1).map((d, i) => diff(starts[i], d)).filter((n) => n >= 15 && n <= 90);
  const recent = lengths.slice(-6);
  const avg = recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null;
  const next = avg && starts.length ? addDays(starts[starts.length - 1], avg) : null;
  const irregular = recent.length >= 2 && (recent.some((n) => n < 21 || n > 35) || Math.max(...recent) - Math.min(...recent) > 9);
  const periodDays = runs.length ? Math.round(runs.slice(-6).reduce((a, b) => a + b, 0) / Math.min(6, runs.length)) : null;
  return { starts, lengths, avg, next, irregular, periodDays };
}
