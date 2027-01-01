"use client";
// Steps and distance through the day: quick adds, "set my total" from a phone's step counter,
// or a distance in km. Walks and runs in the activity log count too. The work commute can be
// added in one tap on work days.
import { useDialog } from "@/lib/useDialog";
import { useEffect, useState } from "react";
import { dailyTasks, isDone, targets, type Member } from "@/lib/family";
import { addMove, liveEntries, removeEntry } from "@/lib/diary";
import { COMMUTE_MODES, addSteps, cleanCommute, commuteDay, daySteps, kmToSteps, stepsToKm, strideM, type Commute, type CommuteMode } from "@/lib/daylog";
import { getFamily, haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";
import { CONNECT_URL, SYNC_URL, appLink, inAndroidApp, loadPhoneSteps, type PhoneSteps } from "@/lib/phoneSteps";
import { useMe } from "./ProfileBar";

const HC_STORE = "https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata";

/** What the phone's step counter said, and a way to sync again inside the Android app. */
function PhoneRow({ phone, mine }: { phone: number; mine: boolean }) {
  const [p, setP] = useState<PhoneSteps | null>(null);
  const [app, setApp] = useState(false);
  const [here, setHere] = useState("/today");
  useEffect(() => {
    const read = () => {
      setP(loadPhoneSteps());
      setApp(inAndroidApp());
      setHere(location.pathname + location.search);
    };
    read();
    window.addEventListener("fitly:phone-steps", read);
    return () => window.removeEventListener("fitly:phone-steps", read);
  }, []);
  if (!mine || (!app && !phone)) return null;
  const time = p?.at ? new Date(p.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null;
  if (p?.status === "denied")
    return (
      <p className="phone-steps">
        📱 {tr("Let Fitly read your steps from Health Connect to count them for you.")}{" "}
        <a className="btn small-btn" href={appLink(CONNECT_URL, here)}>{tr("Allow steps")}</a>
      </p>
    );
  if (p?.status === "update")
    return (
      <p className="phone-steps">
        📱 {tr("Get Health Connect from the Play Store to count your steps automatically.")}{" "}
        <a className="btn small-btn" href={HC_STORE} target="_blank" rel="noopener noreferrer">{tr("Get Health Connect")}</a>
      </p>
    );
  if (p?.status === "unavailable")
    return <p className="phone-steps">📱 {tr("This phone can't share steps with Fitly (Health Connect needs Android 9 or newer). Add your steps below.")}</p>;
  if (p?.status === "error")
    return (
      <p className="phone-steps">
        📱 {tr("Couldn't read steps from Health Connect just now.")}{" "}
        {app && <a className="btn small-btn" href={appLink(SYNC_URL, here)}>{tr("Try again")}</a>}
      </p>
    );
  return (
    <p className="phone-steps">
      <span>📱 {phone > 0 ? tr("{n} steps from your phone (Health Connect)", { n: fmt(phone) }) : tr("No steps from your phone yet today")}</span>
      {time && <span className="muted small">{tr("synced {time}", { time })}</span>}
      {app && (
        <>
          {" "}
          <a className="link-button" href={appLink(SYNC_URL, here)}>🔄 {tr("Sync now")}</a>
        </>
      )}
    </p>
  );
}

const QUICK = [500, 1000, 2000];
const fmt = (n: number) => n.toLocaleString("en-IN");

/** Tick the steps task once today's total reaches the goal. */
export function tickSteps(member: Member, today: string) {
  const st = getFamily();
  const task = dailyTasks(member, today).find((x) => x.id === "steps");
  if (!task || isDone(task, st.logs[today]?.[member.id]?.steps)) return;
  const d = daySteps(st.diary, today, member);
  if (d.total < d.goal) return;
  updateFamily((x) => ({ ...x, logs: { ...x.logs, [today]: { ...x.logs[today], [member.id]: { ...x.logs[today]?.[member.id], steps: 1 } } } }));
}

export default function StepsCard({ member, today }: { member: Member; today: string }) {
  const s = useFamily();
  const meId = useMe(s)?.id;
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<null | "total" | "km">(null);
  const [val, setVal] = useState("");
  const [commuteOpen, setCommuteOpen] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;

  const d = daySteps(s.diary, today, member);
  const pct = Math.min(1, d.total / d.goal);
  const mine = liveEntries(s.diary?.[today]?.[member.id]?.steps).filter((e) => e.src !== "phone");
  const last = mine.at(-1);
  const grown = targets(member, today).stage === "adult" || targets(member, today).stage === "senior";
  const c = commuteDay(member, today);

  const add = (n: number, src: "manual" | "commute" = "manual") => {
    if (!n) return;
    haptic([8, 20, 8]);
    updateFamily((st) => ({ ...st, diary: addSteps(st.diary, today, member.id, n, src) }));
    tickSteps(member, today);
  };
  const save = () => {
    const x = Number(val.replace(/,/g, ""));
    if (!Number.isFinite(x) || x <= 0) return;
    // A typed total sets what was counted by hand; the phone's own count stays as it is.
    if (mode === "total") add(Math.round(Math.min(100000, x)) - d.byHand);
    else add(kmToSteps(Math.min(80, x), member));
    setMode(null);
    setVal("");
  };
  const addCommute = () => {
    if (!c || !member.commute) return;
    haptic([8, 20, 8]);
    if (member.commute.mode === "cycle")
      updateFamily((st) => ({ ...st, diary: addSteps(addMove(st.diary, today, member.id, "cycling", c.minutes), today, member.id, 0, "commute") }));
    else add(c.steps, "commute");
  };

  return (
    <section className="card steps-card" id="steps" aria-labelledby="steps-title">
      <div className="meds-top">
        <h2 id="steps-title">👟 {tr("Steps today")}</h2>
        <span className="meds-count">{tr("Goal {n}", { n: fmt(d.goal) })}</span>
      </div>
      <div className="steps-big">
        <b aria-live="polite">{fmt(d.total)}</b>
        <span>
          {tr("{km} km", { km: d.km.toFixed(d.km < 10 ? 2 : 1) })} · {tr("{n} kcal", { n: d.kcal })}
        </span>
      </div>
      <PhoneRow phone={d.phone} mine={member.id === meId} />
      <p className="steps-scale">
        📏 {tr("1 km ≈ {n} steps for you (your step is about {cm} cm)", { n: fmt(kmToSteps(1, member)), cm: Math.round(strideM(member) * 100) })}
      </p>
      <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={d.goal} aria-valuenow={d.total} aria-label={tr("Steps today")}>
        <div style={{ width: `${pct * 100}%` }} className={pct < 0.35 ? "low" : pct < 0.75 ? "mid" : ""} />
      </div>
      <p className="small muted">
        {d.total >= d.goal
          ? tr("Step goal reached! 🎉")
          : tr("{n} steps to go, about {min} minutes of brisk walking", { n: fmt(d.goal - d.total), min: Math.ceil((d.goal - d.total) / 110) })}
        {d.fromMoves > 0 && ` · ${tr("{n} from walks and runs you logged", { n: fmt(d.fromMoves) })}`}
      </p>

      <div className="steps-quick">
        {QUICK.map((n) => (
          <button key={n} type="button" className="chip-btn step-chip" onClick={() => add(n)}>
            <b>+{fmt(n)}</b>
            <small>{tr("{km} km", { km: stepsToKm(n, member).toFixed(1) })}</small>
          </button>
        ))}
        <button type="button" className="chip-btn" aria-pressed={mode === "total"} onClick={() => setMode(mode === "total" ? null : "total")}>
          🔢 {tr("Set total")}
        </button>
        <button type="button" className="chip-btn" aria-pressed={mode === "km"} onClick={() => setMode(mode === "km" ? null : "km")}>
          📏 {tr("Add km")}
        </button>
      </div>
      {mode && (
        <form
          className="steps-form"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className="field">
            <span>{mode === "total" ? tr("Total steps on your phone or watch") : tr("Distance walked (km)")}</span>
            <input autoFocus inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} placeholder={mode === "total" ? "6500" : "1.5"} />
            {(() => {
              const x = Number(val.replace(/,/g, ""));
              if (!val || !Number.isFinite(x) || x <= 0) return <small className="muted">{mode === "total" ? tr("We work out the km for you") : tr("We work out the steps for you")}</small>;
              return (
                <small className="steps-convert">
                  = {mode === "total" ? tr("{km} km", { km: stepsToKm(Math.min(100000, x), member).toFixed(2) }) : tr("about {n} steps", { n: fmt(kmToSteps(Math.min(80, x), member)) })}
                </small>
              );
            })()}
          </label>
          <button type="submit" className="btn small-btn">
            {tr("Save")}
          </button>
        </form>
      )}
      {last && (
        <button
          type="button"
          className="link-button small"
          onClick={() => {
            haptic(6);
            updateFamily((st) => ({ ...st, diary: removeEntry(st.diary, today, member.id, last.id) }));
          }}
        >
          ↩️ {tr("Undo last ({n} steps)", { n: `${last.steps > 0 ? "+" : ""}${fmt(last.steps)}` })}
        </button>
      )}

      {grown && (
        <div className="commute-row">
          {!member.commute ? (
            <button type="button" className="chip-btn" onClick={() => setCommuteOpen(true)}>
              🧭 {tr("How do you get to work?")}
            </button>
          ) : member.commute.mode === "home" ? (
            <div className="commute-home">
              <span className="commute-sum">🏠 {tr("Work from home")}</span>
              <button type="button" className="link-button small" onClick={() => setCommuteOpen(true)}>
                {tr("Change")}
              </button>
            </div>
          ) : (
            <>
              <span className="commute-sum">
                {COMMUTE_MODES[member.commute.mode].emoji} {tr("{km} km a day to work and back", { km: c?.km ?? 0 })} · {tr("{n} km a week", { n: c?.weekKm ?? 0 })}
              </span>
              <div className="btn-row">
                {c?.workday && c.active && !d.commuted && (
                  <button type="button" className="btn small-btn" onClick={addCommute}>
                    ➕ {member.commute.mode === "walk" ? tr("Add today's commute ({n} steps)", { n: fmt(c.steps) }) : tr("Add today's ride ({min} min)", { min: c.minutes })}
                  </button>
                )}
                <button type="button" className="link-button small" onClick={() => setCommuteOpen(true)}>
                  {tr("Change")}
                </button>
              </div>
              {c?.workday && <p className="small muted">💡 {tr(c.tips[0])}</p>}
            </>
          )}
        </div>
      )}
      {commuteOpen && <CommuteSheet member={member} today={today} onClose={() => setCommuteOpen(false)} />}
    </section>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CommuteSheet({ member, today, onClose }: { member: Member; today: string; onClose: () => void }) {
  const [c, setC] = useState<Commute>(() => member.commute ?? { mode: "bus", km: 5, minutes: 30, days: [1, 2, 3, 4, 5] });
  const dlg = useDialog(onClose);
  const clean = cleanCommute(c);
  const preview = clean && clean.mode !== "home" ? commuteDay({ ...member, commute: clean }, today) : null;
  const save = () => {
    if (!clean) return;
    haptic(10);
    updateFamily((st) => ({ ...st, members: st.members.map((m) => (m.id === member.id ? { ...m, commute: clean } : m)) }));
    onClose();
  };
  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div ref={dlg} className="sheet commute-sheet" role="dialog" aria-modal="true" aria-labelledby="commute-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <h2 id="commute-title">🧭 {tr("Your daily commute")}</h2>
        <p className="small muted">{tr("How {name} gets to work, college or school. Walking and cycling count as exercise.", { name: member.name })}</p>
        <div className="sport-grid" role="radiogroup" aria-label={tr("How do you travel?")}>
          {(Object.keys(COMMUTE_MODES) as CommuteMode[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={c.mode === k} className="sport-opt" onClick={() => setC({ ...c, mode: k })}>
              <span aria-hidden>{COMMUTE_MODES[k].emoji}</span>
              <small>{tr(COMMUTE_MODES[k].label)}</small>
            </button>
          ))}
        </div>
        {c.mode !== "home" && (
          <>
            <div className="field-row">
              <label className="field">
                <span>{tr("Distance one way (km)")}</span>
                <input inputMode="decimal" value={String(c.km)} onChange={(e) => setC({ ...c, km: Number(e.target.value) || 0 })} />
              </label>
              <label className="field">
                <span>{tr("Time one way (minutes)")}</span>
                <input inputMode="numeric" value={String(c.minutes)} onChange={(e) => setC({ ...c, minutes: Number(e.target.value) || 0 })} />
              </label>
            </div>
            <div className="field">
              <span>{tr("Work days")}</span>
              <div className="chips">
                {DAYS.map((d, i) => (
                  <button key={d} type="button" aria-pressed={c.days.includes(i)} onClick={() => setC({ ...c, days: c.days.includes(i) ? c.days.filter((x) => x !== i) : [...c.days, i] })}>
                    {tr(d)}
                  </button>
                ))}
              </div>
            </div>
            {preview && (
              <ul className="commute-stats">
                <li>
                  <b>{preview.km} km</b>
                  <small>{tr("a day")}</small>
                </li>
                <li>
                  <b>{preview.weekKm} km</b>
                  <small>{tr("a week")}</small>
                </li>
                <li>
                  <b>{preview.minutes} min</b>
                  <small>{tr("on the road a day")}</small>
                </li>
                <li>
                  <b>{preview.active ? fmt(preview.steps || 0) || `${preview.kcal} kcal` : `${preview.kcal} kcal`}</b>
                  <small>{preview.active && preview.steps ? tr("steps a day") : tr("burned a day")}</small>
                </li>
              </ul>
            )}
            {preview?.tips.map((x) => (
              <p key={x} className="small">
                💡 {tr(x)}
              </p>
            ))}
          </>
        )}
        <div className="btn-row">
          <button type="button" className="btn" onClick={save}>
            {tr("Save")}
          </button>
          <button type="button" className="btn-ghost btn" onClick={onClose}>
            {tr("Cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
