"use client";
// "How was today?": mood, stress, leisure screen time, time outdoors, period days, and tobacco or
// drinks for those who use them. A few taps; the answers feed the lifestyle risks and period dates.
import { useEffect, useState } from "react";
import { ageOf, isPregnant, type Habit, type Member } from "@/lib/family";
import { fx, haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";

const MOODS = ["😞", "😕", "😐", "🙂", "😄"];
const STRESS = [
  [1, "Low"],
  [2, "Some"],
  [3, "High"],
] as const;
const SCREEN = [
  [0.5, "Under 1 h"],
  [1.5, "1–2 h"],
  [3, "2–4 h"],
  [5, "4 h +"],
] as const;
const OUTDOOR = [
  [0, "None"],
  [15, "15 min"],
  [30, "30 min +"],
] as const;

/** Asked from 4 pm, or any time once started. */
export default function WellbeingCard({ member, today }: { member: Member; today: string }) {
  const s = useFamily();
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => setHour(new Date().getHours()), []);
  const started = s.habits?.[today]?.[member.id]?.mood !== undefined;
  if (hour === null || (hour < 16 && !started)) return null;
  return <Wellbeing member={member} today={today} />;
}

function Wellbeing({ member, today }: { member: Member; today: string }) {
  useLang();
  const s = useFamily();
  const h = s.habits?.[today]?.[member.id] ?? {};
  const answered = h.mood !== undefined && h.stress !== undefined;
  // Stays open while answering; folds to one line after Done (or when already answered earlier).
  const [open, setOpen] = useState(() => !answered);
  const life = member.medical?.lifestyle;
  const female = member.sex === "female" && ageOf(member, today) >= 10 && ageOf(member, today) <= 55 && !isPregnant(member);
  const set = (patch: Partial<Habit>) => {
    haptic(6);
    updateFamily((st) => ({
      ...st,
      habits: { ...st.habits, [today]: { ...st.habits?.[today], [member.id]: { ...st.habits?.[today]?.[member.id], ...patch, at: new Date().toISOString() } } },
    }));
  };
  if (answered && !open)
    return (
      <section className="card wellbeing done">
        <button type="button" className="wb-summary" onClick={() => setOpen(true)} aria-label={tr("Edit how today was")}>
          <span aria-hidden>{MOODS[(h.mood ?? 3) - 1]}</span>
          <span>
            <b>{tr("How was today?")}</b>
            <small className="muted">
              {[tr("Stress: {s}", { s: tr(STRESS.find((x) => x[0] === h.stress)?.[1] ?? "") }), h.screen !== undefined && tr("Screens: {s}", { s: tr(SCREEN.find((x) => x[0] === h.screen)?.[1] ?? "") }), h.period && tr("Period day")]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </span>
          <span aria-hidden>✏️</span>
        </button>
      </section>
    );
  return (
    <section className="card wellbeing" aria-labelledby={`wb-${member.id}`}>
      <h2 id={`wb-${member.id}`} className="card-title">
        💭 {tr("How was today, {name}?", { name: member.name })}
      </h2>
      <Row label={tr("Mood")}>
        {MOODS.map((e, i) => (
          <button key={e} type="button" aria-pressed={h.mood === i + 1} aria-label={tr(["Very low", "Low", "Okay", "Good", "Great"][i])} className="wb-emoji" onClick={() => set({ mood: i + 1 })}>
            {e}
          </button>
        ))}
      </Row>
      <Row label={tr("Stress")}>
        {STRESS.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={h.stress === v} onClick={() => set({ stress: v })}>
            {tr(l)}
          </button>
        ))}
      </Row>
      <Row label={tr("Screen time, not for work or study")}>
        {SCREEN.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={h.screen === v} onClick={() => set({ screen: v })}>
            {tr(l)}
          </button>
        ))}
      </Row>
      <Row label={tr("Time outdoors in daylight")}>
        {OUTDOOR.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={h.outdoor === v} onClick={() => set({ outdoor: v })}>
            {tr(l)}
          </button>
        ))}
      </Row>
      {female && (
        <Row label={tr("Period today?")}>
          <button type="button" aria-pressed={h.period === true} onClick={() => set({ period: h.period ? undefined : true })}>
            🩸 {tr(h.period ? "Yes" : "Mark period day")}
          </button>
        </Row>
      )}
      {life?.smoke === "yes" && <Count label={tr("Cigarettes, bidis or gutkha today")} value={h.tobacco ?? 0} onChange={(n) => set({ tobacco: n })} />}
      {life?.alcohol && life.alcohol !== "never" && <Count label={tr("Alcoholic drinks today")} value={h.drinks ?? 0} onChange={(n) => set({ drinks: n })} />}
      {answered && (
        <button
          type="button"
          className="btn small-btn"
          onClick={() => {
            setOpen(false);
            fx({ kind: "toast", text: h.mood && h.mood <= 2 ? tr("Thanks for sharing. Talking to someone helps; Tele-MANAS is free on 14416.") : tr("Saved ✅") });
          }}
        >
          ✅ {tr("Done")}
        </button>
      )}
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="field wb-row">
      <span className="label">{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

function Count({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="field wb-row">
      <span className="label">{label}</span>
      <div className="stepper">
        <button type="button" className="btn btn-ghost small-btn" aria-label={tr("Less")} onClick={() => onChange(Math.max(0, value - 1))}>
          −
        </button>
        <b aria-live="polite">{value}</b>
        <button type="button" className="btn btn-ghost small-btn" aria-label={tr("More")} onClick={() => onChange(Math.min(60, value + 1))}>
          +
        </button>
      </div>
    </div>
  );
}
