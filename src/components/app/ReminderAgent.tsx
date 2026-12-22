"use client";
// Fires reminders while Fitly is open (or was opened within the reminder window).
// Uses a system notification when allowed, otherwise an in-app toast.
import { useEffect } from "react";
import { dueReminders, localIso } from "@/lib/family";
import { fx, getFamily, useFamily } from "@/lib/useFamily";
import { syncPush } from "@/lib/pushClient";
import { t, useLang } from "@/lib/i18n";
import { dailyTip } from "@/lib/tip";
import { buildSnap, pickNudge, saveSnap } from "@/lib/nudges";
import { notifyBase } from "@/lib/brand";
import { notifyIcon } from "@/lib/notifyIcon";
import { phoneReminders } from "@/lib/vaccineReminders";
import { getAlertPrefs, PATTERNS, subscribeAlertPrefs } from "@/lib/alerts";

const firedKey = (d: string) => `fitly:reminders-fired:${d}`;

export async function notify(title: string, body: string, url = "/today", tag?: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  const p = getAlertPrefs();
  const warn = tag?.startsWith("w-") ?? false;
  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[]; requireInteraction?: boolean } = {
    ...notifyBase(), body, tag, data: { url },
    // The topic's picture (water, sleep, meals…) as the large icon; the Fitly mark stays the badge.
    ...(tag ? { icon: notifyIcon(tag, `${title} ${body}`) ?? notifyBase().icon } : {}),
    ...(p.vibrate ? { vibrate: PATTERNS[p.pattern].ms } : {}),
    silent: !p.sound,
    ...(warn ? { renotify: true, requireInteraction: p.level === "strict" } : {}),
  };
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) {
      await reg.showNotification(title, options);
      return true;
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export default function ReminderAgent() {
  const family = useFamily();
  // Keep the server's copy of reminder times current so they arrive even when Fitly is closed.
  const lang = useLang();
  const pushKey = JSON.stringify([phoneReminders(family, localIso()), family.members.map((m) => [m.id, m.name]), lang, dailyTip(family)]);
  useEffect(() => {
    const t = window.setTimeout(() => void syncPush(getFamily()).catch(() => {}), 2000);
    return () => clearTimeout(t);
  }, [pushKey]);
  useEffect(
    () =>
      subscribeAlertPrefs(() => {
        void syncPush(getFamily()).catch(() => {});
        void saveSnap(buildSnap(getFamily(), (x) => t(x)));
      }),
    [],
  );

  // Today's numbers for the service worker, so a reminder that arrives while Fitly is closed
  // can say "3 of 8 glasses" or "your 5-day streak ends at midnight".
  useEffect(() => {
    const id = window.setTimeout(() => void saveSnap(buildSnap(getFamily(), (x) => t(x))), 500);
    return () => clearTimeout(id);
  }, [family, lang]);

  useEffect(() => {
    const check = () => {
      const s = getFamily();
      if (!s.members.length) return;
      const today = localIso();
      let fired: string[] = [];
      try {
        fired = JSON.parse(localStorage.getItem(firedKey(today)) ?? "[]");
      } catch {}
      const due = dueReminders(phoneReminders(s, today), new Date(), new Set(fired));
      if (!due.length) return;
      for (const r of due) {
        const who = r.memberId ? s.members.find((m) => m.id === r.memberId)?.name : null;
        const smart = r.memberId || r.auto === false ? null : pickNudge(r.id, buildSnap(s, (x) => t(x)), new Date());
        const label = r.id === "q-tip" ? dailyTip(s) ?? t(r.label) : smart ?? t(r.label);
        const text = who ? `${who}: ${label}` : label;
        notify(t("Fitly reminder"), text, r.url ?? "/today", r.id).then((shown) => {
          if (!shown || document.visibilityState === "visible") fx({ kind: "toast", text, href: r.url ?? "/today" });
        });
        fired.push(r.id);
      }
      try {
        localStorage.setItem(firedKey(today), JSON.stringify(fired));
        // Drop older days' keys.
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k?.startsWith("fitly:reminders-fired:") && k !== firedKey(today)) localStorage.removeItem(k);
        }
      } catch {}
    };
    const first = window.setTimeout(check, 3000);
    const id = window.setInterval(check, 30_000);
    const onVis = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return null;
}
