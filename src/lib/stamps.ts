// Change stamps: when each piece of the family was last changed, so a sync keeps the newest
// change per item instead of the newest copy as a whole.
//
// Why: merging two copies by "the larger count wins" (ticks) or "the copy saved last wins"
// (profiles, reminders, weights) loses edits. An untick came back after sync; a new medicine on
// one phone was wiped by a stale profile from another; a deleted weight returned. With a stamp per
// item, the newer change wins, including a deletion (the item is missing on the newer side).
//
// Stamps are whole seconds on the server's clock: each phone measures how far its own clock is
// off at every sync (see setClockOffset), so a phone set an hour fast cannot win every conflict.
//
// Items with no stamp on either side (data from before stamps existed) keep the old rules.
import type { FamilyState } from "./family";

export type Stamps = {
  /** Checklist ticks: date -> memberId -> task -> seconds. */
  l?: Record<string, Record<string, Record<string, number>>>;
  /** Everything else, flat: "m:<member>", "r:<reminder>", "w:<member>:<date>",
   *  "g:<member>:<date>", "region", "nudge". */
  k?: Record<string, number>;
};

/** Tick stamps older than this are dropped; those days fall back to the old rule. */
export const STAMP_DAYS = 60;

// ---------- Clock ----------

const CLOCK_KEY = "fitly:clock-offset";
let offsetMs: number | null = null;

/** How far this phone's clock is behind the server's (ms). Measured at each sync. */
export function setClockOffset(serverNowMs: number, sentAtMs: number, receivedAtMs: number) {
  if (!Number.isFinite(serverNowMs)) return;
  offsetMs = Math.round(serverNowMs - (sentAtMs + receivedAtMs) / 2);
  try {
    localStorage.setItem(CLOCK_KEY, String(offsetMs));
  } catch {}
}

function offset(): number {
  if (offsetMs !== null) return offsetMs;
  try {
    const v = Number(localStorage.getItem(CLOCK_KEY));
    offsetMs = Number.isFinite(v) ? v : 0;
  } catch {
    offsetMs = 0;
  }
  return offsetMs;
}

/** Now, on the server's clock as best this phone knows it. */
export const serverNow = () => new Date(Date.now() + offset());
export const nowSec = () => Math.floor(serverNow().getTime() / 1000);

// ---------- Reading ----------

export const tickStamp = (s: Stamps | undefined, date: string, mid: string, task: string) => s?.l?.[date]?.[mid]?.[task] ?? 0;
export const keyStamp = (s: Stamps | undefined, key: string) => s?.k?.[key] ?? 0;

/**
 * Which side wins one item. Stamped beats unstamped; the later stamp wins; a tie (or no stamps)
 * returns "legacy" so the caller applies the old rule.
 */
export function newerSide(a: number, b: number): "a" | "b" | "legacy" {
  if (a === b) return "legacy";
  return a > b ? "a" : "b";
}

// ---------- Writing: stamp what changed ----------

const same = (x: unknown, y: unknown) => x === y || JSON.stringify(x) === JSON.stringify(y);

/**
 * Stamps every item that differs between the family before and after one change on this phone.
 * Cheap: unchanged days, members and lists keep their object identity and are skipped.
 */
export function stampChanges(prev: FamilyState, next: FamilyState, now = nowSec()): Stamps | undefined {
  const base = next.stamps ?? prev.stamps;
  let l = base?.l;
  let k = base?.k;
  const setK = (key: string) => {
    if (k === base?.k) k = { ...k };
    k![key] = now;
  };
  const setL = (date: string, mid: string, task: string) => {
    if (l === base?.l) l = { ...l };
    const day = l![date] === base?.l?.[date] ? { ...l![date] } : l![date] ?? {};
    const cell = day[mid] === base?.l?.[date]?.[mid] ? { ...day[mid] } : day[mid] ?? {};
    cell[task] = now;
    day[mid] = cell;
    l![date] = day;
  };

  // Ticks, per cell (a missing cell counts as 0).
  if (prev.logs !== next.logs) {
    for (const date of new Set([...Object.keys(prev.logs ?? {}), ...Object.keys(next.logs ?? {})])) {
      const a = prev.logs?.[date];
      const b = next.logs?.[date];
      if (a === b) continue;
      for (const mid of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
        const x = a?.[mid];
        const y = b?.[mid];
        if (x === y) continue;
        for (const task of new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})]))
          if ((x?.[task] ?? 0) !== (y?.[task] ?? 0)) setL(date, mid, task);
      }
    }
  }

  // Profiles, by id (a removal is tracked by the family's removed list).
  if (prev.members !== next.members) {
    const before = new Map(prev.members.map((m) => [m.id, m]));
    for (const m of next.members) {
      const old = before.get(m.id);
      if (old !== m && !same(old, m)) setK(`m:${m.id}`);
    }
  }

  // Reminders, by id; a missing reminder was deleted.
  if (prev.reminders !== next.reminders) {
    const before = new Map(prev.reminders.map((r) => [r.id, r]));
    const after = new Map(next.reminders.map((r) => [r.id, r]));
    for (const id of new Set([...before.keys(), ...after.keys()])) {
      const x = before.get(id);
      const y = after.get(id);
      if (x !== y && !same(x, y)) setK(`r:${id}`);
    }
  }

  // Weigh-ins and children's growth entries, by member and date; a missing one was deleted.
  const byDate = (kind: string, a?: Record<string, { date: string }[]>, b?: Record<string, { date: string }[]>) => {
    if (a === b) return;
    for (const mid of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
      if (a?.[mid] === b?.[mid]) continue;
      const x = new Map((a?.[mid] ?? []).map((e) => [e.date, e]));
      const y = new Map((b?.[mid] ?? []).map((e) => [e.date, e]));
      for (const date of new Set([...x.keys(), ...y.keys()])) if (!same(x.get(date), y.get(date))) setK(`${kind}:${mid}:${date}`);
    }
  };
  byDate("w", prev.weights, next.weights);
  byDate("g", prev.growth, next.growth);

  if (!same(prev.region, next.region)) setK("region");
  if (prev.nudgeLevel !== next.nudgeLevel) setK("nudge");

  return l || k ? { ...(l ? { l } : {}), ...(k ? { k } : {}) } : undefined;
}

// ---------- Merging stamps ----------

const dayMs = 864e5;

/** Latest stamp per item from both sides; tick stamps older than STAMP_DAYS are dropped. */
export function mergeStamps(a: Stamps | undefined, b: Stamps | undefined, today = new Date()): Stamps | undefined {
  if (!a && !b) return undefined;
  const cutoff = new Date(today.getTime() - STAMP_DAYS * dayMs).toISOString().slice(0, 10);
  const l: NonNullable<Stamps["l"]> = {};
  for (const src of [a?.l, b?.l])
    for (const [date, day] of Object.entries(src ?? {})) {
      if (date < cutoff || !day || typeof day !== "object") continue;
      for (const [mid, cells] of Object.entries(day)) {
        if (!cells || typeof cells !== "object") continue;
        for (const [task, t] of Object.entries(cells)) {
          if (typeof t !== "number") continue;
          const out = ((l[date] ??= {})[mid] ??= {});
          out[task] = Math.max(out[task] ?? 0, t);
        }
      }
    }
  const k: Record<string, number> = {};
  for (const src of [a?.k, b?.k]) for (const [key, t] of Object.entries(src ?? {})) if (typeof t === "number") k[key] = Math.max(k[key] ?? 0, t);
  const out: Stamps = {};
  if (Object.keys(l).length) out.l = l;
  if (Object.keys(k).length) out.k = k;
  return out.l || out.k ? out : undefined;
}
