"use client";
// One shared family store backed by localStorage, synced across components and browser tabs.
import { useSyncExternalStore } from "react";
import { defaultFamily, parseFamily, STORAGE_KEY, type FamilyState } from "./family";
import { serverNow, stampChanges } from "./stamps";
import { t as tr } from "./i18n";

const SERVER_STATE = defaultFamily();
let cache: FamilyState | null = null;
const listeners = new Set<() => void>();

function read(): FamilyState {
  if (cache) return cache;
  try {
    cache = parseFamily(localStorage.getItem(STORAGE_KEY));
  } catch {
    cache = defaultFamily();
  }
  return cache;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/** Change the family on this phone. Every changed item is stamped so syncing keeps the newest change. */
export function updateFamily(fn: (s: FamilyState) => FamilyState) {
  const prev = read();
  const next = fn(prev);
  if (next === prev) return;
  const now = serverNow();
  const stamps = stampChanges(prev, next, Math.floor(now.getTime() / 1000));
  cache = { ...next, savedAt: now.toISOString(), ...(stamps ? { stamps } : {}) };
  write();
}

/** Replace the stored family as-is (keeps its savedAt). Used after a cloud sync. */
export function replaceFamily(next: FamilyState) {
  cache = next;
  write();
}

let warnedFull = false;
function write() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch (e) {
    // Storage full or blocked (private mode): keep working in memory for this visit, and say so
    // once, because changes will be gone after the app is closed unless they reach the cloud.
    if (!warnedFull && typeof window !== "undefined") {
      warnedFull = true;
      const full = e instanceof DOMException && (e.name === "QuotaExceededError" || e.code === 22);
      window.setTimeout(() => fx({ kind: "toast", text: full ? tr("This phone's storage for Fitly is full. Sign in to keep your changes safe in the cloud.") : tr("Fitly can't save on this phone (private browsing?). Changes last until you close the app."), href: "/account" }), 0);
    }
  }
  listeners.forEach((l) => l());
}

export const getFamily = read;

export function useFamily(): FamilyState {
  return useSyncExternalStore(subscribe, read, () => SERVER_STATE);
}

const noop = () => () => {};
/** False during server render and hydration, true after: avoids flashing onboarding to existing users. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

// ---------- Celebrations (confetti, +XP toasts, level up) ----------

export type FxEvent = { kind: "xp"; amount: number; label: string } | { kind: "confetti" } | { kind: "toast"; text: string; href?: string } | { kind: "levelup"; level: number; title: string };

export function fx(e: FxEvent) {
  window.dispatchEvent(new CustomEvent<FxEvent>("fitly:fx", { detail: e }));
}

export function haptic(pattern: number | number[] = 12) {
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}
