"use client";
// Daily check-in: the questions the reminders ask (sleep, water, work, sport), and the tips they produce.
import { useEffect, useMemo, useState } from "react";
import { waterProgress } from "@/lib/water";
import Link from "next/link";
import { dailyTasks, localIso, SPORTS, stageOf, ageOf, type Habit, type Member, type Sport } from "@/lib/family";
import { insights, sleptHours } from "@/lib/habits";
import { fx, haptic, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import Icon3D from "@/components/Icon3D";
import Avatar from "./Avatar";

type Q = "sleep" | "water" | "work" | "move";
const ORDER: Q[] = ["sleep", "water", "work", "move"];
const MINUTES = [15, 30, 45, 60, 90];

export default function CheckinApp() {
  useLang();
  const hydrated = useHydrated();
  const s = useFamily();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const [focus, setFocus] = useState<Q | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q") as Q | null;
    if (q && ORDER.includes(q)) {
      setFocus(q);
      window.setTimeout(() => document.getElementById(`q-${q}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
    }
  }, []);

  if (!hydrated) return <div className="skeleton" aria-busy="true" />;
  if (!s.members.length)
    return (
      <p className="notice">
        {tr("Create a profile on the Today screen first. Your weekly report appears here.")} <Link href="/today">{tr("Open Today")}</Link>
      </p>
    );

  const m: Member = s.members.find((x) => x.id === s.activeId) ?? s.members[0];
  const h: Habit = s.habits?.[today]?.[m.id] ?? {};
  const year = Number(today.slice(0, 4));
  const kid = stageOf(ageOf(m, today)) === "child";
  const save = (patch: Partial<Habit>, ticks: Record<string, number> = {}) => {
    haptic(8);
    updateFamily((st) => ({
      ...st,
      habits: { ...st.habits, [today]: { ...st.habits?.[today], [m.id]: { ...st.habits?.[today]?.[m.id], ...patch, at: new Date().toISOString() } } },
      logs: Object.keys(ticks).length ? { ...st.logs, [today]: { ...st.logs[today], [m.id]: { ...st.logs[today]?.[m.id], ...ticks } } } : st.logs,
    }));
    fx({ kind: "toast", text: tr("Saved. Your tips are updated below.") });
  };

  const cards: Record<Q, React.ReactNode> = {
    sleep: <SleepCard key="sleep" m={m} h={h} onSave={save} />,
    water: <WaterCard key="water" m={m} today={today} />,
    work: kid ? null : <WorkCard key="work" m={m} h={h} onSave={save} />,
    move: <MoveCard key="move" m={m} h={h} today={today} onSave={save} />,
  };
  const order = focus ? [focus, ...ORDER.filter((q) => q !== focus)] : ORDER;
  const tips = insights(s, m, today);

  return (
    <div className="checkin">
      <header className="page-head">
        <div>
          <p className="eyebrow">{tr("Daily check-in")}</p>
          <h1>{tr("How's your day, {name}?", { name: m.name })}</h1>
          <p className="lead">{tr("Answer what you can. Each answer makes your tips more personal.")}</p>
        </div>
        <Icon3D name="calendar" size={72} />
      </header>
      {s.members.length > 1 && (
        <div className="chips who" role="tablist" aria-label={tr("Family members")}>
          {s.members.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === m.id} onClick={() => updateFamily((st) => ({ ...st, activeId: x.id }))}>
              <Avatar member={x} year={year} size={22} /> {x.name}
            </button>
          ))}
        </div>
      )}
      <div className="checkin-cards">{order.map((q) => cards[q] && <div key={q} id={`q-${q}`} className={focus === q ? "is-focus" : undefined}>{cards[q]}</div>)}</div>

      <section className="section-tight">
        <h2>{tr("Tips for {name}", { name: m.name })}</h2>
        <ul className="tips">
          {tips.map((x) => (
            <li key={x.key} className="card">
              <Icon3D name={x.icon} size={40} />
              <div>
                <b>{tr(x.title, x.vars)}</b>
                <p>{tr(x.text, x.vars)}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="muted small">
          {tr("Fitly asks these questions as notifications during the day. Change the times on the Reminders screen.")} <Link href="/reminders">{tr("Reminders")}</Link>
        </p>
      </section>
    </div>
  );
}

function Done({ on }: { on: boolean }) {
  return on ? <span className="answered">✓ {tr("Answered")}</span> : null;
}

function SleepCard({ m, h, onSave }: { m: Member; h: Habit; onSave: (p: Partial<Habit>) => void }) {
  const [bed, setBed] = useState(h.bed ?? m.routine?.bed ?? "23:00");
  const [wake, setWake] = useState(h.wake ?? m.routine?.wake ?? "06:30");
  const hrs = sleptHours(bed, wake);
  return (
    <section className="card q-card">
      <div className="q-head">
        <Icon3D name="moon" size={36} />
        <h2>{tr("Sleep last night")}</h2>
        <Done on={!!h.bed} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="q-bed">{tr("Went to bed")}</label>
          <input id="q-bed" type="time" value={bed} onChange={(e) => e.target.value && setBed(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="q-wake">{tr("Woke up")}</label>
          <input id="q-wake" type="time" value={wake} onChange={(e) => e.target.value && setWake(e.target.value)} />
        </div>
      </div>
      {hrs !== null && <p className="muted small">{tr("{n} hours of sleep", { n: hrs })}</p>}
      <button className="btn" onClick={() => onSave({ bed, wake })}>
        {tr("Save")}
      </button>
    </section>
  );
}

function WaterCard({ m, today }: { m: Member; today: string }) {
  const s = useFamily();
  const task = dailyTasks(m, today).find((x) => x.id === "water")!;
  const v = s.logs[today]?.[m.id]?.water ?? 0;
  const set = (n: number) => {
    haptic(8);
    updateFamily((st) => ({ ...st, logs: { ...st.logs, [today]: { ...st.logs[today], [m.id]: { ...st.logs[today]?.[m.id], water: Math.max(0, n) } } } }));
  };
  return (
    <section className="card q-card">
      <div className="q-head">
        <Icon3D name="water" size={36} />
        <h2>{tr("Water today")}</h2>
        <Done on={v > 0} />
      </div>
      <div className="q-stepper">
        <button type="button" aria-label={tr("Remove one from {task}", { task: task.title })} onClick={() => set(v - 1)} disabled={v === 0}>
          −
        </button>
        <b>
          {tr("{a} of {b} glasses", { a: v, b: task.target })}
          <small className="water-vol">{waterProgress(v, task.target)}</small>
        </b>
        <button type="button" className="plus" aria-label={tr("Add one to {task}", { task: task.title })} onClick={() => set(v + 1)}>
          +
        </button>
      </div>
      <p className="muted small">{tr("This is the same count as the water task on your checklist.")}</p>
    </section>
  );
}

function Hours({ label, value, onChange, max }: { label: string; value: number; onChange: (n: number) => void; max: number }) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="q-stepper small">
        <button type="button" aria-label="−" onClick={() => onChange(Math.max(0, value - 1))} disabled={value === 0}>
          −
        </button>
        <b>{tr("{n} h", { n: value })}</b>
        <button type="button" aria-label="+" className="plus" onClick={() => onChange(Math.min(max, value + 1))}>
          +
        </button>
      </div>
    </div>
  );
}

function WorkCard({ m, h, onSave }: { m: Member; h: Habit; onSave: (p: Partial<Habit>) => void }) {
  const r = m.routine;
  const usual = r ? Math.max(0, Math.round(((Number(r.workEnd.slice(0, 2)) * 60 + Number(r.workEnd.slice(3))) - (Number(r.workStart.slice(0, 2)) * 60 + Number(r.workStart.slice(3)))) / 60)) : 8;
  const [work, setWork] = useState(h.work ?? (r && (r.work === "retired" || r.work === "home") ? 0 : usual));
  const [sit, setSit] = useState(h.sit ?? (r?.work === "desk" || r?.work === "student" ? Math.min(usual + 2, 12) : 5));
  return (
    <section className="card q-card">
      <div className="q-head">
        <Icon3D name="gauge" size={36} />
        <h2>{tr("Work and sitting today")}</h2>
        <Done on={h.work !== undefined} />
      </div>
      <div className="field-row">
        <Hours label={tr("Hours of work or study")} value={work} onChange={setWork} max={18} />
        <Hours label={tr("Hours spent sitting")} value={sit} onChange={setSit} max={18} />
      </div>
      <p className="muted small">{tr("Count travel, TV and phone time as sitting too.")}</p>
      <button className="btn" onClick={() => onSave({ work, sit })}>
        {tr("Save")}
      </button>
    </section>
  );
}

function MoveCard({ m, h, today, onSave }: { m: Member; h: Habit; today: string; onSave: (p: Partial<Habit>, ticks?: Record<string, number>) => void }) {
  const mine = m.routine?.sports ?? [];
  const all = [...mine, ...(Object.keys(SPORTS) as Sport[]).filter((x) => !mine.includes(x))];
  const [picked, setPicked] = useState<Sport[]>(h.sports ?? []);
  const [mins, setMins] = useState(h.minutes ?? 30);
  const ids = new Set(dailyTasks(m, today).map((x) => x.id));
  const submit = (none = false) => {
    const minutes = none ? 0 : mins;
    const ticks: Record<string, number> = {};
    if (!none && picked.length) {
      if (ids.has("workout") && minutes >= 30) ticks.workout = 1;
      if (ids.has("play") && minutes >= 60) ticks.play = 1;
      if (ids.has("stretch") && picked.includes("yoga") && minutes >= 10) ticks.stretch = 1;
    }
    onSave({ sports: none ? [] : picked, minutes }, ticks);
  };
  return (
    <section className="card q-card">
      <div className="q-head">
        <Icon3D name="dumbbell" size={36} />
        <h2>{tr("Sport or workout today")}</h2>
        <Done on={h.minutes !== undefined} />
      </div>
      <div className="chips">
        {all.map((x) => (
          <button key={x} type="button" aria-pressed={picked.includes(x)} onClick={() => setPicked((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]))}>
            {tr(SPORTS[x])}
          </button>
        ))}
      </div>
      <div className="field">
        <span className="label">{tr("For how long?")}</span>
        <div className="segmented">
          {MINUTES.map((x) => (
            <button key={x} type="button" aria-pressed={mins === x} onClick={() => setMins(x)}>
              {tr("{n} min", { n: x })}
            </button>
          ))}
        </div>
      </div>
      <div className="btn-row">
        <button className="btn" disabled={!picked.length} onClick={() => submit()}>
          {tr("Save")}
        </button>
        <button className="btn ghost" onClick={() => submit(true)}>
          {tr("Rest day")}
        </button>
      </div>
    </section>
  );
}
