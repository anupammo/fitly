"use client";
// Keeps this phone's family in step with the signed-in user's cloud copy.
import { useSyncExternalStore } from "react";
import { authClient } from "./auth/client";
import { sameFamily, type FamilyState } from "./family";
import { getFamily, replaceFamily } from "./useFamily";

export type SyncUser = { id: string; name: string; email: string; image?: string | null };
export type SyncState = {
  phase: "loading" | "unavailable" | "signed-out" | "syncing" | "synced" | "error";
  user: SyncUser | null;
  lastSync: number | null;
  error: string | null;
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
    const probe = await fetch("/api/auth/get-session", { credentials: "same-origin", cache: "no-store" });
    if (probe.status === 503) return set({ phase: "unavailable", user: null });
    const res = await authClient.getSession();
    const u = (res as { data?: { user?: SyncUser } | null })?.data?.user ?? null;
    if (!u) {
      lastSynced = null;
      return set({ phase: "signed-out", user: null });
    }
    set({ user: { id: u.id, name: u.name, email: u.email, image: u.image ?? null } });
    await syncNow();
  } catch {
    set({ phase: state.user ? "error" : "signed-out", error: "Could not reach Fitly. Check your internet." });
  }
}

/** True when this phone has changes the cloud has not seen yet. */
export const hasLocalChanges = (s: FamilyState) => state.user !== null && (!lastSynced || !sameFamily(s, lastSynced));

export function syncNow(): Promise<void> {
  if (!state.user) return Promise.resolve();
  if (inFlight) return inFlight;
  inFlight = (async () => {
    set({ phase: "syncing", error: null });
    try {
      const local = getFamily();
      const res = await fetch("/api/sync", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: local }),
        cache: "no-store",
      });
      if (res.status === 401) {
        lastSynced = null;
        return set({ phase: "signed-out", user: null });
      }
      if (!res.ok) throw new Error(String(res.status));
      const { data } = (await res.json()) as { data: FamilyState };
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
    } catch {
      set({ phase: "error", error: "Sync failed. It will try again when you are online." });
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
    set({ phase: "signed-out", user: null, lastSync: null });
  }
}

export async function deleteCloudCopy(): Promise<boolean> {
  const res = await fetch("/api/sync", { method: "DELETE", cache: "no-store" });
  if (res.ok) lastSynced = null;
  return res.ok;
}
