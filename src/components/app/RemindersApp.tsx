"use client";
// Reminder settings: notifications while the app is open, plus calendar alarms that work on every phone.
import { useEffect, useMemo, useState } from "react";
import { applyNudgeLevel, googleCalendarLink, localIso, newId, NUDGE_LEVELS, remindersIcs, type NudgeLevel, type Reminder } from "@/lib/family";
import { updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { SITE } from "@/lib/site";
import Icon3D from "@/components/Icon3D";
import { notify } from "./ReminderAgent";
import { t as tr, useLang } from "@/lib/i18n";
import { disablePush, enablePush, pushSupported, pushWanted } from "@/lib/pushClient";

type Perm = "default" | "granted" | "denied" | "unsupported";

export default function RemindersApp() {
  useLang();
  const hydrated = useHydrated();
  const s = useFamily();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const [perm, setPerm] = useState<Perm>("default");
  const [push, setPush] = useState<"on" | "off" | "failed" | "unsupported">("off");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Read the browser's permission once on mount; it is not available during server render.
    setPerm(typeof Notification === "undefined" ? "unsupported" : (Notification.permission as Perm));
    setPush(!pushSupported() ? "unsupported" : pushWanted() ? "on" : "off");
  }, []);

  if (!hydrated) return <div className="skeleton" aria-busy="true" />;

  const setR = (id: string, patch: Partial<Reminder>) => updateFamily((st) => ({ ...st, reminders: st.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const sorted = [...s.reminders].sort((a, b) => a.time.localeCompare(b.time));

  const turnOn = async () => {
    setBusy(true);
    const r = await enablePush(s);
    setBusy(false);
    setPerm(typeof Notification === "undefined" ? "unsupported" : (Notification.permission as Perm));
    setPush(r === "on" ? "on" : r === "failed" ? "failed" : "off");
    if (r === "on") notify(tr("Fitly reminders are on"), tr("We'll nudge you for water, walks and your checklist."), "/today", "fitly-welcome");
  };

  const turnOff = async () => {
    await disablePush();
    setPush("off");
  };

  const downloadIcs = () => {
    const ics = remindersIcs(s.reminders, today, `${SITE.url}/today`);
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "fitly-reminders.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="eyebrow">{tr("Stay on track")}</p>
          <h1>{tr("Reminders")}</h1>
          <p className="lead">{tr("Gentle nudges for water, meals, walks, medicines and your evening check-in.")}</p>
        </div>
        <Icon3D name="bell" size={72} />
      </header>

      <section className="perm-card">
        {perm === "granted" && push === "on" ? (
          <>
            <Icon3D name="bell" size={40} />
            <div>
              <b>{tr("Reminders are on, even when Fitly is closed")}</b>
              <p className="small muted">{tr("They arrive within a few minutes of the time you set.")}</p>
              <button className="link-button" onClick={turnOff}>
                {tr("Turn off")}
              </button>
            </div>
            <button className="btn ghost small-btn" onClick={() => notify(tr("Test reminder"), tr("Time for a glass of water!"), "/today", "fitly-test")}>
              {tr("Test")}
            </button>
          </>
        ) : perm === "denied" ? (
          <>
            <Icon3D name="bell" size={40} muted />
            <div>
              <b>{tr("Notifications are blocked")}</b>
              <p className="small muted">{tr("Allow them in your browser's site settings for this site, or use calendar alarms below.")}</p>
            </div>
          </>
        ) : perm === "unsupported" || push === "unsupported" ? (
          <>
            <Icon3D name="bell" size={40} muted />
            <div>
              <b>{perm === "granted" ? tr("Reminders work while Fitly is open") : tr("This browser cannot show notifications")}</b>
              <p className="small muted">{tr("On iPhone, add Fitly to the Home Screen first and open it from there. Calendar alarms below work everywhere.")}</p>
            </div>
          </>
        ) : (
          <>
            <Icon3D name="bell" size={40} />
            <div>
              <b>{tr("Get reminders even when Fitly is closed")}</b>
              <p className="small muted">{push === "failed" ? tr("That didn't work. Check your internet and try again.") : tr("Water, walks, medicines and your check-in, right on your lock screen.")}</p>
            </div>
            <button className="btn small-btn" disabled={busy} onClick={turnOn}>
              {busy ? "…" : tr("Turn on")}
            </button>
          </>
        )}
      </section>

      <section className="section-tight">
        <div className="section-head">
          <h2>{tr("How often should Fitly nudge you?")}</h2>
        </div>
        <div className="level-pick" role="radiogroup" aria-label={tr("How often should Fitly nudge you?")}>
          {(Object.keys(NUDGE_LEVELS) as NudgeLevel[]).map((l) => (
            <label key={l}>
              <input
                type="radio"
                name="nudge-level"
                checked={(s.nudgeLevel ?? "balanced") === l}
                onChange={() => updateFamily((st) => ({ ...st, nudgeLevel: l, reminders: applyNudgeLevel(st.reminders, l) }))}
              />
              <span>
                <b>{tr(NUDGE_LEVELS[l].label)}</b>
                <small>{tr(NUDGE_LEVELS[l].detail)}</small>
              </span>
            </label>
          ))}
        </div>
        <p className="muted small">{tr("Reminders use your latest numbers: how much water you've had, whether you've worked out, and how long your streak is.")}</p>
      </section>

      <ul className="reminder-list">
        {sorted.map((r) => (
          <li key={r.id} className={r.enabled ? undefined : "is-off"}>
            <input type="time" value={r.time} aria-label={tr("Time")} onChange={(e) => e.target.value && setR(r.id, { time: e.target.value, auto: false })} />
            <div className="rem-main">
              <input value={tr(r.label)} aria-label={tr("Reminder text")} maxLength={90} onChange={(e) => setR(r.id, { label: e.target.value, auto: false })} />
              <div className="rem-meta">
                <select value={r.memberId ?? ""} aria-label={tr("For")} onChange={(e) => setR(r.id, { memberId: e.target.value || null })}>
                  <option value="">{tr("Everyone")}</option>
                  {s.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                {r.url?.startsWith("/checkin") && (
                  <a href={r.url} className="tag">
                    {tr("Check-in")}
                  </a>
                )}
                <a href={googleCalendarLink(r, today)} target="_blank" rel="noopener noreferrer">
                  + Google Calendar
                </a>
                <button className="link-button danger" onClick={() => updateFamily((st) => ({ ...st, reminders: st.reminders.filter((x) => x.id !== r.id) }))}>
                  {tr("Delete")}
                </button>
              </div>
            </div>
            <label className="switch">
              <input type="checkbox" checked={r.enabled} onChange={(e) => setR(r.id, { enabled: e.target.checked })} aria-label={tr("{label} on or off", { label: r.label })} />
              <span />
            </label>
          </li>
        ))}
      </ul>
      <div className="btn-row">
        <button
          className="btn ghost"
          onClick={() => updateFamily((st) => ({ ...st, reminders: [...st.reminders, { id: newId(), time: "12:00", label: tr("Medicine"), memberId: null, enabled: true }] }))}
        >
          {tr("+ Add reminder")}
        </button>
        <button className="btn secondary" onClick={downloadIcs}>
          <Icon3D name="calendar" size={20} /> {tr("Add all to calendar (.ics)")}
        </button>
      </div>
      <p className="muted small">
        {tr(
          "Calendar alarms ring even when Fitly is closed. On Android, tap “+ Google Calendar” on each reminder; on iPhone, use “Add all to calendar”.",
        )}
      </p>
    </div>
  );
}
