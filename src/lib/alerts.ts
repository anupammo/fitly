// Firm reminders: when someone falls behind on the day's health tasks, Fitly warns them with a
// tone, vibration and a banner that will not go away by itself, and sends follow-up
// notifications while the app is closed. How firm, which tone and the quiet hours are chosen
// per phone in Settings.
import { dailyTasks, isDone, localIso, type FamilyState, type Member } from "./family";
import { addDays } from "./calculators";
import { followUpTimes, mealsToConfirm } from "./mealCheck";
import { morningAskAt, stepsAskAt } from "./pending";

export type AlertLevel = "gentle" | "firm" | "strict";
export type Tone = "chime" | "bell" | "beep" | "alarm";
export type Pattern = "short" | "pulse" | "long" | "strong";
export type AlertPrefs = { level: AlertLevel; sound: boolean; tone: Tone; vibrate: boolean; pattern: Pattern; quietFrom: string; quietTo: string };

export const ALERT_LEVELS: Record<AlertLevel, { label: string; detail: string }> = {
  gentle: { label: "Gentle", detail: "A quiet note only when you are far behind" },
  firm: { label: "Firm", detail: "Warnings with sound and vibration, and follow-up notifications" },
  strict: { label: "Strict", detail: "Frequent warnings that stay on screen until you act" },
};
export const TONES: Record<Tone, string> = { chime: "Chime", bell: "Temple bell", beep: "Beep", alarm: "Alarm" };
export const PATTERNS: Record<Pattern, { label: string; ms: number[] }> = {
  short: { label: "Short buzz", ms: [200] },
  pulse: { label: "Pulse", ms: [200, 100, 200, 100, 200] },
  long: { label: "Long", ms: [600, 200, 600] },
  strong: { label: "Strong", ms: [400, 150, 400, 150, 800] },
};

export const DEFAULT_ALERTS: AlertPrefs = { level: "firm", sound: true, tone: "chime", vibrate: true, pattern: "pulse", quietFrom: "22:30", quietTo: "07:00" };
const KEY = "fitly:alerts:v1";
const listeners = new Set<() => void>();
let cached: AlertPrefs | null = null;

const validTime = (x: unknown): x is string => typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);

export function cleanPrefs(x: unknown): AlertPrefs {
  const o = (x && typeof x === "object" ? x : {}) as Partial<AlertPrefs>;
  return {
    level: o.level && o.level in ALERT_LEVELS ? o.level : DEFAULT_ALERTS.level,
    sound: typeof o.sound === "boolean" ? o.sound : DEFAULT_ALERTS.sound,
    tone: o.tone && o.tone in TONES ? o.tone : DEFAULT_ALERTS.tone,
    vibrate: typeof o.vibrate === "boolean" ? o.vibrate : DEFAULT_ALERTS.vibrate,
    pattern: o.pattern && o.pattern in PATTERNS ? o.pattern : DEFAULT_ALERTS.pattern,
    quietFrom: validTime(o.quietFrom) ? o.quietFrom : DEFAULT_ALERTS.quietFrom,
    quietTo: validTime(o.quietTo) ? o.quietTo : DEFAULT_ALERTS.quietTo,
  };
}

