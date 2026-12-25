"use client";
// Morning question on Today: when did you go to bed and wake up? Logs last night's sleep in one tap.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Habit, Member } from "@/lib/family";
import { sleptHours } from "@/lib/habits";
import { sleepScore } from "@/lib/rhythm";
import { addDays } from "@/lib/calculators";
import { fx, haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";

const pad = (n: number) => String(n).padStart(2, "0");
const nowHHMM = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const LATER = "fitly:sleepask:later";

export default function MorningSleep({ member, today }: { member: Member; today: string }) {
  const s = useFamily();
  const h = s.habits?.[today]?.[member.id];
  const [bed, setBed] = useState(member.routine?.bed ?? "23:00");
  const [wake, setWake] = useState(member.routine?.wake ?? "06:30");
  const [hour, setHour] = useState<number | null>(null);
  const [later, setLater] = useState(false);
  const laterKey = `${today}:${member.id}`;

  useEffect(() => {
    setHour(new Date().getHours());
    try {
      setLater(sessionStorage.getItem(LATER) === laterKey);
    } catch {}
  }, [laterKey]);

  const history = useMemo(() => {
    const out: Habit[] = [];
    for (let i = 1; i <= 7; i++) {
      const x = s.habits?.[addDays(today, -i)]?.[member.id];
      if (x) out.push(x);
    }
    return out;
  }, [s.habits, today, member.id]);

  // Ask from 4 am until it's answered; "Later" hides it for this visit only.
  if (hour === null || hour < 4 || h?.bed || later) return null;
  const hrs = sleptHours(bed, wake);

  const save = () => {
    haptic(10);
    const at = new Date().toISOString();
    updateFamily((st) => ({
      ...st,
      habits: { ...st.habits, [today]: { ...st.habits?.[today], [member.id]: { ...st.habits?.[today]?.[member.id], bed, wake, at } } },
    }));
    const sc = sleepScore({ bed, wake }, member, today, history);
    fx({ kind: "toast", text: sc ? tr("Sleep logged: {h} h, score {n} ({label})", { h: hrs ?? 0, n: sc.score, label: tr(sc.label) }) : tr("Sleep logged.") });
  };

  return (
    <section className="card morning-sleep" aria-labelledby="ms-title">
      <div className="ms-head">
        <span className="ms-sun" aria-hidden>
          ☀️
        </span>
        <div>
          <h2 id="ms-title">{hour < 12 ? tr("Good morning, {name}!", { name: member.name }) : tr("How did you sleep, {name}?", { name: member.name })}</h2>
          <p className="muted small">{tr("When did you wake up? Log last night's sleep.")}</p>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="ms-bed">🌙 {tr("Went to bed")}</label>
          <input id="ms-bed" type="time" value={bed} onChange={(e) => e.target.value && setBed(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ms-wake">⏰ {tr("Woke up")}</label>
          <input id="ms-wake" type="time" value={wake} onChange={(e) => e.target.value && setWake(e.target.value)} />
        </div>
      </div>
      <div className="ms-row">
        {hour < 12 && (
          <button type="button" className="chip-btn" onClick={() => setWake(nowHHMM())}>
            ⏱️ {tr("I just woke up")}
          </button>
        )}
        {hrs !== null && <b className="ms-hours">{tr("{n} hours of sleep", { n: hrs })}</b>}
      </div>
      <div className="btn-row">
        <button type="button" className="btn" onClick={save}>
          {tr("Save sleep")}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setLater(true);
            try {
              sessionStorage.setItem(LATER, laterKey);
            } catch {}
          }}
        >
          {tr("Later")}
        </button>
      </div>
      <p className="muted tiny">
        {tr("Fitly scores your sleep and finds your pattern.")} <Link href="/checkin?q=sleep">{tr("More sleep questions →")}</Link>
      </p>
    </section>
  );
}
