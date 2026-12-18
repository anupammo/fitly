// Smart reminder text. The phone keeps a small snapshot (today's water, ticks, streak, next badge)
// plus the message templates in its language; when a reminder arrives, pickNudge() chooses the
// message that fits right now. It runs both in the app and inside the service worker, so it must
// not use anything outside its own body.
import {
  dailyTasks, familyDay, familyStats, localIso, mainMember, nextBadge, SPORTS, type FamilyState,
} from "./family";
import { regionTips } from "./regions";
import { getAlertPrefs, PATTERNS } from "./alerts";

export type Snap = {
  date: string;
  name: string;
  streak: number;
  water: number;
  waterGoal: number;
  done: number;
  total: number;
  moved: boolean;
  sport: string;
  badge: string;
  badgeDetail: string;
  /** Fruit and vegetable servings so far and the goal. */
  fv?: number;
  fvGoal?: number;
  /** Medicines ticked today (undefined when this person has none to take). */
  meds?: boolean;
  /** This phone's alert settings, for the follow-up notifications. */
  alert?: { level: string; sound: boolean; vibrate: number[] | null };
  /** Message templates in the app's language, several per key so days don't repeat. */
  t: Record<string, string[]>;
};

/** English templates. {placeholders} are filled when the reminder fires. */
export const NUDGE_TEXT: Record<string, string[]> = {
  morning: [
    "Good morning {name}! ☀️ Tap to log last night's sleep",
    "Rise and shine {name}! Start with a glass of water, then log your sleep 💧",
  ],
  "morning.streak": [
    "Good morning {name}! 🔥 Day {streak} of your streak. Log your sleep to begin",
    "{streak} days in a row 🔥 Keep it going today, {name}. Tap to log your sleep",
  ],
  "water.low": ["Only {c} of {g} glasses so far. Drink one now 💧", "Your body needs water: {left} glasses to go today 💧"],
  "water.ok": ["Nice, {c} of {g} glasses. One more keeps you on track 💧", "On track with {c} glasses. Time for the next one 💧"],
  "water.done": ["Water goal done: {c} glasses! 🏆 Well done"],
  lunch: [
    "Lunch time 🍛 Half plate sabzi, a katori of dal, then rice or roti. Log it",
    "Lunch tip: start with salad or curd, then your thali 🥗 Log it",
  ],
  snack: ["Chai time ☕ Swap biscuits for roasted chana or a fruit", "4 pm hunger? A handful of nuts beats namkeen 🥜"],
  dinner: ["Dinner by 8:30 helps you sleep better 🌙 Keep it light and log it", "Light dinner tonight: dal, sabzi and 2 rotis 🌙"],
  "evening.risk": ["⚠️ Your {streak}-day streak ends at midnight. One tick saves it", "Don't lose {streak} days 🔥 Tick one task before bed"],
  "evening.start": ["Tick one task tonight and start a new streak 🔥", "One small tick tonight starts your streak 🔥"],
  "evening.done": ["Great day! {done} of {total} tasks done ✅", "{done} tasks done today 💪 You're building a habit"],
  "evening.badge": ["{done} tasks done ✅ Next badge: “{badge}”, {detail} 🏅"],
  move: ["Did you move today? 20 minutes of walking counts. Log it 🏃", "Workout time 💪 Even 15 minutes helps. Log it when done"],
  "move.sport": ["{sport} today? Log your game or workout 💪", "Time for {sport}? Log it to keep your streak 🔥"],
  "move.done": ["Workout logged 💪 Proud of you! Stretch for 5 minutes tonight"],
  "warn.water": ["⚠️ You're behind on water: {c} of {g} glasses. Drink one now 💧", "⚠️ {left} glasses of water still to go, {name}. Have one now 💧"],
  "warn.fruit": ["⚠️ Only {fv} of {fg} fruit and vegetable servings today. Add a salad or a fruit 🥗"],
  "warn.move": ["⚠️ No movement logged today, {name}. A 20-minute walk now still counts 🏃"],
  "warn.meds": ["⚠️ Medicines not ticked yet. Take them exactly as prescribed 💊"],
  "warn.bed": ["🌙 Bedtime in 30 minutes. Screens off, lights low"],
  "warn.ok": ["✅ On track: {done} of {total} tasks done today. Keep going!"],
  "act.water": ["+1 glass 💧"],
  "act.done": ["Log it ✅"],
  "act.sleep": ["Log my sleep 😴"],
  "act.took": ["Taken ✅"],
};

/** Which reminders get smart text. */
export const SMART = new Set(["q-sleep", "n-water-am", "n-water-pm", "q-water", "n-lunch", "n-snack", "n-dinner", "n-streak", "q-move"]);

