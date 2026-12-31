"use client";
// Web push on this phone: subscribe, keep the server's copy of the reminder times current, unsubscribe.
import type { FamilyState } from "./family";
import { t } from "./i18n";
import { dailyTip } from "./tip";
import { SMART } from "./nudges";
import { followUps, getAlertPrefs } from "./alerts";
import { localIso, mainMember } from "./family";
import { phoneReminders } from "./vaccineReminders";
import { countWarn } from "./warnStats";

const FLAG = "fitly:push";
const HASH = "fitly:push-hash";
const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && typeof Notification !== "undefined" && KEY.length > 0;

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {}
  },
};

export const pushWanted = () => store.get(FLAG) === "on";


function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  return navigator.serviceWorker.ready;
}

function payload(sub: PushSubscription, s: FamilyState) {
  return JSON.stringify({
    subscription: sub.toJSON(),
    tzOffset: -new Date().getTimezoneOffset(),
    // Labels and title go out in the language the app is set to.
    title: t("Fitly reminder"),
    // A reminder the user rewrote keeps their words: a changed id stops the phone swapping in smart text.
    reminders: phoneReminders(s, localIso()).map((r) => ({
      ...r,
      id: r.auto === false && SMART.has(r.id) ? `${r.id}-own` : r.id,
      label: r.id === "q-tip" ? dailyTip(s) ?? t(r.label) : t(r.label),
    })).concat(followUps(getAlertPrefs(), mainMember(s)).map((r) => ({ ...r, label: t(r.label) }))),
    members: s.members.map((m) => ({ id: m.id, name: m.name })),
    // Not read by the server: a new sign-in or link changes the body, so the phone is re-sent
    // and the server learns whose phone it is (for family reminders).
    v: 2,
    linked: s.members.map((m) => m.account ?? "").join(","),
  });
}

/** Send the reminder times to the server if they changed since the last send. */
export async function syncPush(s: FamilyState, force = false): Promise<boolean> {
  if (!pushSupported() || !pushWanted() || Notification.permission !== "granted") return false;
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) });
  const body = payload(sub, s);
  if (!force && store.get(HASH) === body) return true;
  const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body, cache: "no-store" });
  if (!res.ok) return false;
  store.set(HASH, body);
  return true;
}

export async function enablePush(s: FamilyState): Promise<"on" | "denied" | "failed"> {
  if (!pushSupported()) return "failed";
  const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (p !== "granted") return "denied";
  store.set(FLAG, "on");
  try {
    return (await syncPush(s, true)) ? "on" : "failed";
  } catch {
    return "failed";
  }
}

export async function disablePush() {
  store.set(FLAG, null);
  store.set(HASH, null);
  if (!pushSupported()) return;
  const sub = await (await registration()).pushManager.getSubscription();
  if (!sub) return;
  countWarn("push-off");
  await fetch("/api/push/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON() }) }).catch(() => {});
  await sub.unsubscribe().catch(() => false);
}
