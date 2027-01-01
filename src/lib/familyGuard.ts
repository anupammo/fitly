// Server-side safety for shared families (used by app/api/sync and app/api/family/*):
// - every upload is cleaned to the shapes the app writes, so a broken or hostile phone cannot store junk;
// - only the family owner can delete profiles (a joined phone's deletions are ignored);
// - deleted profiles can be brought back from the daily copies, under a new id (old ids stay
//   deleted on every phone, so a restore never fights the sync).
import { MAX_MEMBERS, parseFamily, type FamilyState, type Member } from "./family";

const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_DEPTH = 12;
const MAX_STRING = 20_000;
const MAX_ARRAY = 5_000;
const MAX_KEYS = 5_000;

/** Plain JSON only: no prototype keys, finite numbers, bounded strings, arrays, objects and depth. */
export function cleanJson(v: unknown, depth = 0): unknown {
  if (v === null || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string") return v.length > MAX_STRING ? v.slice(0, MAX_STRING) : v;
  if (depth >= MAX_DEPTH) return undefined;
  if (Array.isArray(v))
    return v
      .slice(0, MAX_ARRAY)
      .map((x) => cleanJson(x, depth + 1))
      .filter((x) => x !== undefined);
  if (typeof v === "object") {
    const out: Record<string, unknown> = {};
    let n = 0;
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (BAD_KEYS.has(k) || k.length > 200) continue;
      if (++n > MAX_KEYS) break;
      const c = cleanJson(x, depth + 1);
      if (c !== undefined) out[k] = c;
    }
    return out;
  }
  return undefined;
}

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Keeps date -> id -> value maps to that shape. */
function byDateAndId<T>(v: unknown, keepValue: (x: unknown) => T | undefined): Record<string, Record<string, T>> {
  const out: Record<string, Record<string, T>> = {};
  if (!obj(v)) return out;
  for (const [d, day] of Object.entries(v)) {
    if (!DATE.test(d) || !obj(day)) continue;
    for (const [id, x] of Object.entries(day)) {
      if (!ID.test(id)) continue;
      const c = keepValue(x);
      if (c !== undefined) (out[d] ??= {})[id] = c;
    }
  }
  return out;
}

const counts = (x: unknown) => {
  if (!obj(x)) return undefined;
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(x)) if (typeof n === "number" && n >= 0 && n <= 10_000) out[k] = n;
  return out;
};

const datedList = (v: unknown) => {
  const out: Record<string, unknown[]> = {};
  if (!obj(v)) return out;
  for (const [id, list] of Object.entries(v)) {
    if (!ID.test(id) || !Array.isArray(list)) continue;
    const ok = list.filter((e) => obj(e) && typeof e.date === "string" && DATE.test(e.date));
    if (ok.length) out[id] = ok;
  }
  return out;
};

/** A family as uploaded by a phone, cleaned; null when it is not a family at all. */
export function cleanUpload(raw: unknown): FamilyState | null {
  const v = cleanJson(raw);
  if (!obj(v) || v.version !== 1 || !Array.isArray(v.members)) return null;
  const seen = new Set<string>();
  const members = (v.members as unknown[])
    .filter((m): m is Member => {
      if (!obj(m) || typeof m.id !== "string" || !ID.test(m.id) || seen.has(m.id) || typeof m.name !== "string") return false;
      // The numbers every screen does sums with.
      if (![m.birthYear, m.heightCm, m.weightKg].every((n) => typeof n === "number" && n > 0 && n < 10_000)) return false;
      if (m.conditions !== undefined && !Array.isArray(m.conditions)) return false;
      seen.add(m.id);
      return true;
    })
    .map((m) => ({ ...m, name: m.name.slice(0, 60) }))
    .slice(0, MAX_MEMBERS);
  const fam: Record<string, unknown> = {
    ...v,
    members,
    logs: byDateAndId(v.logs, counts),
    habits: byDateAndId(v.habits, (x) => (obj(x) ? x : undefined)),
    diary: byDateAndId(v.diary, (x) => (obj(x) ? x : undefined)),
    weights: datedList(v.weights),
    growth: datedList(v.growth),
    removed: Array.isArray(v.removed) ? [...new Set(v.removed.filter((x): x is string => typeof x === "string" && ID.test(x)))].slice(-500) : [],
    reminders: Array.isArray(v.reminders) ? v.reminders.filter((r) => obj(r) && typeof r.id === "string" && typeof r.time === "string").slice(0, 200) : [],
  };
  if (typeof fam.activeId !== "string" || !seen.has(fam.activeId)) fam.activeId = members[0]?.id ?? null;
  return parseFamily(JSON.stringify(fam));
}

/** From a phone that joined the family: deletions of profiles the family still has are ignored.
 *  Returns the upload to merge and the ids that were kept. */
export function keepProfiles(incoming: FamilyState, stored: FamilyState | null, owner: boolean): { upload: FamilyState; kept: string[] } {
  if (owner || !stored) return { upload: incoming, kept: [] };
  const live = new Set(stored.members.map((m) => m.id));
  const already = new Set(stored.removed ?? []);
  const kept = (incoming.removed ?? []).filter((id) => live.has(id) && !already.has(id));
  if (!kept.length) return { upload: incoming, kept };
  return { upload: { ...incoming, removed: (incoming.removed ?? []).filter((id) => !kept.includes(id)) }, kept };
}

export type DeletedProfile = { id: string; name: string; relation?: string; day: string };

/** Profiles deleted since the copy of a given day: the newest copy of each that is still deleted. */
export function deletedProfiles(current: FamilyState, copies: { day: string; data: FamilyState }[]): DeletedProfile[] {
  const live = new Set(current.members.map((m) => m.id));
  const out = new Map<string, DeletedProfile>();
  for (const c of [...copies].sort((a, b) => b.day.localeCompare(a.day)))
    for (const m of c.data.members ?? [])
      if (!live.has(m.id) && (current.removed ?? []).includes(m.id) && !out.has(m.id)) out.set(m.id, { id: m.id, name: m.name, relation: m.relation, day: c.day });
  return [...out.values()];
}

/** Copies one profile and everything logged for it from an old copy into the family, under a new id. */
export function restoreProfile(current: FamilyState, copy: FamilyState, oldId: string, newId: string, now = new Date().toISOString()): FamilyState | null {
  const m = copy.members.find((x) => x.id === oldId);
  if (!m || current.members.length >= MAX_MEMBERS) return null;
  const { account: _a, photo: _p, linkedAt: _l, ...rest } = m;
  const member = { ...rest, id: newId } as Member;
  const perDay = <T,>(src: Record<string, Record<string, T>> | undefined, dst: Record<string, Record<string, T>> | undefined) => {
    const out = { ...(dst ?? {}) };
    for (const [d, day] of Object.entries(src ?? {})) if (day?.[oldId] !== undefined) out[d] = { ...out[d], [newId]: day[oldId] };
    return out;
  };
  const perId = <T,>(src: Record<string, T> | undefined, dst: Record<string, T> | undefined) => (src?.[oldId] !== undefined ? { ...(dst ?? {}), [newId]: src[oldId] } : dst);
  return {
    ...current,
    members: [...current.members, member],
    logs: perDay(copy.logs, current.logs),
    habits: perDay(copy.habits, current.habits),
    diary: perDay(copy.diary, current.diary),
    weights: perId(copy.weights, current.weights) ?? {},
    growth: perId(copy.growth, current.growth),
    savedAt: now,
  };
}
