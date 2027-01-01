"use client";
// "To log": sleep, lunch, dinner and steps still to fill in, for today and the last few days.
// Each row is answered in place (a time, bed and wake times, or a step total) or marked as
// skipped / not tracked, and stays until then. Today shows 3 days; the dashboard a week.
// The rules live in lib/pending.ts.
import { useEffect, useRef, useState } from "react";
import type { Member } from "@/lib/family";
import { localIso } from "@/lib/family";
import { addDays } from "@/lib/calculators";
import { liveEntries } from "@/lib/diary";
import { sleptHours } from "@/lib/habits";
import { recordMeal, suggestedTime, type ConfirmSlot } from "@/lib/mealCheck";
import { bedTime, pendingLogs, saveSleep, saveSteps, skipLog, usualMealTime, wakeTime, type PendingItem } from "@/lib/pending";
import { fx, haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";

const clock = (t: string) => new Date(`2000-01-01T${t}:00`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const SHOW = 3;

const LABEL: Record<PendingItem["kind"], { emoji: string; ask: string }> = {
  sleep: { emoji: "😴", ask: "Sleep: when did you go to bed and wake up?" },
  lunch: { emoji: "🍛", ask: "Did you have lunch?" },
  dinner: { emoji: "🍽️", ask: "Did you have dinner?" },
  steps: { emoji: "👣", ask: "How many steps?" },
};

function dayName(date: string, today: string) {
  if (date === today) return tr("Today");
  if (date === addDays(today, -1)) return tr("Yesterday");
  return new Date(`${date}T12:00:00`).toLocaleDateString([], { weekday: "long", day: "numeric", month: "short" });
}

export default function PendingLogs({ member, days, todaySleep = false, id = "to-log" }: { member: Member; days: number; todaySleep?: boolean; id?: string }) {
  const s = useFamily();
  const [now, setNow] = useState<Date | null>(null);
  const [all, setAll] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 60_000);
    // Warnings and notifications about these logs bring the list into view.
    const open = (e: Event) => {
      const want = (e as CustomEvent<string>).detail;
      if (!["lunch", "dinner", "steps", "pending", "sleep"].includes(want)) return;
      setNow(new Date());
      setAll(true);
      window.setTimeout(() => {
        const el = ref.current;
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        const row = el.querySelector<HTMLElement>(`[data-kind="${want}"]`) ?? el;
        row.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
      }, 60);
    };
    window.addEventListener("fitly:open-task", open);
    return () => {
      clearInterval(t);
      window.removeEventListener("fitly:open-task", open);
    };
  }, []);
  if (!now) return null;
  const today = localIso(now);
  const items = pendingLogs(s, member, now, days, todaySleep);
  if (!items.length) return null;
  const shown = all ? items : items.slice(0, SHOW);
  const dates = [...new Set(shown.map((x) => x.date))];
  return (
    <section ref={ref} id={id} className="card to-log" aria-labelledby={`${id}-title`}>
      <div className="to-log-head">
        <h2 id={`${id}-title`}>
          📝 {tr("To log")} <span className="to-log-count">{items.length}</span>
        </h2>
        <p className="muted small">{tr("Fill these in so {name}'s scores and trends stay right.", { name: member.name })}</p>
      </div>
      {dates.map((date) => (
        <div key={date} className="to-log-day">
          <h3>{dayName(date, today)}</h3>
          <ul>
            {shown.filter((x) => x.date === date).map((x) => (
              <li key={`${x.date}-${x.kind}`} data-kind={x.kind} className="to-log-row">
                <Row member={member} item={x} today={today} food={liveEntries(s.diary?.[x.date]?.[member.id]?.food).filter((e) => e.slot === x.kind).length} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      {items.length > shown.length && (
        <button type="button" className="link-button" onClick={() => setAll(true)}>
          {tr("Show all {n}", { n: items.length })}
        </button>
      )}
    </section>
  );
}

function Row({ member, item, today, food }: { member: Member; item: PendingItem; today: string; food: number }) {
  const meta = LABEL[item.kind];
  const base = `log-${item.date}-${item.kind}`;
  return (
    <>
      <p className="to-log-q">
        <span aria-hidden>{meta.emoji}</span> <b>{tr(meta.ask)}</b>
        {(item.kind === "lunch" || item.kind === "dinner") && (
          <small className="muted">
            {food > 0 ? tr("{n} items logged. When did you eat?", { n: food }) : tr("Usually at {time}", { time: clock(usualMealTime(member, item.kind)) })}
          </small>
        )}
      </p>
      {item.kind === "sleep" ? (
        <SleepForm member={member} date={item.date} base={base} />
      ) : item.kind === "steps" ? (
        <StepsForm member={member} date={item.date} base={base} />
      ) : (
        <MealForm member={member} date={item.date} slot={item.kind} today={today} base={base} />
      )}
    </>
  );
}

function MealForm({ member, date, slot, today, base }: { member: Member; date: string; slot: ConfirmSlot; today: string; base: string }) {
  const [time, setTime] = useState(() => (date === today ? suggestedTime(member, slot) : usualMealTime(member, slot)));
  const save = (value: string) => {
    haptic(8);
    updateFamily((st) => recordMeal(st, date, member.id, slot, value));
    const name = slot === "lunch" ? "Lunch" : "Dinner";
    fx({ kind: "toast", text: value === "skip" ? tr(`${name} marked as skipped`) : tr(`${name} recorded at {time} ✅`, { time: clock(value) }) });
  };
  return (
    <div className="to-log-actions">
      <label htmlFor={base} className="sr-only">
        {tr("Time you ate")}
      </label>
      <input id={base} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      <button type="button" className="btn small-btn" disabled={!/^\d{2}:\d{2}$/.test(time)} onClick={() => save(time)}>
        ✅ {tr("Had it")}
      </button>
      <button type="button" className="btn btn-ghost small-btn" onClick={() => save("skip")}>
        {tr("Skipped")}
      </button>
    </div>
  );
}

function SleepForm({ member, date, base }: { member: Member; date: string; base: string }) {
  const [bed, setBed] = useState(bedTime(member));
  const [wake, setWake] = useState(wakeTime(member));
  const hrs = sleptHours(bed, wake);
  const save = () => {
    haptic(8);
    updateFamily((st) => saveSleep(st, date, member.id, bed, wake));
    fx({ kind: "toast", text: tr("Sleep logged: {h} h ✅", { h: hrs ?? 0 }) });
  };
  return (
    <div className="to-log-actions">
      <label className="to-log-field">
        <span>🌙 {tr("Went to bed")}</span>
        <input id={`${base}-bed`} type="time" value={bed} onChange={(e) => e.target.value && setBed(e.target.value)} />
      </label>
      <label className="to-log-field">
        <span>⏰ {tr("Woke up")}</span>
        <input id={`${base}-wake`} type="time" value={wake} onChange={(e) => e.target.value && setWake(e.target.value)} />
      </label>
      <button type="button" className="btn small-btn" onClick={save}>
        ✅ {hrs !== null ? tr("Save {h} h", { h: hrs }) : tr("Save")}
      </button>
      <button type="button" className="btn btn-ghost small-btn" onClick={() => updateFamily((st) => skipLog(st, date, member.id, "sleep"))}>
        {tr("Don't remember")}
      </button>
    </div>
  );
}

function StepsForm({ member, date, base }: { member: Member; date: string; base: string }) {
  const [val, setVal] = useState("");
  const n = Number(val);
  const ok = Number.isFinite(n) && n > 0 && n <= 100000;
  const save = () => {
    if (!ok) return;
    haptic(8);
    updateFamily((st) => saveSteps(st, date, member, n));
    fx({ kind: "toast", text: tr("{n} steps logged ✅", { n: Math.round(n).toLocaleString() }) });
  };
  return (
    <form
      className="to-log-actions"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <label htmlFor={base} className="sr-only">
        {tr("Steps that day")}
      </label>
      <input id={base} type="number" inputMode="numeric" min={1} max={100000} step={1} placeholder={tr("e.g. 6000")} value={val} onChange={(e) => setVal(e.target.value)} />
      <button type="submit" className="btn small-btn" disabled={!ok}>
        ✅ {tr("Save")}
      </button>
      <button type="button" className="btn btn-ghost small-btn" onClick={() => updateFamily((st) => skipLog(st, date, member.id, "steps"))}>
        {tr("Didn't track")}
      </button>
    </form>
  );
}
