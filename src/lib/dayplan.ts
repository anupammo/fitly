// Today's activity plan (what, from when to when) with warm-up, cool-down and recovery advice,
// and daily medicines with a reminder at each dose and a taken / skipped log.
// Stored in the diary (diary.ts) so both sync between phones like meals and workouts.
import type { FamilyState, Member, Reminder } from "./family";
import { liveEntries, MOVES, newId, recovery, type Diary, type MoveKind } from "./diary";

// ---------- Activity plan ----------

export type PlanSport = MoveKind | "rest";
export type PlanEntry = { id: string; sport: PlanSport; start: string; end: string; at: string; gone?: boolean; status?: "done" | "skipped" };

/** Offered in this order; the person's own sports from their routine come first. */
export const PLAN_SPORTS: MoveKind[] = ["gym", "badminton", "tabletennis", "yoga", "running", "walking", "cycling", "swimming", "cricket", "football", "tennis", "dance", "homeworkout", "skipping", "other"];

export const SPORT_EMOJI: Record<PlanSport, string> = {
  walking: "🚶", running: "🏃", cricket: "🏏", football: "⚽", badminton: "🏸", tabletennis: "🏓", tennis: "🎾", yoga: "🧘", gym: "🏋️",
  swimming: "🏊", cycling: "🚴", dance: "💃", kabaddi: "🤼", basketball: "🏀", volleyball: "🏐", homeworkout: "💪", other: "🏅",
  play: "🤸", skipping: "🪢", stretching: "🙆", rest: "🛌",
};

export const planName = (sport: PlanSport) => (sport === "running" ? "Jogging" : sport === "rest" ? "Rest day" : MOVES[sport]);

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const hhmm = (mins: number) => {
  const m = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const validTime = (t: unknown): t is string => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

export const planMinutes = (p: Pick<PlanEntry, "start" | "end">) => {
  const d = toMin(p.end) - toMin(p.start);
  return d > 0 ? d : d + 1440;
};

/** Where a session is relative to now: later today, starting within 30 minutes, on now, or over. */
export function planPhase(p: Pick<PlanEntry, "start" | "end">, now: Date): "later" | "soon" | "now" | "over" {
  const n = now.getHours() * 60 + now.getMinutes();
  const s = toMin(p.start);
  const e = s + planMinutes(p);
  if (n >= e) return "over";
  if (n >= s) return "now";
  return s - n <= 30 ? "soon" : "later";
}

export function plansFor(d: Diary | undefined, date: string, memberId: string): PlanEntry[] {
  return liveEntries(d?.[date]?.[memberId]?.plans).sort((a, b) => a.start.localeCompare(b.start));
}

/** A sensible start time from the routine: their workout time, else morning or evening. */
export function suggestStart(m: Member): string {
  const w = m.day?.workoutAt ?? m.day?.sportAt;
  if (validTime(w)) return w;
  return m.routine?.when === "evening" ? "18:30" : "06:30";
}

/** The usual end time: their workout end, else an hour after the start. */
export function suggestEnd(m: Member, start: string): string {
  const e = m.day?.workoutEnd;
  if (validTime(e) && m.day?.workoutAt === start && toMin(e) > toMin(start)) return e;
  return hhmm(toMin(start) + 60);
}

export function addPlan(d: Diary | undefined, date: string, memberId: string, sport: PlanSport, start: string, end: string, now = new Date().toISOString()): Diary {
  const day = d?.[date]?.[memberId] ?? {};
  // A rest day replaces any sessions; a session replaces a rest day.
  const plans = (day.plans ?? []).map((p) => (!p.gone && (sport === "rest" || p.sport === "rest") ? { ...p, gone: true, at: now } : p));
  const e: PlanEntry = { id: newId(), sport, start, end, at: now };
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, plans: [...plans, e] } } };
}

export function setPlan(d: Diary | undefined, date: string, memberId: string, id: string, change: Partial<Pick<PlanEntry, "status" | "gone" | "start" | "end">>, now = new Date().toISOString()): Diary {
  const day = d?.[date]?.[memberId];
  if (!day?.plans) return d ?? {};
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, plans: day.plans.map((p) => (p.id === id ? { ...p, ...change, at: now } : p)) } } };
}