export function getAlertPrefs(): AlertPrefs {
  if (cached) return cached;
  try {
    cached = cleanPrefs(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    cached = { ...DEFAULT_ALERTS };
  }
  return cached;
}

export function setAlertPrefs(p: Partial<AlertPrefs>) {
  cached = cleanPrefs({ ...getAlertPrefs(), ...p });
  try {
    localStorage.setItem(KEY, JSON.stringify(cached));
  } catch {}
  listeners.forEach((fn) => fn());
}

export function subscribeAlertPrefs(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function inQuiet(p: AlertPrefs, now: Date): boolean {
  const m = now.getHours() * 60 + now.getMinutes();
  const a = toMin(p.quietFrom);
  const b = toMin(p.quietTo);
  return a === b ? false : a < b ? m >= a && m < b : m >= a || m < b;
}

// ---------- What is overdue ----------

export type Warning = { task: string; text: string; vars: Record<string, string | number>; severity: 1 | 2; again?: boolean };

const MOVE_IDS = ["steps", "play", "workout", "stretch", "balance"];

/** Tasks this person is behind on at `now`, worst first. */
export function warnings(s: FamilyState, m: Member, now: Date): Warning[] {
  const date = localIso(now);
  const tasks = dailyTasks(m, date);
  const v = s.logs[date]?.[m.id] ?? {};
  const y = s.logs[addDays(date, -1)]?.[m.id] ?? {};
  const wake = toMin(m.routine?.wake && validTime(m.routine.wake) ? m.routine.wake : "07:00");
  let bed = toMin(m.routine?.bed && validTime(m.routine.bed) ? m.routine.bed : "22:30");
  if (bed <= wake) bed += 24 * 60;
  const mins = now.getHours() * 60 + now.getMinutes();
  const dayFrac = Math.min(1, Math.max(0, (mins - wake - 60) / Math.max(60, bed - wake - 120)));
  const out: Warning[] = [];
  const missedYesterday = (id: string) => {
    if ((m.createdAt ?? "") > addDays(date, -1)) return false;
    const t = tasks.find((x) => x.id === id);
    return t ? !isDone(t, y[id]) : false;
  };
  const push = (task: string, text: string, vars: Record<string, string | number>, sev: 1 | 2) => {
    const again = missedYesterday(task);
    out.push({ task, text, vars, severity: again ? 2 : sev, again });
  };

  const water = tasks.find((t) => t.id === "water");
  if (water) {
    const have = v.water ?? 0;
    const expected = Math.floor(water.target * dayFrac);
    const behind = expected - have;
    if (behind >= 2 && have < water.target) push("water", "You're behind on water: {c} of {g} glasses. Drink one now.", { c: have, g: water.target }, behind >= 4 ? 2 : 1);
  }
  const fv = tasks.find((t) => t.id === "fruitveg");
  if (fv) {
    const have = v.fruitveg ?? 0;
    const expected = mins >= 20 * 60 ? 4 : mins >= 14 * 60 ? 2 : 0;
    if (have < expected) push("fruitveg", "Only {c} of {g} fruit and vegetable servings. Add a salad or a fruit.", { c: have, g: fv.target }, mins >= 20 * 60 ? 2 : 1);
  }
  if (tasks.some((t) => t.id === "protein") && !v.protein && mins >= 15 * 60) push("protein", "No protein ticked yet. Add dal, curd, paneer, chana or eggs to your next meal.", {}, 1);
  const move = tasks.find((t) => MOVE_IDS.includes(t.id) && t.id !== "balance");
  if (move && !tasks.some((t) => MOVE_IDS.includes(t.id) && isDone(t, v[t.id])) && mins >= 18 * 60 + 30)
    push(move.id, "No movement logged today. A 20-minute walk now still counts.", {}, mins >= 20 * 60 + 30 ? 2 : 1);
  if (tasks.some((t) => t.id === "meds") && !v.meds && mins >= 11 * 60) push("meds", "Medicines not ticked yet. Take them exactly as prescribed.", {}, mins >= 21 * 60 ? 2 : 1);
  if (tasks.some((t) => t.id === "sugar") && !v.sugar && mins >= 19 * 60) push("sugar", "Blood sugar not noted today. Check it and note the reading.", {}, 1);
  // Lunch and dinner keep asking until the time is recorded or marked skipped.
  for (const due of mealsToConfirm(s, m, now))
    out.push({
      task: due.slot,
      text: due.slot === "lunch" ? "Lunch not recorded yet. When did you eat? Or mark it skipped." : "Dinner not recorded yet. When did you eat? Or mark it skipped.",
      vars: {},
      severity: due.late >= 180 ? 2 : 1,
    });
  const toBed = bed - (mins < wake ? mins + 24 * 60 : mins);
  if (toBed > 0 && toBed <= 30 && !v.sleep) out.push({ task: "sleep", text: "Bedtime in {n} minutes. Screens off and lights low.", vars: { n: toBed }, severity: 1 });
  return out.sort((a, b) => b.severity - a.severity);
}

/** How long before the same task warns again, per level (minutes). */
export const COOLDOWN: Record<AlertLevel, number> = { gentle: 240, firm: 120, strict: 45 };

/** Which warnings this level shows. */
export const shows = (level: AlertLevel, w: Warning) => (level === "gentle" ? w.severity === 2 : true);

// ---------- Follow-up notifications while the app is closed ----------

export type CheckReminder = { id: string; time: string; label: string; memberId: null; enabled: true; url: string };

/** Extra "are you on track?" notifications at firm and strict levels. Text is picked on the phone
 *  when they arrive, from that moment's numbers. */
export function followUps(p: AlertPrefs, m: Member | undefined): CheckReminder[] {
  const r = (id: string, time: string, label: string, url: string): CheckReminder => ({ id, time, label, memberId: null, enabled: true, url });
  // Lunch, dinner, sleep and steps are asked about at every level (meals once when gentle, twice
  // otherwise); the phone stays quiet when they are already logged.
  const [l1, l2] = followUpTimes(m, "lunch");
  const [d1, d2] = followUpTimes(m, "dinner");
  const meals = [
    r("w-lunch", l1, "Did you have lunch?", "/today?meal=lunch"),
    r("w-dinner", d1, "Did you have dinner?", "/today?meal=dinner"),
    // Morning: last night's sleep and anything left from yesterday. Evening: the day's steps.
    r("w-morning", morningAskAt(m), "Logs to fill in", "/today?log=pending"),
    ...(m ? [r("w-steps", stepsAskAt(m), "How many steps today?", "/today?log=steps")] : []),
  ];
  if (p.level !== "gentle") meals.push(r("w-lunch2", l2, "Lunch not recorded yet", "/today?meal=lunch"), r("w-dinner2", d2, "Dinner not recorded yet", "/today?meal=dinner"));
  const at0 = (t: string) => {
    const d = new Date();
    d.setHours(Number(t.slice(0, 2)), Number(t.slice(3, 5)), 0, 0);
    return d;
  };
  if (p.level === "gentle") return meals.filter((x) => !inQuiet(p, at0(x.time)));
  const list = [
    ...meals,
    r("w-water", "15:30", "Are you keeping up with water?", "/today?task=water"),
    r("w-fruit", "19:45", "Fruit and vegetables check", "/today?task=fruitveg"),
    r("w-move", "19:00", "Have you moved today?", "/today?task=steps"),
  ];
  if (p.level === "strict") {
    list.push(r("w-water2", "12:30", "Water check", "/today?task=water"));
    list.push(r("w-water3", "18:00", "Water check", "/today?task=water"));
    if (m?.conditions.some((c) => c !== "pcos")) list.push(r("w-meds", "11:00", "Medicines check", "/today?task=meds"));
    const bed = m?.routine?.bed && validTime(m.routine.bed) ? m.routine.bed : "22:30";
    const b = (toMin(bed) - 30 + 1440) % 1440;
    list.push(r("w-bed", `${String(Math.floor(b / 60)).padStart(2, "0")}:${String(b % 60).padStart(2, "0")}`, "Bedtime soon", "/today?task=sleep"));
  }
  const at = (t: string) => {
    const d = new Date();
    d.setHours(Number(t.slice(0, 2)), Number(t.slice(3, 5)), 0, 0);
    return d;
  };
  return list.filter((x) => !inQuiet(p, at(x.time)));
}

// ---------- Sound and vibration ----------

let audio: AudioContext | null = null;

/** Play a short tone with Web Audio (no sound files needed). */
export function playTone(tone: Tone) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    const ctx = audio;
    if (ctx.state === "suspended") void ctx.resume();
    const note = (freq: number, start: number, dur: number, type: OscillatorType, vol = 0.25) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      const t0 = ctx.currentTime + start;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    };
    if (tone === "chime") {
      note(880, 0, 0.5, "sine");
      note(1318.5, 0.18, 0.7, "sine");
    } else if (tone === "bell") {
      note(523.25, 0, 2.2, "triangle", 0.3);
      note(1046.5, 0, 1.6, "sine", 0.12);
      note(1568, 0.02, 1.2, "sine", 0.06);
    } else if (tone === "beep") {
      for (let i = 0; i < 3; i++) note(988, i * 0.22, 0.14, "square", 0.12);
    } else {
      for (let i = 0; i < 6; i++) note(i % 2 ? 660 : 880, i * 0.25, 0.22, "sawtooth", 0.12);
    }
  } catch {}
}

export function buzz(p: Pattern) {
  try {
    if ("vibrate" in navigator) navigator.vibrate(PATTERNS[p].ms);
  } catch {}
}

/** Tone and vibration for a warning, as this phone's settings say. */
export function ring(p: AlertPrefs = getAlertPrefs()) {
  if (p.sound) playTone(p.tone);
  if (p.vibrate) buzz(p.pattern);
}
