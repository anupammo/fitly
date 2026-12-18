"use client";
// Calls to /api/settings from the phone.
import type { SettingsView } from "./settings";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

async function call<T>(method: string, url: string, body?: unknown): Promise<Result<T>> {
  try {
    const res = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = (await res.json().catch(() => ({}))) as T & { error?: string };
    return res.ok ? { ok: true, data: j } : { ok: false, error: j.error ?? "Something went wrong. Try again." };
  } catch {
    return { ok: false, error: "Could not reach Fitly. Check your internet." };
  }
}

export const getSettings = () => call<SettingsView>("GET", "/api/settings");
export const saveSettings = (patch: Record<string, unknown>) => call<SettingsView>("PUT", "/api/settings", patch);
export const forgetSettings = () => call<SettingsView>("DELETE", "/api/settings");
export const sendCode = (channel: "sms" | "whatsapp") => call<{ sent: true }>("POST", "/api/settings/verify", { action: "start", channel });
export const checkCode = (channel: "sms" | "whatsapp", code: string) => call<{ verified: true }>("POST", "/api/settings/verify", { action: "check", channel, code });