type Group = "racket" | "run" | "walk" | "cycle" | "swim" | "strength" | "yoga" | "team" | "dance";
const GROUP: Partial<Record<PlanSport, Group>> = {
  badminton: "racket", tabletennis: "racket", tennis: "racket", running: "run", walking: "walk", cycling: "cycle", swimming: "swim",
  gym: "strength", homeworkout: "strength", skipping: "run", yoga: "yoga", stretching: "yoga", cricket: "team", football: "team",
  basketball: "team", volleyball: "team", kabaddi: "team", dance: "dance", play: "team",
};

const WARM: Record<Group, string[]> = {
  racket: ["Wrist and ankle circles, 10 each side", "10 side steps and 10 lunges each way", "Shadow swings: 20 light shots before you play hard"],
  run: ["Leg swings, 10 each leg", "High knees and heel kicks, 30 seconds each", "Start with 5 minutes of easy jogging"],
  walk: ["Start slowly for the first 3 to 5 minutes", "Ankle circles and calf raises, 10 each"],
  cycle: ["Pedal easy for the first 5 minutes", "Hip circles and leg swings, 10 each"],
  swim: ["Arm swings and shoulder rolls before you get in", "Swim one easy lap before you speed up"],
  strength: ["5 minutes of light cardio: skipping, cycling or brisk walking", "10 bodyweight squats and 10 push-ups", "Do a light warm-up set before each heavy exercise"],
  yoga: ["Sit quietly and breathe slowly for a minute", "Gentle neck, shoulder and wrist rolls", "Begin with 2 or 3 slow surya namaskar rounds"],
  team: ["Jog around the ground for 5 minutes", "Leg swings, lunges and side shuffles", "3 or 4 short sprints at half speed"],
  dance: ["March and sway to a slow song for 3 minutes", "Hip, shoulder and ankle circles"],
};
const COOL: Record<Group, string[]> = {
  racket: ["Stretch calves, thighs and shoulders, 30 seconds each", "Wrist and forearm stretch"],
  run: ["Calf, hamstring and thigh stretches, 30 seconds each", "Hip flexor stretch on each side"],
  walk: ["Calf and thigh stretches, 30 seconds each"],
  cycle: ["Thigh, hip and lower back stretches, 30 seconds each"],
  swim: ["One slow, easy lap", "Shoulder and chest stretch"],
  strength: ["Stretch each muscle you trained, 30 seconds each", "Gently massage any tight spots"],
  yoga: ["End with 5 minutes of shavasana"],
  team: ["Light jog, then walk", "Thigh, calf and groin stretches, 30 seconds each"],
  dance: ["Slow side bends and shoulder stretches"],
};

/** Steps before a session, in English (translated on screen). */
export function warmUp(sport: PlanSport): string[] {
  if (sport === "rest") return [];
  const g = GROUP[sport];
  return ["Drink a glass of water 30 minutes before", ...(g ? WARM[g] : ["2 minutes of marching on the spot", "10 arm circles each way", "Slow neck and shoulder rolls"])];
}

/** Cool-down, rest and habits after a session. */
export function afterSession(sport: PlanSport, minutes: number): { cool: string[]; rest: string[]; habits: { text: string; vars?: Record<string, number> }[] } {
  if (sport === "rest")
    return { cool: [], rest: ["A rest day helps muscles repair. A gentle walk or stretch is still good"], habits: [{ text: "Sleep 7 to 9 hours tonight: your body recovers while you sleep" }] };
  const g = GROUP[sport];
  const cool = ["Walk slowly for 5 minutes until your breathing settles", ...(g ? COOL[g] : ["Stretch your legs, back and shoulders, 30 seconds each"])];
  const rest: string[] = [];
  if (g === "strength") rest.push("Give the same muscles 48 hours before training them hard again");
  else if (minutes >= 60) rest.push("Keep tomorrow light if you feel sore: a walk or yoga");
  rest.push("Sharp pain, chest pain or dizziness? Stop, rest and see a doctor if it continues");
  const glasses = recovery(minutes)?.glasses ?? 1;
  const habits = [
    { text: "Drink {n} glasses of water over the next hour", vars: { n: glasses } },
    { text: "Eat something with protein within an hour: curd with banana, sprouts, chana or eggs" },
    { text: "Change out of sweaty clothes and wash up" },
    { text: "Sleep 7 to 9 hours tonight: your body recovers while you sleep" },
  ];
  return { cool, rest, habits };
}

// ---------- Medicines ----------

