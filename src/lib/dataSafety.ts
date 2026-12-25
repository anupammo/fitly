"use client";
// Is this family's data at risk? Signed out, everything lives only in this browser: clearing it,
// a full phone or a new phone loses it. Used by the prompt on Today (components/app/SyncNudge).
import type { FamilyState } from "./family";

const BACKUP = "fitly:lastBackup";

export function markBackedUp(now = Date.now()) {
  try {
    localStorage.setItem(BACKUP, String(now));
  } catch {}
}

export function lastBackup(): number {
  try {
    return Number(localStorage.getItem(BACKUP) || 0);
  } catch {
    return 0;
  }
}

/** Days with anything logged, plus health records: how much would be lost. */
export function dataDays(s: FamilyState): number {
  const days = new Set([...Object.keys(s.logs ?? {}), ...Object.keys(s.diary ?? {}), ...Object.keys(s.habits ?? {})]);
  const records = s.members.reduce((n, m) => n + (m.medical?.entries?.length ?? 0) + (m.medical?.readings?.length ?? 0), 0);
  return days.size + Math.min(records, 30);
}

/** none: nothing worth saving yet; soft: a few days; urgent: a week or more, or health records. */
export function riskLevel(s: FamilyState, signedIn: boolean, backedUpAt: number, now = Date.now()): "none" | "soft" | "urgent" {
  if (signedIn || !s.members.length) return "none";
  if (backedUpAt && now - backedUpAt < 14 * 864e5) return "none";
  const d = dataDays(s);
  if (d >= 7) return "urgent";
  return d >= 2 ? "soft" : "none";
}

/** Ask the browser not to clear Fitly's storage when space runs low. Chrome and Edge decide
 *  quietly; Firefox would show a prompt, so it is skipped there. */
export async function keepStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist || /firefox/i.test(navigator.userAgent)) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
