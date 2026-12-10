"use client";
// Reminder settings: notifications while the app is open, plus calendar alarms that work on every phone.
import { useEffect, useMemo, useState } from "react";
import { googleCalendarLink, localIso, newId, remindersIcs, type Reminder } from "@/lib/family";
import { updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { SITE } from "@/lib/site";
import Icon3D from "@/components/Icon3D";
import { notify } from "./ReminderAgent";

type Perm = "default" | "granted" | "denied" | "unsupported";

export default function RemindersApp() {
  const hydrated = useHydrated();
  const s = useFamily();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const [perm, setPerm] = useState<Perm>("default");

  useEffect(() => {
    // Read the browser's permission once on mount; it is not available during server render.
    setPerm(typeof Notification === "undefined" ? "unsupported" : (Notification.permission as Perm));
  }, []);

  if (!hydrated) return <div className="skeleton" aria-busy="true" />;

  const setR = (id: string, patch: Partial<Reminder>) => updateFamily((st) => ({ ...st, reminders: st.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const sorted = [...s.reminders].sort((a, b) => a.time.localeCompare(b.time));

  const ask = async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setPerm(p as Perm);
    if (p === "granted") notify("Fitly reminders are on", "We'll nudge you for water, walks and your checklist.", "/today", "fitly-welcome");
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
          <p className="eyebrow">Stay on track</p>
          <h1>Reminders</h1>
          <p className="lead">Gentle nudges for water, meals, walks, medicines and your evening check-in.</p>
        </div>
        <Icon3D name="bell" size={72} />
      </header>

      <section className="perm-card">
        {perm === "granted" ? (
          <>
            <Icon3D name="shield" size={40} />
            <div>
              <b>Notifications are on</b>
              <p className="small muted">Reminders appear while Fitly is open or running in the background. For alarms that always ring, add them to your calendar below.</p>
            </div>
            <button className="btn ghost small-btn" onClick={() => notify("Test reminder", "Time for a glass of water!", "/today", "fitly-test")}>
              Test
            </button>
          </>
        ) : perm === "denied" ? (
          <>
            <Icon3D name="bell" size={40} muted />
            <div>
              <b>Notifications are blocked</b>
              <p className="small muted">Allow them in your browser&apos;s site settings for this site, or use calendar alarms below.</p>
            </div>
          </>
        ) : perm === "unsupported" ? (
          <>
            <Icon3D name="bell" size={40} muted />
            <div>
              <b>This browser cannot show notifications</b>
              <p className="small muted">On iPhone, add Fitly to the Home Screen first. Calendar alarms below work everywhere.</p>
            </div>
          </>
        ) : (
          <>
            <Icon3D name="bell" size={40} />
            <div>
              <b>Turn on notifications</b>
              <p className="small muted">So Fitly can remind you while the app is open.</p>
            </div>
            <button className="btn small-btn" onClick={ask}>
              Turn on
            </button>
          </>
        )}
      </section>

      <ul className="reminder-list">
        {sorted.map((r) => (
          <li key={r.id} className={r.enabled ? undefined : "is-off"}>
            <input type="time" value={r.time} aria-label="Time" onChange={(e) => e.target.value && setR(r.id, { time: e.target.value })} />
            <div className="rem-main">
              <input value={r.label} aria-label="Reminder text" maxLength={60} onChange={(e) => setR(r.id, { label: e.target.value })} />
              <div className="rem-meta">
                <select value={r.memberId ?? ""} aria-label="For" onChange={(e) => setR(r.id, { memberId: e.target.value || null })}>
                  <option value="">Everyone</option>
                  {s.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <a href={googleCalendarLink(r, today)} target="_blank" rel="noopener noreferrer">
                  + Google Calendar
                </a>
                <button className="link-button danger" onClick={() => updateFamily((st) => ({ ...st, reminders: st.reminders.filter((x) => x.id !== r.id) }))}>
                  Delete
                </button>
              </div>
            </div>
            <label className="switch">
              <input type="checkbox" checked={r.enabled} onChange={(e) => setR(r.id, { enabled: e.target.checked })} aria-label={`${r.label} on or off`} />
              <span />
            </label>
          </li>
        ))}
      </ul>
      <div className="btn-row">
        <button
          className="btn ghost"
          onClick={() => updateFamily((st) => ({ ...st, reminders: [...st.reminders, { id: newId(), time: "12:00", label: "Medicine", memberId: null, enabled: true }] }))}
        >
          + Add reminder
        </button>
        <button className="btn secondary" onClick={downloadIcs}>
          <Icon3D name="calendar" size={20} /> Add all to calendar (.ics)
        </button>
      </div>
      <p className="muted small">
        Calendar alarms ring even when Fitly is closed. On Android, tap “+ Google Calendar” on each reminder; on iPhone, use “Add all to
        calendar”. Push reminders that need no setup are coming with Fitly accounts.
      </p>
    </div>
  );
}
