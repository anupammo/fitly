"use client";
// Children's vaccines on the health file: what is due, overdue or coming up, from the date of birth.
// "Given" files a vaccine entry in the history (checkup "v:<id>"); copying a vaccination card is
// one tap for everything already past.
import { useEffect, useState } from "react";
import { ageOf, localIso, type Member } from "@/lib/family";
import { VAX_MAX_AGE, vaccinePlan, type VaxItem } from "@/lib/vaccines";
import { cleanEntry, dropEntry, liveHistory, saveEntry } from "@/lib/medical";
import { fx, getFamily, haptic, updateFamily } from "@/lib/useFamily";
import { enablePush, pushSupported, pushWanted } from "@/lib/pushClient";
import { locale, t as tr, useLang } from "@/lib/i18n";

const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });

export default function VaccineCard({ member }: { member: Member }) {
  useLang();
  const today = localIso();
  const [all, setAll] = useState(false);
  const [dob, setDob] = useState("");
  if (ageOf(member, today) > VAX_MAX_AGE) return null;
  const plan = vaccinePlan(member, today);

  const give = (x: VaxItem, date: string) => {
    const e = cleanEntry({ kind: "vaccine", checkup: `v:${x.v.id}`, title: x.v.name, date: date > today ? today : date });
    if (!e) return;
    haptic(8);
    updateFamily((s) => saveEntry(s, member.id, e));
  };
  const undo = (x: VaxItem) => {
    const e = liveHistory(member).find((h) => h.kind === "vaccine" && h.checkup === `v:${x.v.id}`);
    if (e) updateFamily((s) => dropEntry(s, member.id, e.id));
  };

  if (!plan)
    return (
      <section className="card health-sec" id="vaccines" aria-labelledby="vx-title">
        <h2 id="vx-title" className="card-title">
          💉 {tr("Vaccines")}
        </h2>
        <p className="muted">{tr("Add {name}'s date of birth to see which vaccines are due.", { name: member.name })}</p>
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || dob > today) return;
            updateFamily((s) => ({ ...s, members: s.members.map((m) => (m.id === member.id ? { ...m, birthDate: dob, birthYear: Number(dob.slice(0, 4)) } : m)) }));
          }}
        >
          <input type="date" max={today} value={dob} onChange={(e) => setDob(e.target.value)} aria-label={tr("Date of birth")} required />
          <button className="btn" type="submit">
            {tr("Save")}
          </button>
        </form>
      </section>
    );

  const past = plan.filter((x) => x.state === "overdue" || x.state === "due");
  const open = plan.filter((x) => x.state !== "done" && x.state !== "later");
  const shown = all ? plan : open.length ? open.slice(0, 8) : plan.filter((x) => x.state === "later").slice(0, 3);
  const done = plan.filter((x) => x.state === "done").length;
  return (
    <section className="card health-sec" id="vaccines" aria-labelledby="vx-title">
      <div className="health-sec-head">
        <h2 id="vx-title" className="card-title">
          💉 {tr("Vaccines")}
        </h2>
        <span className="muted small">{tr("{n} of {d} given", { n: done, d: plan.length })}</span>
      </div>
      <p className="muted small">{tr("India's free government schedule (UIP), plus optional vaccines paediatricians recommend (IAP). Follow your child's doctor.")}</p>
      {past.length > 2 && (
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            if (!window.confirm(tr("Mark all {n} vaccines due before today as given, on their due dates? Do this only if the vaccination card shows them.", { n: past.length }))) return;
            for (const x of past) give(x, x.due);
            fx({ kind: "toast", text: tr("Saved ✅") });
          }}
        >
          📒 {tr("Copy from the vaccination card: all {n} given", { n: past.length })}
        </button>
      )}
      {plan.some((x) => x.state !== "done") && <VaxReminders />}
      <ul className="ck-list">
        {shown.map((x) => (
          <li key={x.v.id} className={`ck-row vx-${x.state} ${x.state === "overdue" ? "ck-overdue" : x.state === "done" ? "ck-ok" : x.state === "due" ? "ck-unknown" : ""}`}>
            <span className="ck-emoji" aria-hidden>
              {x.state === "done" ? "✅" : "💉"}
            </span>
            <div className="ck-main">
              <b>
                {tr(x.v.name)} {x.v.plan === "iap" && <small className="vx-tag">{tr("Optional")}</small>}
              </b>
              <small className="muted">{tr(x.v.for)}</small>
            </div>
            <span className="ck-badge">
              {x.state === "done"
                ? tr("Given {date}", { date: day(x.given!) })
                : x.state === "overdue"
                  ? tr("Overdue since {date}", { date: day(x.due) })
                  : x.state === "due"
                    ? tr("Due now")
                    : tr("Due {date}", { date: day(x.due) })}
            </span>
            {x.state === "done" ? (
              <button type="button" className="link-button small" onClick={() => undo(x)}>
                {tr("Undo")}
              </button>
            ) : x.state !== "later" ? (
              <button type="button" className="btn btn-ghost small-btn" onClick={() => give(x, x.state === "overdue" ? x.due : today)}>
                ✅ {tr("Given")}
              </button>
            ) : (
              <span />
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="link-button" onClick={() => setAll(!all)}>
        {all ? tr("Show less") : tr("See the full schedule ({n})", { n: plan.length })}
      </button>
    </section>
  );
}

/** Says when vaccine reminders arrive, or offers to turn on notifications for them. */
function VaxReminders() {
  useLang();
  const [state, setState] = useState<"on" | "off" | "blocked" | "none" | null>(null);
  useEffect(() => {
    if (!pushSupported()) return setState("none");
    if (Notification.permission === "denied") return setState("blocked");
    setState(pushWanted() && Notification.permission === "granted" ? "on" : "off");
  }, []);
  if (!state || state === "none") return null;
  if (state === "on") return <p className="vx-remind small">🔔 {tr("Reminders on: a week before, the evening before and on the morning of each vaccine day.")}</p>;
  if (state === "blocked") return <p className="vx-remind small muted">🔕 {tr("Notifications are blocked for Fitly. Allow them in your browser or phone settings to get vaccine reminders.")}</p>;
  return (
    <button
      type="button"
      className="btn btn-ghost vx-remind-btn"
      onClick={async () => {
        const r = await enablePush(getFamily());
        setState(r === "on" ? "on" : r === "denied" ? "blocked" : "off");
        fx({ kind: "toast", text: r === "on" ? tr("Vaccine reminders on 🔔") : tr("Couldn't turn on reminders. Try again later.") });
      }}
    >
      🔔 {tr("Remind me before each vaccine")}
    </button>
  );
}
