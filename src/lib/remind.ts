// Ready-made reminders one person can send another: built from what that person still has
// left today (water, meals, medicines, sleep log, a walk, the rest of the list).
import { dayProgress, type FamilyState, type Member } from "./family";

export type RemindKind = "water" | "meals" | "meds" | "sleep" | "move" | "tasks";
export type RemindOption = {
  kind: RemindKind;
  emoji: string;
  /** English chip label (translated by the caller). */
  label: string;
  /** English message template with {name}, {n} and {list} (translated by the caller). */
  text: string;
  vars: Record<string, string | number>;
  /** Where the reminder opens on their phone. */
  url: string;
  /** English titles of what is left, for the "tasks" reminder. */
  titles?: string[];
};

const MOVE = new Set(["steps", "play", "workout", "stretch"]);

export function remindOptions(s: FamilyState, m: Member, today: string, hour: number): RemindOption[] {
  const p = dayProgress(m, s.logs[today], today);
  const left = p.tasks.filter((t) => (p.values[t.id] ?? 0) < t.target);
  const habit = s.habits?.[today]?.[m.id];
  const name = m.name.split(" ")[0];
  const out: RemindOption[] = [];

  const water = p.tasks.find((t) => t.id === "water");
  const glasses = water ? water.target - (p.values.water ?? 0) : 0;
  if (glasses > 0)
    out.push({ kind: "water", emoji: "💧", label: "Drink water", text: "{name}, {n} more glasses of water to go today. Have one now 💧", vars: { name, n: glasses }, url: "/today" });

  const meals = habit?.meals ?? {};
  const due = hour >= 21 ? "dinner" : hour >= 15 ? "lunch" : hour >= 10 ? "breakfast" : null;
  if (due && !meals[due])
    out.push({ kind: "meals", emoji: "🍽️", label: "Eat on time", text: "{name}, have you eaten? Please eat on time and log your meals in Fitly 🍽️", vars: { name }, url: "/checkin?q=meals" });

  if (left.some((t) => t.id === "meds"))
    out.push({ kind: "meds", emoji: "💊", label: "Take medicines", text: "{name}, time for your medicines 💊 Tick them off in Fitly once taken.", vars: { name }, url: "/today" });

  if (hour >= 5 && !habit?.bed)
    out.push({ kind: "sleep", emoji: "😴", label: "Log sleep", text: "{name}, how did you sleep? Log last night's sleep in Fitly 😴", vars: { name }, url: "/today#ms-title" });

  if (left.some((t) => MOVE.has(t.id)))
    out.push({ kind: "move", emoji: "🚶", label: "Go for a walk", text: "{name}, a 20-minute walk today? It counts for your goal 🚶", vars: { name }, url: "/today" });

  if (left.length)
    out.push({
      kind: "tasks",
      emoji: "✅",
      label: "Finish today's tasks",
      text: "{name}, {n} tasks left today: {list}. You can do it 💪",
      vars: { name, n: left.length, list: left.slice(0, 3).map((t) => t.title).join(", ") + (left.length > 3 ? "…" : "") },
      url: "/today",
      titles: left.slice(0, 3).map((t) => t.title),
    });

  return out;
}

export const MAX_REMIND = 200;
export const cleanRemind = (text: unknown): string =>
  typeof text === "string" ? text.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_REMIND) : "";
const URLS = /^\/(today|checkin(\?q=(sleep|meals|water|work|move))?|today#ms-title)$/;
export const safeRemindUrl = (u: unknown): string => (typeof u === "string" && URLS.test(u) ? u : "/today");
