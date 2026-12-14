"use client";
// "What's your activity today?" on Today: pick the activity and its start and end time.
// Before the session it shows a warm-up; when it's over, cool-down, rest and habits, and
// "Done" logs it as a workout (so it counts on the checklist).
import { useEffect, useMemo, useState } from "react";
import type { Member } from "@/lib/family";
import { addMove, moveKcal } from "@/lib/diary";
import { addPlan, afterSession, planMinutes, planName, planPhase, plansFor, PLAN_SPORTS, setPlan, SPORT_EMOJI, suggestStart, suggestEnd, warmUp, type PlanEntry, type PlanSport } from "@/lib/dayplan";
import { fx, haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";

const LATER = "fitly:planask:later";
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const clock = (t: string) => new Date(`2000-01-01T${t}:00`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function DayPlan({ member, today }: { member: Member; today: string }) {
  const s = useFamily();
  const plans = plansFor(s.diary, today, member.id);
  const [now, setNow] = useState<Date | null>(null);
  const [adding, setAdding] = useState(false);
  const [later, setLater] = useState(false);
  const laterKey = `${today}:${member.id}`;

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    try {
      setLater(sessionStorage.getItem(LATER) === laterKey);
    } catch {}
    return () => clearInterval(id);
  }, [laterKey]);

  if (!now) return null;
  const hour = now.getHours();
  const asking = !plans.length && !later && hour >= 4 && hour < 21;
  if (!plans.length && !adding && !asking) return null;

  return (
    <section className="card day-plan" id="plan" aria-labelledby="plan-title">
      <div className="ms-head">
        <span className="ms-sun" aria-hidden>
          🏅
        </span>
        <div>
          <h2 id="plan-title">{plans.length ? tr("Today's activity") : tr("What's your activity today?")}</h2>
          <p className="muted small">
            {plans.length ? tr("Warm up before, cool down after. Fitly reminds you at both.") : tr("Plan your workout or game with start and end time. Fitly reminds you to warm up and cool down.")}
          </p>
        </div>
      </div>

      {plans.map((p) => (
        <Session key={p.id} p={p} member={member} today={today} now={now} />
      ))}

      {adding || !plans.length ? (
        <Planner
          member={member}
          today={today}
          taken={plans}
          onDone={() => setAdding(false)}
          onLater={
            plans.length
              ? () => setAdding(false)
              : () => {
                  setLater(true);
                  try {
                    sessionStorage.setItem(LATER, laterKey);
                  } catch {}
                }
          }
        />
      ) : (
        plans[0]?.sport !== "rest" && (
          <button type="button" className="chip-btn" onClick={() => setAdding(true)}>
            + {tr("Add another session")}
          </button>
        )
      )}
    </section>
  );
}