/** Pick the message for reminder `id` from the snapshot. Returns null to keep the stored text. */
export function pickNudge(id: string, snap: Snap | null, now: Date): string | null {
  if (!snap || !snap.t) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const fresh = snap.date === today;
  const water = fresh ? snap.water : 0;
  const done = fresh ? snap.done : 0;
  const moved = fresh && snap.moved;
  const hour = now.getHours() + now.getMinutes() / 60;
  const expected = Math.round(snap.waterGoal * Math.min(1, Math.max(0, (hour - 7) / 14)));
  const vars: Record<string, string | number> = {
    name: snap.name, streak: snap.streak, c: water, g: snap.waterGoal, left: Math.max(0, snap.waterGoal - water),
    done, total: snap.total, sport: snap.sport, badge: snap.badge, detail: snap.badgeDetail,
    fv: fresh ? snap.fv ?? 0 : 0, fg: snap.fvGoal ?? 5,
  };
  const dayNo = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  const pick = (key: string): string | null => {
    const list = snap.t[key];
    if (!list || !list.length) return null;
    return list[dayNo % list.length].replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  };
  switch (id) {
    case "q-sleep":
      return pick(snap.streak > 0 ? "morning.streak" : "morning");
    case "n-water-am":
    case "n-water-pm":
    case "q-water":
      return pick(water >= snap.waterGoal ? "water.done" : water >= expected ? "water.ok" : "water.low");
    case "n-lunch":
      return pick("lunch");
    case "n-snack":
      return pick("snack");
    case "n-dinner":
      return pick("dinner");
    case "n-streak":
      if (done > 0) return pick(snap.badge ? "evening.badge" : "evening.done");
      return pick(snap.streak > 0 ? "evening.risk" : "evening.start");
    case "q-move":
      return pick(moved ? "move.done" : snap.sport ? "move.sport" : "move");
    // Follow-ups at firm and strict alert levels: a warning when behind, a quiet "on track" otherwise.
    case "w-water":
    case "w-water2":
    case "w-water3":
      return pick(water >= Math.max(1, expected - 1) || water >= snap.waterGoal ? "warn.ok" : "warn.water");
    case "w-fruit":
      return pick((vars.fv as number) >= 4 ? "warn.ok" : "warn.fruit");
    case "w-move":
      return pick(moved ? "warn.ok" : "warn.move");
    case "w-meds":
      return pick(snap.meds === undefined || (fresh && snap.meds) ? "warn.ok" : "warn.meds");
    case "w-bed":
      return pick("warn.bed");
  }
  return null;
}

/** Buttons on the notification: log a glass from the lock screen, or jump to the check-in. */
export function nudgeActions(id: string, snap: Snap | null): { action: string; title: string }[] {
  const label = (k: string, en: string) => snap?.t?.[k]?.[0] ?? en;
  if (id === "n-water-am" || id === "n-water-pm" || id === "q-water") return [{ action: "/today?add=water", title: label("act.water", "+1 glass 💧") }];
  if (id === "q-sleep") return [{ action: "/today#ms-title", title: label("act.sleep", "Log my sleep 😴") }];
  if (id === "q-move" || id === "q-meals") return [{ action: `/checkin?q=${id.slice(2)}`, title: label("act.done", "Log it ✅") }];
  if (id === "n-lunch" || id === "n-dinner") return [{ action: "/tracker", title: label("act.done", "Log it ✅") }];
  // A medicine dose: one tap marks it taken. Today's planned session: open its card.
  if (/^m-[a-z0-9]+-\d{4}$/.test(id)) return [{ action: `/today?took=${id}`, title: label("act.took", "Taken ✅") }];
  if (id.startsWith("p-c-")) return [{ action: "/today#plan", title: label("act.done", "Log it ✅") }];
  return [];
}

/** Today's snapshot of the family, with templates translated by `tr`. */
export function buildSnap(s: FamilyState, tr: (en: string) => string, now = new Date()): Snap | null {
  const m = mainMember(s);
  if (!m) return null;
  const today = localIso(now);
  const values = s.logs[today]?.[m.id] ?? {};
  const water = dailyTasks(m, today).find((x) => x.id === "water");
  const day = familyDay(s, today);
  const stats = familyStats(s, today);
  const nb = nextBadge(s, today);
  const habit = s.habits?.[today]?.[m.id];
  const sport = m.routine?.sports?.find((x) => x !== "walking") ?? m.routine?.sports?.[0];
  const t: Record<string, string[]> = {};
  for (const [k, list] of Object.entries(NUDGE_TEXT)) t[k] = list.map(tr);
  return {
    date: today,
    name: m.name.split(" ")[0] ?? "",
    streak: stats.streak,
    water: values.water ?? 0,
    waterGoal: water?.target ?? 8,
    done: day.done,
    total: day.total,
    moved: (habit?.minutes ?? 0) > 0 || !!values.workout || !!values.play || !!values.steps || !!values.stretch,
    sport: sport ? tr(SPORTS[sport]) : "",
    badge: nb ? tr(nb.title) : "",
    badgeDetail: nb ? tr(nb.detail) : "",
    fv: values.fruitveg ?? 0,
    fvGoal: dailyTasks(m, today).find((x) => x.id === "fruitveg")?.target ?? 5,
    meds: dailyTasks(m, today).some((x) => x.id === "meds") ? Boolean(values.meds) : undefined,
    alert: (() => {
      const p = getAlertPrefs();
      return { level: p.level, sound: p.sound, vibrate: p.vibrate ? PATTERNS[p.pattern].ms : null };
    })(),
    t,
  };
}

/** Local tip of the day for the family's region, if they told us where they live. */
export function regionTipToday(s: FamilyState, now = new Date()): string | null {
  const tips = regionTips(s.region, now.getMonth() + 1);
  if (!tips.length) return null;
  return tips[Math.floor(now.getTime() / 86400000) % tips.length];
}

const SNAP_CACHE = "snap-fitly";
const SNAP_URL = "/__fitly-snap";

/** Save the snapshot where the service worker can read it. */
export async function saveSnap(snap: Snap | null) {
  if (typeof caches === "undefined") return;
  try {
    const c = await caches.open(SNAP_CACHE);
    if (!snap) await c.delete(SNAP_URL);
    else await c.put(SNAP_URL, new Response(JSON.stringify(snap), { headers: { "Content-Type": "application/json" } }));
  } catch {}
}

export const SNAP_LOCATION = { cache: SNAP_CACHE, url: SNAP_URL };
