"use client";
// Keeps this phone's family in step with the signed-in user's cloud copy.
import { useSyncExternalStore } from "react";
import { authClient } from "./auth/client";
import { setLang, t as tr } from "./i18n";
import { linkAccount, safePhoto, sameFamily, type FamilyState } from "./family";
import { fx, getFamily, replaceFamily, updateFamily } from "./useFamily";
import { setClockOffset } from "./stamps";

export type SyncUser = { id: string; name: string; email: string; image?: string | null };
export type SyncState = {
  phase: "loading" | "unavailable" | "signed-out" | "syncing" | "synced" | "error";
  user: SyncUser | null;
  lastSync: number | null;
  error: string | null;
  /** False when this account joined someone else's family (only the owner can delete profiles). */
  owner?: boolean;
};

let state: SyncState = { phase: "loading", user: null, lastSync: null, error: null };
const SERVER: SyncState = state;
const listeners = new Set<() => void>();
let lastSynced: FamilyState | null = null;
let inFlight: Promise<void> | null = null;
let started = false;

function set(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useSync(): SyncState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => SERVER,
  );
}

export const getSync = () => state;

/** Read the session once per page load. Safe to call many times. */
export async function startSync() {
  if (started) return;
  started = true;
  await refreshSession();
}

export async function refreshSession() {
  try {
    // Back from Google with a one-time code still in the address: authClient.getSession() swaps it for
    // a cookie. A plain probe first would ask for the session without the code, so skip it then.
    const returning = new URLSearchParams(window.location.search).has("neon_auth_session_verifier");
    if (!returning) {
      const probe = await fetch("/api/auth/get-session", { credentials: "same-origin", cache: "no-store" });
      if (probe.status === 503) return set({ phase: "unavailable", user: null });
    }
    const res = await authClient.getSession();
    const u = (res as { data?: { user?: SyncUser } | null })?.data?.user ?? null;
    if (!u) {
      lastSynced = null;
      return set({ phase: "signed-out", user: null });
    }
    set({ user: { id: u.id, name: u.name, email: u.email, image: u.image ?? null } });
    void applySavedLang();
    await syncNow();
    await linkMe();
  } catch {
    set({ phase: state.user ? "error" : "signed-out", error: "Could not reach Fitly. Check your internet." });
  }
}

let linkTried = false;
/** Shows the Google photo on this person's profile: keeps it fresh on the profile already linked to
 *  this account, and once per session checks the links. The "Me" profile always belongs to the
 *  family owner: the owner is linked to it, and someone who joined and was linked to it by mistake
 *  is unlinked (they then pick their own profile, or are matched by first name). */
async function linkMe() {
  const u = state.user;
  if (!u) return;
  const fam = getFamily();
  const mine = fam.members.find((m) => m.account === u.id);
  let changed = false;
  if (mine && mine.photo !== safePhoto(u.image)) {
    updateFamily((s) => linkAccount(s, mine.id, u.id, u.image));
    changed = true;
  }
  if (!linkTried) {
    linkTried = true;
    const info = await familyPeople().catch(() => null);
    if (info) {
      set({ owner: info.owner });
      const self = fam.members.find((m) => m.relation === "self");
      if (info.owner) {
        if (!mine && self) {
          updateFamily((s) => linkAccount(s, self.id, u.id, u.image));
          changed = true;
        }
      } else if (mine?.relation === "self") {
        updateFamily((s) => unlinkMember(s, mine.id));
        changed = true;
      } else if (!mine) {
        const pick = nameMatch(fam.members.filter((m) => m.relation !== "self"), u.name);
        if (pick) {
          updateFamily((s) => linkAccount(s, pick.id, u.id, u.image));
          changed = true;
        }
      }
    }
  }
  if (changed) await syncNow();
}

/** Removes the account and photo from one profile (the drawn avatar shows again). */
export function unlinkMember(s: FamilyState, memberId: string, at = new Date().toISOString()): FamilyState {
  return {
    ...s,
    members: s.members.map((x) => {
      if (x.id !== memberId) return x;
      const { account: _a, photo: _p, ...rest } = x;
      return { ...rest, linkedAt: at };
    }),
  };
}

