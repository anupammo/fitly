"use client";
// The owner's public settings on this phone: fetched once per page load (kept 10 minutes),
// then mirrored onto <html data-off="kitchen …"> so CSS hides switched-off features' links.
import { useSyncExternalStore } from "react";
import { cleanConfig, DEFAULT_CONFIG, publicConfig, type Feature, type PublicConfig } from "./appConfig";
import { setDefaultNudge } from "./family";

const KEY = "fitly:config:v1";
const TTL = 10 * 60 * 1000;
let state: PublicConfig = publicConfig(DEFAULT_CONFIG);
let started = false;
const listeners = new Set<() => void>();

function apply(c: PublicConfig) {
  state = c;
  setDefaultNudge(c.defaultNudge);
  if (c.off.length) document.documentElement.dataset.off = c.off.join(" ");
  else delete document.documentElement.dataset.off;
  listeners.forEach((l) => l());
}

export async function startConfig() {
  if (started) return;
  started = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { at: number; c: unknown } | null;
    if (saved) apply(publicConfig(cleanConfig(saved.c)));
    if (saved && Date.now() - saved.at < TTL) return;
  } catch {
    // Storage blocked: just fetch.
  }
  try {
    const res = await fetch("/api/config", { cache: "no-store" });
    if (!res.ok) return;
    const c = publicConfig(cleanConfig(await res.json()));
    apply(c);
    try {
      localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), c }));
    } catch {}
  } catch {
    // Offline: keep the saved or default settings.
  }
}

export function useAppConfig(): PublicConfig {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => state,
  );
}

export const isOff = (c: PublicConfig, f: Feature) => c.off.includes(f);