export type MedFood = "before" | "after" | "with" | "any";
export type Medicine = { id: string; name: string; dose?: string; times: string[]; food?: MedFood };
export type DoseEntry = { id: string; status: "taken" | "skipped"; at: string; gone?: boolean };

export const MED_FOOD: Record<MedFood, string> = { before: "Before food", after: "After food", with: "With food", any: "Any time" };
export const MAX_MEDS = 12;
export const MAX_TIMES = 4;

/** Cleans a medicine typed by the user. Returns null when it has no name or no valid time. */
export function cleanMedicine(x: Partial<Medicine>): Medicine | null {
  const name = (x.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  const times = [...new Set((x.times ?? []).filter(validTime))].sort().slice(0, MAX_TIMES);
  if (!name || !times.length) return null;
  const dose = (x.dose ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
  return { id: x.id || newId(), name, ...(dose ? { dose } : {}), times, food: x.food && x.food in MED_FOOD ? x.food : "any" };
}

export const doseId = (medId: string, time: string) => `${medId}@${time}`;

export type Dose = { id: string; med: Medicine; time: string; status?: "taken" | "skipped" };

export function dosesToday(m: Member, d: Diary | undefined, date: string): Dose[] {
  const log = new Map(liveEntries(d?.[date]?.[m.id]?.doses).map((e) => [e.id, e.status]));
  return (m.meds ?? [])
    .flatMap((med) => med.times.map((time) => ({ id: doseId(med.id, time), med, time, status: log.get(doseId(med.id, time)) })))
    .sort((a, b) => a.time.localeCompare(b.time) || a.med.name.localeCompare(b.med.name));
}

export function markDose(d: Diary | undefined, date: string, memberId: string, id: string, status: DoseEntry["status"] | null, now = new Date().toISOString()): Diary {
  const day = d?.[date]?.[memberId] ?? {};
  const rest = (day.doses ?? []).filter((e) => e.id !== id);
  const e: DoseEntry = status ? { id, status, at: now } : { id, status: "taken", at: now, gone: true };
  return { ...d, [date]: { ...d?.[date], [memberId]: { ...day, doses: [...rest, e] } } };
}

/** A dose 30 minutes or more past its time with nothing logged. */
export const isMissed = (dose: Dose, now: Date) => !dose.status && now.getHours() * 60 + now.getMinutes() - toMin(dose.time) >= 30;

const medText = (med: Medicine) => (med.dose ? `${med.name} ${med.dose}` : med.name);

/** The reminder id of a dose, also used by the notification's "Taken" button. */
export const doseReminderId = (medId: string, time: string) => `m-${medId}-${time.replace(":", "")}`;
export function parseDoseReminder(id: string): { medId: string; time: string } | null {
  const m = /^m-([a-z0-9]{1,16})-(\d{2})(\d{2})$/.exec(id);
  return m ? { medId: m[1], time: `${m[2]}:${m[3]}` } : null;
}

// ---------- Reminders from medicines and today's plan ----------

/** Reminders made from everyone's medicines (every day) and today's planned sessions (today only). */
export function extraReminders(s: FamilyState, today: string): Reminder[] {
  const out: Reminder[] = [];
  for (const m of s.members) {
    for (const med of m.meds ?? [])
      for (const time of med.times) {
        const food = med.food && med.food !== "any" ? ` (${MED_FOOD[med.food].toLowerCase()})` : "";
        out.push({ id: doseReminderId(med.id, time), time, label: `Time for your medicine: ${medText(med)}${food}`, memberId: m.id, enabled: true, url: "/today#meds", tier: 1 });
      }
    for (const p of plansFor(s.diary, today, m.id)) {
      if (p.sport === "rest" || p.status) continue;
      const name = planName(p.sport);
      const warm = toMin(p.start) - 15;
      if (warm >= 0) out.push({ id: `p-w-${p.id}`, time: hhmm(warm), label: `${name} at ${p.start}. Warm up for 10 minutes first`, memberId: m.id, enabled: true, url: "/today#plan", tier: 1, date: today });
      out.push({ id: `p-c-${p.id}`, time: p.end, label: `${name} done? Cool down and stretch for 5 minutes`, memberId: m.id, enabled: true, url: "/today#plan", tier: 1, date: today });
    }
  }
  return out;
}

/** All reminders the phone should send: the family's own list plus medicines and today's plan. */
export const allReminders = (s: FamilyState, today: string): Reminder[] => [...s.reminders, ...extraReminders(s, today)];