const first = (name: string) => name.trim().split(/\s+/)[0]?.toLowerCase() ?? "";

/** For someone who joined a family: the one unlinked profile whose first name matches their Google
 *  name (Priya Sharma -> "Priya"). Nothing when it is unclear; they pick in Settings instead. */
export function nameMatch<T extends { name: string; account?: string; relation?: string }>(members: T[], googleName: string | null | undefined): T | undefined {
  const want = first(googleName ?? "");
  if (want.length < 2) return undefined;
  const hits = members.filter((m) => !m.account && first(m.name) === want);
  return hits.length === 1 ? hits[0] : undefined;
}

/** Link or unlink this account's profile by hand (Settings). */
export function setMyProfile(memberId: string | null) {
  const u = state.user;
  if (!u) return;
  updateFamily((s) => linkAccount(s, memberId, u.id, u.image));
  void syncNow();
}

/** A new phone with no language chosen yet takes the one saved to the account in Settings. */
async function applySavedLang() {
  try {
    if (localStorage.getItem("fitly:lang")) return;
    const res = await fetch("/api/settings", { credentials: "same-origin", cache: "no-store" });
    if (!res.ok) return;
    const { lang } = (await res.json()) as { lang?: string | null };
    if (lang === "en" || lang === "hi" || lang === "bn") setLang(lang);
  } catch {}
}

/** True when this phone has changes the cloud has not seen yet. */
export const hasLocalChanges = (s: FamilyState) => state.user !== null && (!lastSynced || !sameFamily(s, lastSynced));

/** Must match MAX_BYTES in app/api/sync/route.ts. */
const SYNC_MAX_BYTES = 4_000_000;

/** The upload, gzipped where the browser can (about 5 to 10 times smaller on mobile data). */
async function packed(json: string): Promise<{ body: Blob; headers: Record<string, string> }> {
  const plain = { body: new Blob([json]), headers: { "Content-Type": "application/json" } };
  if (typeof CompressionStream === "undefined") return plain;
  try {
    const body = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
    return { body, headers: { "Content-Type": "application/json", "X-Fitly-Gzip": "1" } };
  } catch {
    return plain;
  }
}
class SyncTooBig extends Error {}
let warnedTooBig = false;

