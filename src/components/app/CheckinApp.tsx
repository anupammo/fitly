"use client";
// Daily check-in: the questions the reminders ask (sleep, water, work, sport), and the tips they produce.
import { useEffect, useMemo, useState } from "react";
import { waterProgress } from "@/lib/water";
import Link from "next/link";
import { dailyTasks, isBaby, localIso, SPORTS, stageOf, ageOf, type Habit, type Member, type Sport } from "@/lib/family";
import { insights, sleptHours } from "@/lib/habits";
import { fx, haptic, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import Icon3D from "@/components/Icon3D";
import Avatar from "./Avatar";
import MealLog from "./MealLog";
import { mealDay, SLOTS, TIMED, type TimedSlot } from "@/lib/meals";
import { mealScore, mealWeek, plannedTime, rhythmTips, sleepScore, sleepWeek, type Score } from "@/lib/rhythm";
import { addDays } from "@/lib/calculators";
import { foodEmoji } from "@/data/emoji";
import { foodName } from "./TaskSheet";

type Q = "sleep" | "meals" | "water" | "work" | "move";
const ORDER: Q[] = ["sleep", "meals", "water", "work", "move"];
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
  // Babies under 2: only the sleep card. Meal times, water and activity questions do not apply.
  const baby = isBaby(m, today);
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
    sleep: <SleepCard key={`sleep-${m.id}`} m={m} h={h} today={today} onSave={save} />,
    meals: baby ? null : <MealsCard key={`meals-${m.id}`} m={m} h={h} today={today} onSave={save} />,
    water: baby ? null : <WaterCard key="water" m={m} today={today} />,
    work: kid ? null : <WorkCard key="work" m={m} h={h} onSave={save} />,
    move: baby ? null : <MoveCard key="move" m={m} h={h} today={today} onSave={save} />,
  };
  const order = focus ? [focus, ...ORDER.filter((q) => q !== focus)] : ORDER;
  const tips = [...rhythmTips(s, m, today), ...insights(s, m, today)];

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
        <div className="chips who" role="group" aria-label={tr("Family members")}>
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

const FEEL: [number, string, string][] = [
  [1, "😫", "Exhausted"],
  [2, "😕", "Tired"],
  [3, "😐", "Okay"],
  [4, "🙂", "Rested"],
  [5, "😄", "Fresh"],
];

function before(s: ReturnType<typeof useFamily>, m: Member, today: string): Habit[] {
  const out: Habit[] = [];
  for (let i = 1; i <= 7; i++) {
    const h = s.habits?.[addDays(today, -i)]?.[m.id];
    if (h) out.push(h);
  }
  return out;
}