function Planner({ member, today, taken, onDone, onLater }: { member: Member; today: string; taken: PlanEntry[]; onDone: () => void; onLater: () => void }) {
  const own = member.routine?.sports ?? [];
  const list = useMemo(() => [...new Set([...own.filter((x) => (PLAN_SPORTS as string[]).includes(x)), ...PLAN_SPORTS])], [own]);
  const [sport, setSport] = useState<PlanSport | null>(null);
  const lastEnd = taken.filter((p) => p.sport !== "rest").at(-1)?.end;
  const [start, setStart] = useState(lastEnd ? hhmm(toMin(lastEnd) + 60) : suggestStart(member));
  const [end, setEnd] = useState(lastEnd ? hhmm(toMin(lastEnd) + 120) : suggestEnd(member, suggestStart(member)));
  const mins = planMinutes({ start, end });

  const changeStart = (v: string) => {
    if (!v) return;
    const len = planMinutes({ start, end });
    setStart(v);
    setEnd(hhmm(toMin(v) + len));
  };

  const save = (sp: PlanSport) => {
    haptic([10, 30, 10]);
    updateFamily((st) => ({ ...st, diary: addPlan(st.diary, today, member.id, sp, sp === "rest" ? "00:00" : start, sp === "rest" ? "00:00" : end) }));
    fx({
      kind: "toast",
      text: sp === "rest" ? tr("Rest day noted. Enjoy it 🛌") : tr("{sport} planned, {a} to {b}. We'll remind you to warm up 🔥", { sport: tr(planName(sp)), a: clock(start), b: clock(end) }),
    });
    onDone();
  };

  return (
    <div className="planner">
      <div className="sport-grid" role="radiogroup" aria-label={tr("Activity")}>
        {list.map((x) => (
          <button key={x} type="button" role="radio" aria-checked={sport === x} className="sport-opt" onClick={() => (haptic(6), setSport(x))}>
            <span aria-hidden>{SPORT_EMOJI[x]}</span>
            <small>{tr(planName(x))}</small>
          </button>
        ))}
      </div>
      {sport && (
        <>
          <div className="field-row">
            <div className="field">
              <label htmlFor="pl-start">▶️ {tr("Starts")}</label>
              <input id="pl-start" type="time" value={start} onChange={(e) => changeStart(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pl-end">⏹️ {tr("Ends")}</label>
              <input id="pl-end" type="time" value={end} onChange={(e) => e.target.value && setEnd(e.target.value)} />
            </div>
          </div>
          <p className="ms-hours">
            {tr("{n} minutes", { n: mins })} · {tr("about {n} kcal", { n: moveKcal(sport === "rest" ? "other" : sport, mins, member.weightKg) })}
          </p>
          <Tips title={`🔥 ${tr("Warm up before you start")}`} items={warmUp(sport).map((x) => tr(x))} open />
        </>
      )}
      <div className="btn-row">
        <button type="button" className="btn" disabled={!sport || mins < 5 || mins > 360} onClick={() => sport && save(sport)}>
          {tr("Add to my day")}
        </button>
        {!taken.length && (
          <button type="button" className="btn btn-ghost" onClick={() => save("rest")}>
            🛌 {tr("Rest day")}
          </button>
        )}
        <button type="button" className="link-button" onClick={onLater}>
          {taken.length ? tr("Cancel") : tr("Later")}
        </button>
      </div>
    </div>
  );
}

function Session({ p, member, today, now }: { p: PlanEntry; member: Member; today: string; now: Date }) {
  const mins = planMinutes(p);
  if (p.sport === "rest") {
    const a = afterSession("rest", 0);
    return (
      <div className="session is-rest">
        <div className="session-head">
          <span className="session-emoji" aria-hidden>
            🛌
          </span>
          <b>{tr("Rest day")}</b>
          <button type="button" className="link-button" onClick={() => updateFamily((st) => ({ ...st, diary: setPlan(st.diary, today, member.id, p.id, { gone: true }) }))}>
            {tr("Change")}
          </button>
        </div>
        <Tips title={`💤 ${tr("Rest and habits")}`} items={[...a.rest, ...a.habits.map((h) => h.text)].map((x) => tr(x))} open />
      </div>
    );
  }
  const phase = planPhase(p, now);
  const left = toMin(p.start) - (now.getHours() * 60 + now.getMinutes());
  const after = afterSession(p.sport, mins);
  const finish = (status: "done" | "skipped") => {
    haptic(status === "done" ? [15, 30, 15] : 8);
    updateFamily((st) => {
      let diary = setPlan(st.diary, today, member.id, p.id, { status });
      if (status === "done") diary = addMove(diary, today, member.id, p.sport as Exclude<PlanSport, "rest">, mins);
      return { ...st, diary };
    });
    if (status === "done") fx({ kind: "toast", text: tr("Well done! {sport} for {n} minutes is logged 💪", { sport: tr(planName(p.sport)), n: mins }) });
  };

  const badge =
    p.status === "done" ? `✅ ${tr("Done")}` : p.status === "skipped" ? tr("Skipped") : phase === "now" ? `💪 ${tr("On now")}` : phase === "over" ? tr("How did it go?") : phase === "soon" ? `⏰ ${tr("In {n} min", { n: left })}` : tr("Later today");

  return (
    <div className={`session is-${p.status ?? phase}`}>
      <div className="session-head">
        <span className="session-emoji" aria-hidden>
          {SPORT_EMOJI[p.sport]}
        </span>
        <div>
          <b>{tr(planName(p.sport))}</b>
          <small className="muted">
            {clock(p.start)} – {clock(p.end)} · {tr("{n} minutes", { n: mins })}
          </small>
        </div>
        <span className="session-badge">{badge}</span>
      </div>

      {!p.status && (phase === "later" || phase === "soon") && <Tips title={`🔥 ${tr("Warm up before you start")}`} items={warmUp(p.sport).map((x) => tr(x))} open={phase === "soon"} />}
      {!p.status && phase === "now" && <p className="small">{tr("Sip water every 15 to 20 minutes, and slow down if you feel dizzy or breathless.")}</p>}

      {(p.status === "done" || (!p.status && phase === "over")) && (
        <>
          <Tips title={`🧊 ${tr("Cool down")}`} items={after.cool.map((x) => tr(x))} open />
          <Tips title={`💤 ${tr("Rest and recovery")}`} items={after.rest.map((x) => tr(x))} open={p.status === "done"} />
          <Tips title={`🥗 ${tr("Good habits after your session")}`} items={after.habits.map((h) => tr(h.text, h.vars))} open={p.status === "done"} />
        </>
      )}

      {!p.status && (
        <div className="btn-row">
          {phase !== "later" && (
            <button type="button" className="btn" onClick={() => finish("done")}>
              ✅ {tr("I did it")}
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={() => finish("skipped")}>
            {tr("Skip today")}
          </button>
          {phase === "later" && (
            <button type="button" className="link-button" onClick={() => updateFamily((st) => ({ ...st, diary: setPlan(st.diary, today, member.id, p.id, { gone: true }) }))}>
              {tr("Remove")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Tips({ title, items, open }: { title: string; items: string[]; open?: boolean }) {
  if (!items.length) return null;
  return (
    <details className="plan-tips" open={open}>
      <summary>{title}</summary>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </details>
  );
}