export function syncNow(): Promise<void> {
  if (!state.user) return Promise.resolve();
  if (inFlight) return inFlight;
  inFlight = (async () => {
    set({ phase: "syncing", error: null });
    try {
      const local = getFamily();
      const { body, headers } = await packed(JSON.stringify({ data: local }));
      if (body.size > SYNC_MAX_BYTES) throw new SyncTooBig();
      const sentAt = Date.now();
      const res = await fetch("/api/sync", {
        method: "PUT",
        headers,
        body,
        cache: "no-store",
      });
      if (res.status === 413) throw new SyncTooBig();
      if (res.status === 401) {
        lastSynced = null;
        return set({ phase: "signed-out", user: null });
      }
      if (!res.ok) throw new Error(String(res.status));
      const { data, now, kept } = (await res.json()) as { data: FamilyState; now?: number; kept?: string[] };
      if (kept?.length) {
        const names = data.members.filter((m) => kept.includes(m.id)).map((m) => m.name).join(", ");
        fx({ kind: "toast", text: tr("Only the person who started the family can delete profiles, so {names} stayed.", { names }) });
        set({ owner: false });
      }
      if (typeof now === "number") setClockOffset(now, sentAt, Date.now());
      // If the family changed on this phone while the request was out, keep it: the agent
      // pushes again shortly and the server merges both.
      if (getFamily() === local) {
        const merged = { ...data, activeId: local.activeId ?? data.activeId };
        if (!sameFamily(local, merged) || local.savedAt !== merged.savedAt) replaceFamily(merged);
        lastSynced = merged;
      } else {
        lastSynced = data;
      }
      set({ phase: "synced", lastSync: Date.now() });
    } catch (e) {
      if (e instanceof SyncTooBig && !warnedTooBig) {
        warnedTooBig = true;
        fx({ kind: "toast", text: tr("Your family's data is too large to sync. Download a backup in Settings and write to us from Help, so nothing is lost."), href: "/help" });
      }
      set({
        phase: "error",
        error: e instanceof SyncTooBig
          ? "Your family's data is too large to sync. Download a backup in Settings and write to us from Help, so nothing is lost."
          : "Sync failed. It will try again when you are online.",
      });
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

export async function signInWithGoogle(next = "/account") {
  await authClient.signIn.social({ provider: "google", callbackURL: `${window.location.origin}${next}` });
}

export async function signOut() {
  try {
    await authClient.signOut();
  } finally {
    lastSynced = null;
    set({ phase: "signed-out", user: null, lastSync: null, owner: undefined });
  }
}

export async function deleteCloudCopy(): Promise<boolean> {
  const res = await fetch("/api/sync", { method: "DELETE", cache: "no-store" });
  if (res.ok) lastSynced = null;
  return res.ok;
}

// ---------- Sharing one family between several Google accounts ----------

export type FamilyPerson = { id: string; name: string; email: string; image: string | null; owner: boolean; you: boolean };
const INVITE_KEY = "fitly:invite";

export async function familyPeople(): Promise<{ owner: boolean; people: FamilyPerson[] } | null> {
  const res = await fetch("/api/family", { cache: "no-store" });
  return res.ok ? res.json() : null;
}

/** A link that lets a spouse or parent sign in with their own Google account and share this family. */
/** An invite link; with a profile id, whoever opens it is linked to that profile. */
export async function createInvite(memberId?: string): Promise<string | null> {
  await syncNow(); // make sure the family is in the cloud before anyone joins it
  const res = await fetch("/api/family/invite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(memberId ? { memberId } : {}), cache: "no-store" });
  if (!res.ok) return null;
  const { code } = (await res.json()) as { code: string };
  return `${window.location.origin}/account?invite=${code}`;
}

export const pendingInvite = () => {
  try {
    return localStorage.getItem(INVITE_KEY);
  } catch {
    return null;
  }
};
export const rememberInvite = (code: string | null) => {
  try {
    if (code) localStorage.setItem(INVITE_KEY, code);
    else localStorage.removeItem(INVITE_KEY);
  } catch {}
};

/** Join the family behind an invite code, then pull it onto this phone. */
export async function joinFamily(code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  // Send this phone's profiles first so they are merged in, not lost.
  await syncNow();
  const res = await fetch("/api/family/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), cache: "no-store" });
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) return { ok: false, error: body.error ?? "Could not join right now. Try again." };
  rememberInvite(null);
  lastSynced = null;
  await syncNow();
  linkTried = false;
  await linkMe();
  return { ok: true };
}

/** Owner removes someone, or (without an id) this account leaves the family it joined. */
export async function removeFromFamily(userId?: string): Promise<string | null> {
  const res = await fetch("/api/family", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId }), cache: "no-store" });
  if (res.ok) {
    lastSynced = null;
    await syncNow();
    return null;
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  return body.error ?? "Could not do that right now.";
}

// ---------- Bringing back deleted profiles (from the cloud's daily copies) ----------

export type DeletedProfile = { id: string; name: string; relation?: string; day: string };

export async function deletedProfiles(): Promise<DeletedProfile[]> {
  const res = await fetch("/api/family/restore", { cache: "no-store" }).catch(() => null);
  if (!res?.ok) return [];
  return ((await res.json()) as { profiles: DeletedProfile[] }).profiles ?? [];
}

export async function restoreDeleted(id: string): Promise<string | null> {
  await syncNow();
  const res = await fetch("/api/family/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }), cache: "no-store" });
  if (!res.ok) return ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not do that right now.";
  lastSynced = null;
  await syncNow();
  return null;
}
