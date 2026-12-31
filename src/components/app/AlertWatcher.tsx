"use client";
// Watches today's checklist while Fitly is open. When someone falls behind (water, fruit and
// vegetables, movement, medicines), it rings the chosen tone, vibrates and shows a warning that
// stays until they act or snooze it. Firmness, tone and quiet hours come from Settings.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { localIso, mainMember } from "@/lib/family";
import { getFamily } from "@/lib/useFamily";
import { useSync } from "@/lib/sync";
import { COOLDOWN, DEFAULT_ALERTS, getAlertPrefs, inQuiet, ring, shows, subscribeAlertPrefs, warnings, type Warning } from "@/lib/alerts";
import { t as tr, useLang } from "@/lib/i18n";
import { notify } from "./ReminderAgent";
import { countWarn } from "@/lib/warnStats";

const shownKey = (d: string) => `fitly:alerts-shown:${d}`;

export function useAlertPrefs() {
  return useSyncExternalStore(subscribeAlertPrefs, getAlertPrefs, () => DEFAULT_ALERTS);
}

export const warningText = (w: Warning) => tr(w.text, w.vars) + (w.again ? ` ${tr("Second day in a row.")}` : "");

export default function AlertWatcher() {
  useLang();
  const sync = useSync();
  const [warn, setWarn] = useState<(Warning & { name: string }) | null>(null);
  const uid = sync.user?.id;
  const showing = useRef(false);
  showing.current = warn !== null;

  useEffect(() => {
    const check = () => {
      if (showing.current) return;
      const prefs = getAlertPrefs();
      const now = new Date();
      if (inQuiet(prefs, now)) return;
      const s = getFamily();
      // Warn the person holding this phone: their linked profile, else the main profile.
      const me = (uid && s.members.find((m) => m.account === uid)) || mainMember(s);
      if (!me) return;
      const date = localIso(now);
      let shown: Record<string, number> = {};
      try {
        shown = JSON.parse(localStorage.getItem(shownKey(date)) ?? "{}");
      } catch {}
      const due = warnings(s, me, now).find((w) => shows(prefs.level, w) && now.getTime() - (shown[w.task] ?? 0) > COOLDOWN[prefs.level] * 60_000);
      if (!due) return;
      shown[due.task] = now.getTime();
      try {
        localStorage.setItem(shownKey(date), JSON.stringify(shown));
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k?.startsWith("fitly:alerts-shown:") && k !== shownKey(date)) localStorage.removeItem(k);
        }
      } catch {}
      if (document.visibilityState !== "visible") {
        void notify(tr("Health warning"), warningText(due), `/today?task=${due.task}`, `w-${due.task}`);
        return;
      }
      setWarn({ ...due, name: me.name });
      ring(prefs);
      countWarn("shown");
    };
    const first = window.setTimeout(check, 8000);
    const id = window.setInterval(check, 60_000);
    const onVis = () => document.visibilityState === "visible" && window.setTimeout(check, 1500);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [uid]);

  if (!warn) return null;
  const strict = getAlertPrefs().level === "strict" && warn.severity === 2;
  const snooze = () => {
    try {
      const k = shownKey(localIso());
      const shown = JSON.parse(localStorage.getItem(k) ?? "{}");
      // Snoozing brings it back in 30 minutes whatever the level.
      shown[warn.task] = Date.now() - (COOLDOWN[getAlertPrefs().level] - 30) * 60_000;
      localStorage.setItem(k, JSON.stringify(shown));
    } catch {}
    countWarn("snoozed");
    setWarn(null);
  };
  return (
    <div className={strict ? "alert-backdrop" : undefined}>
      <div className={`alert-banner sev${warn.severity}${strict ? " strict" : ""}`} role="alertdialog" aria-live="assertive" aria-label={tr("Health warning")}>
        <span className="alert-icon" aria-hidden>
          ⚠️
        </span>
        <div className="alert-body">
          <b>{tr("{name}, time to catch up", { name: warn.name })}</b>
          <p>{warningText(warn)}</p>
          <div className="alert-actions">
            <Link
              href={`/today?task=${warn.task}`}
              className="btn btn-sm"
              onClick={(e) => {
                countWarn("acted");
                setWarn(null);
                // Already on Today: open the task's sheet in place.
                if (window.location.pathname === "/today") {
                  e.preventDefault();
                  window.dispatchEvent(new CustomEvent("fitly:open-task", { detail: warn.task }));
                }
              }}
            >
              {tr("Do it now")}
            </Link>
            <button type="button" className="btn btn-ghost btn-sm" onClick={snooze}>
              {tr("Snooze 30 min")}
            </button>
            <Link href="/settings#alerts" className="alert-settings" onClick={() => { countWarn("settings"); setWarn(null); }}>
              {tr("Alert settings")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