/** A score out of 100 with its parts. */
export function ScoreView({ title, sc }: { title: string; sc: Score }) {
  return (
    <div className={`score-view grade-${sc.grade}`}>
      <div className="score-ring" style={{ ["--p" as string]: `${sc.score}` }} role="img" aria-label={tr("{title}: {n} out of 100", { title, n: sc.score })}>
        <b>{sc.score}</b>
        <small>{tr(sc.label)}</small>
      </div>
      <ul className="score-parts">
        {sc.parts.map((p) => (
          <li key={p.key}>
            <span>
              <b>{tr(p.label)}</b> <small className="muted">{tr(p.note, p.vars)}</small>
            </span>
            <div className="bar" aria-hidden>
              <div style={{ width: `${(p.got / p.max) * 100}%` }} />
            </div>
            <small>
              {p.got}/{p.max}
            </small>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SleepCard({ m, h, today, onSave }: { m: Member; h: Habit; today: string; onSave: (p: Partial<Habit>) => void }) {
  const s = useFamily();
  const [bed, setBed] = useState(h.bed ?? m.routine?.bed ?? "23:00");
  const [wake, setWake] = useState(h.wake ?? m.routine?.wake ?? "06:30");
  const [quality, setQuality] = useState<number | undefined>(h.quality);
  const [wakes, setWakes] = useState<number>(h.wakes ?? 0);
  const hrs = sleptHours(bed, wake);
  const sc = h.bed ? sleepScore(h, m, today, before(s, m, today)) : null;
  const week = sleepWeek(s, m, today);
  const maxH = Math.max(10, ...week.nights.map((n) => n.hours ?? 0));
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
      <div className="field">
        <span className="label">{tr("How rested do you feel?")}</span>
        <div className="chips feel" role="radiogroup" aria-label={tr("How rested do you feel?")}>
          {FEEL.map(([v, e, label]) => (
            <button key={v} type="button" role="radio" aria-checked={quality === v} onClick={() => setQuality(v)}>
              <span aria-hidden>{e}</span> {tr(label)}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">{tr("Woke up in the night")}</span>
        <div className="segmented">
          {[0, 1, 2, 3].map((x) => (
            <button key={x} type="button" aria-pressed={wakes === x} onClick={() => setWakes(x)}>
              {x === 0 ? tr("Not at all") : x === 3 ? "3+" : x}
            </button>
          ))}
        </div>
      </div>
      <button className="btn" onClick={() => onSave({ bed, wake, quality, wakes })}>
        {tr("Save")}
      </button>
      {sc && <ScoreView title={tr("Sleep score")} sc={sc} />}
      {week.logged > 0 && (
        <div className="sleep-week">
          <h3 className="ts-h">{tr("Sleep this week")}</h3>
          <div className="sleep-bars" role="img" aria-label={tr("Average {h} hours, score {n}", { h: week.avgHours ?? 0, n: week.avgScore ?? 0 })}>
            {week.nights.map((n) => (
              <div key={n.date} className={`sleep-bar${n.score === null ? " empty" : n.score >= 70 ? " ok" : n.score >= 50 ? " mid" : " low"}`}>
                <small>{n.hours ?? "–"}</small>
                <span style={{ height: `${((n.hours ?? 0) / maxH) * 100}%` }} />
                <small className="muted">{tr(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(`${n.date}T12:00:00`).getDay()])}</small>
              </div>
            ))}
          </div>
          <p className="small">
            {tr("Average {h} h a night, score {n}. Usually in bed at {bed}, up at {wake}.", { h: week.avgHours ?? 0, n: week.avgScore ?? 0, bed: week.avgBed ?? "–", wake: week.avgWake ?? "–" })}
          </p>
          {week.patterns.length > 0 && (
            <p className="pattern-tags">
              {week.patterns.map((p) => (
                <span key={p} className="tag">
                  {tr(p)}
                </span>
              ))}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function MealsCard({ m, h, today, onSave }: { m: Member; h: Habit; today: string; onSave: (p: Partial<Habit>) => void }) {
  const s = useFamily();
  const [times, setTimes] = useState<Partial<Record<TimedSlot, string>>>(() => Object.fromEntries(TIMED.map((x) => [x, h.meals?.[x] ?? plannedTime(m, x)])));
  const [had, setHad] = useState<Partial<Record<TimedSlot, boolean>>>(() =>
    Object.fromEntries(TIMED.map((x) => [x, h.meals ? !!h.meals[x] && h.meals[x] !== "skip" : x !== "tiffin" && x !== "snacks"])),
  );
  const day = useMemo(() => mealDay(s.diary?.[today]?.[m.id]?.food, m), [s.diary, today, m]);
  const sc = h.meals ? mealScore(h, m, today, before(s, m, today)) : null;
  const week = mealWeek(s, m, today);
  const onTask = (id: string, delta: number) =>
    updateFamily((st) => {
      const v = st.logs[today]?.[m.id]?.[id] ?? 0;
      return { ...st, logs: { ...st.logs, [today]: { ...st.logs[today], [m.id]: { ...st.logs[today]?.[m.id], [id]: Math.max(0, v + delta) } } } };
    });
  const submit = () => {
    const meals: NonNullable<Habit["meals"]> = {};
    for (const x of TIMED) meals[x] = had[x] ? times[x] : x === "breakfast" || x === "lunch" || x === "dinner" ? "skip" : undefined;
    for (const x of TIMED) if (meals[x] === undefined) delete meals[x];
    onSave({ meals });
  };
  return (
    <section className="card q-card">
      <div className="q-head">
        <Icon3D name="bowl" size={36} />
        <h2>{tr("Meals today")}</h2>
        <Done on={!!h.meals} />
      </div>
      <p className="muted small">{tr("When did you eat? Untick a meal you skipped.")}</p>
      <ul className="meal-times">
        {TIMED.map((x) => {
          const meta = SLOTS.find((z) => z.id === x)!;
          const items = day.slots.find((z) => z.slot === x)!;
          return (
            <li key={x}>
              <label className="check-row">
                <input type="checkbox" checked={!!had[x]} onChange={(e) => setHad({ ...had, [x]: e.target.checked })} />
                <span aria-hidden>{meta.emoji}</span> <b>{tr(meta.label)}</b>
              </label>
              <input type="time" aria-label={tr("{meal} time", { meal: tr(meta.label) })} value={times[x] ?? ""} disabled={!had[x]} onChange={(e) => e.target.value && setTimes({ ...times, [x]: e.target.value })} />
              {items.entries.length > 0 && (
                <small className="muted meal-had">
                  {items.entries.map(({ f }) => `${foodEmoji(f)} ${foodName(f)}`).join(", ")} · {Math.round(items.totals.kcal)} kcal
                </small>
              )}
            </li>
          );
        })}
      </ul>
      <button className="btn" onClick={submit}>
        {tr("Save meal times")}
      </button>
      {sc && <ScoreView title={tr("Meal timing score")} sc={sc} />}
      {week.days >= 2 && (
        <div className="sleep-week">
          <h3 className="ts-h">{tr("Your usual meal times this week")}</h3>
          <ul className="usual-times">
            {week.slots
              .filter((x) => x.eaten || x.skipped)
              .map((x) => {
                const meta = SLOTS.find((z) => z.id === x.slot)!;
                return (
                  <li key={x.slot}>
                    <span aria-hidden>{meta.emoji}</span> {tr(meta.label)} <b>{x.avg ?? "–"}</b>
                    {x.skipped > 0 && <small className="muted"> · {tr("skipped {n}×", { n: x.skipped })}</small>}
                  </li>
                );
              })}
          </ul>
          {week.patterns.length > 0 && (
            <p className="pattern-tags">
              {week.patterns.map((p) => (
                <span key={p} className="tag">
                  {tr(p)}
                </span>
              ))}
            </p>
          )}
        </div>
      )}
      <details className="intake">
        <summary>
          <b>{tr("What did you eat and drink?")}</b> <small className="muted">· {Math.round(day.total.kcal)} kcal · {tr("calories, protein, vitamins and minerals")}</small>
        </summary>
        <MealLog member={m} date={today} onTask={onTask} />
      </details>
    </section>
  );
}

function WaterCard({ m, today }: { m: Member; today: string }) {
  const s = useFamily();
  const task = dailyTasks(m, today).find((x) => x.id === "water");
  const v = s.logs[today]?.[m.id]?.water ?? 0;
  const set = (n: number) => {
    haptic(8);
    updateFamily((st) => ({ ...st, logs: { ...st.logs, [today]: { ...st.logs[today], [m.id]: { ...st.logs[today]?.[m.id], water: Math.max(0, n) } } } }));
  };
  // Babies have no water target.
  if (!task) return null;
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
