// Turns the day's check-in answers (sleep, work, sitting, sport) into personal tips.
// Pure functions, unit-tested; text is English and translated at display time.
import { addDays } from "./calculators";
import { ageOf, bedTarget, isWorking, SPORTS, stageOf, targets, type FamilyState, type Habit, type IconName, type Member } from "./family";

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Hours between bedtime and wake-up, across midnight. */
export function sleptHours(bed?: string, wake?: string): number | null {
  if (!bed || !wake) return null;
  const d = (toMin(wake) - toMin(bed) + 1440) % 1440;
  return d === 0 ? null : Math.round((d / 60) * 10) / 10;
}

/** Bedtime as minutes after 18:00, so 23:30 and 00:30 compare the right way round. */
const lateness = (bed: string) => (toMin(bed) - 18 * 60 + 1440) % 1440;

export type WeekHabits = {
  days: number; // days with any answer
  sleepAvg: number | null;
  bedSpread: number | null; // minutes between earliest and latest bedtime
  lateBeds: number; // nights after midnight
  workAvg: number | null;
  sitAvg: number | null;
  sportDays: number;
  sportMinutes: number;
  waterAvg: number | null;
};

export function weekHabits(s: FamilyState, m: Member, todayIso: string): WeekHabits {
  const hs: Habit[] = [];
  const water: number[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(todayIso, -i);
    const h = s.habits?.[d]?.[m.id];
    if (h) hs.push(h);
    const w = s.logs[d]?.[m.id]?.water;
    if (typeof w === "number" && (i > 0 || w > 0)) water.push(w);
  }
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
  const sleeps = hs.map((h) => sleptHours(h.bed, h.wake)).filter((x): x is number => x !== null);
  const beds = hs.map((h) => h.bed).filter((x): x is string => !!x).map(lateness);
  const sport = hs.filter((h) => (h.minutes ?? 0) >= 15);
  return {
    days: hs.length,
    sleepAvg: avg(sleeps),
    bedSpread: beds.length >= 3 ? Math.max(...beds) - Math.min(...beds) : null,
    lateBeds: beds.filter((b) => b >= 6 * 60 && b < 14 * 60).length,
    workAvg: avg(hs.map((h) => h.work).filter((x): x is number => typeof x === "number")),
    sitAvg: avg(hs.map((h) => h.sit).filter((x): x is number => typeof x === "number")),
    sportDays: sport.length,
    sportMinutes: sport.reduce((a, h) => a + (h.minutes ?? 0), 0),
    waterAvg: water.length >= 2 ? avg(water) : null,
  };
}

export type Insight = { key: string; icon: IconName; title: string; text: string; vars?: Record<string, string | number> };

/** Tips for this member, most useful first. Always returns at least one. */
export function insights(s: FamilyState, m: Member, todayIso: string): Insight[] {
  const t = targets(m, todayIso);
  const w = weekHabits(s, m, todayIso);
  const r = m.routine;
  const grown = stageOf(ageOf(m, todayIso)) === "adult" || stageOf(ageOf(m, todayIso)) === "senior";
  const out: Insight[] = [];

  if (w.days === 0)
    out.push({
      key: "start",
      icon: "bell",
      title: "Answer today's quick check-ins",
      text: "Fitly asks about sleep, water, work and workouts during the day. Two taps each, and your answers turn into tips made for you.",
    });

  if (w.sleepAvg !== null && w.sleepAvg < t.sleep[0])
    out.push({
      key: "sleep-short",
      icon: "moon",
      title: "You slept {n} h a night this week",
      text: "Aim for {a} to {b} hours. To wake up on time, be in bed by {time}.",
      vars: { n: w.sleepAvg, a: t.sleep[0], b: t.sleep[1], time: bedTarget(m, t) },
    });
  if (w.lateBeds >= 2)
    out.push({ key: "sleep-late", icon: "moon", title: "Late nights: {n} this week", text: "Going to bed after midnight cuts deep sleep. Start winding down 30 minutes earlier tonight.", vars: { n: w.lateBeds } });
  else if (w.bedSpread !== null && w.bedSpread > 90)
    out.push({ key: "sleep-spread", icon: "moon", title: "Your bedtime changes a lot", text: "Going to bed within the same 30 minutes every night, weekends too, makes sleep deeper and mornings easier." });

  if (w.sitAvg !== null && w.sitAvg >= 7)
    out.push({ key: "sitting", icon: "steps", title: "You sit about {n} hours a day", text: "Stand up and walk for 5 minutes every hour, take calls standing and use the stairs. It protects your back, sugar and heart.", vars: { n: w.sitAvg } });
  if (w.workAvg !== null && w.workAvg >= 10)
    out.push({ key: "long-work", icon: "heart", title: "Long days: about {n} hours of work", text: "Block 30 minutes for a walk or your sport, eat on time, and keep screens off before bed.", vars: { n: w.workAvg } });

  if (r && r.sports.length && r.days > 0 && w.days >= 3 && w.sportDays < r.days)
    out.push({
      key: "routine-gap",
      icon: "dumbbell",
      title: "{a} of your {b} workout days this week",
      text: "Book your next session now: {sport}. Even 20 minutes keeps the habit alive.",
      vars: { a: w.sportDays, b: r.days, sport: SPORTS[r.sports[0]] },
    });
  if (r?.membership && w.days >= 3 && w.sportDays < 2)
    out.push({ key: "membership", icon: "dumbbell", title: "Make the most of your membership", text: "Two visits this week will pay off. Put them in your calendar now, with a friend if you can." });
  if (grown && (!r || r.sports.length === 0 || r.days === 0))
    out.push({ key: "pick-sport", icon: "dumbbell", title: "Pick a sport or workout you enjoy", text: "Badminton, cricket, yoga, the gym or a brisk walk: 30 minutes, 3 days a week. Add it to your profile and Fitly will remind you." });
  if (r && isWorking(r) && r.work === "desk" && (w.sitAvg === null || w.sitAvg < 7) && grown)
    out.push({ key: "desk", icon: "steps", title: "Desk job? Break up the sitting", text: "A 5-minute walk every hour at work burns more than one long walk and keeps your back healthy." });

  if (w.waterAvg !== null && w.waterAvg < t.water * 0.7)
    out.push({ key: "water", icon: "water", title: "Water is low: about {a} of {b} glasses", text: "Keep a bottle in sight and drink a glass with every meal and every break.", vars: { a: w.waterAvg, b: t.water } });

  if (out.length === 0 || (out.length === 1 && out[0].key === "desk"))
    out.push({ key: "great", icon: "trophy", title: "Great habits this week", text: "Sleep, water and activity are on track. Keep the same routine, and try one new sport or a longer walk this weekend." });
  return out;
}
