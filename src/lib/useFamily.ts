"use client";
// One shared family store backed by localStorage, synced across components and browser tabs.
import { useSyncExternalStore } from "react";
import { defaultFamily, parseFamily, STORAGE_KEY, type FamilyState } from "./family";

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

export function updateFamily(fn: (s: FamilyState) => FamilyState) {
  cache = { ...fn(read()), savedAt: new Date().toISOString() };
  write();
}

/** Replace the stored family as-is (keeps its savedAt). Used after a cloud sync. */
export function replaceFamily(next: FamilyState) {
  cache = next;
  write();
}

function write() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Storage full or blocked (private mode): keep working in memory for this visit.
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
