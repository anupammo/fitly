"use client";
// The "daily routine and usual meals" questionnaire: sleep and work hours, workout, rest and
// breaks, sport days, meal times, which non-veg foods they eat, and what they usually have.
import { useMemo, useState } from "react";
import { FOODS, type Food } from "@/data/foods";
import { foodEmoji } from "@/data/emoji";
import {
  BREAK_CHOICES, cleanUsual, commonFor, defaultDay, EATS, SLOTS, TIMED, WEEKDAYS,
  type DayProfile, type Eat, type MealSlot, type TimedSlot, type UsualItem,
} from "@/lib/meals";
import {
  defaultRoutine, DIETS, isWorking, mainMember, retimeReminders, stageOf, WORK_TYPES,
  type Diet, type Member, type Routine, type WorkType,
} from "@/lib/family";
import { fx, getFamily, updateFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import { foodName } from "./TaskSheet";

const STEPS = ["Your day", "Meal times", "What you eat", "Usual meals"];
const qtyText = (q: number) => (q === 1 ? "" : ` ×${q}`);

export default function DayProfileSheet({ member, onClose, start = 0 }: { member: Member; onClose: () => void; start?: number }) {
  useLang();
  const year = new Date().getFullYear();
  const [step, setStep] = useState(start);
  const [r, setR] = useState<Routine>(() => member.routine ?? defaultRoutine(stageOf(year - member.birthYear)));
  const [d, setD] = useState<DayProfile>(() => ({ ...defaultDay(member), ...member.day }));
  const [diet, setDiet] = useState<Diet>(member.diet);
  const [slot, setSlot] = useState<MealSlot>("breakfast");
  const [q, setQ] = useState("");

  const me: Member = { ...member, diet, day: d, routine: r };
  const setMeal = (id: TimedSlot, v: string | null) =>
    setD((x) => {
      const meals = { ...x.meals };
      if (v === null) delete meals[id];
      else meals[id] = v;
      return { ...x, meals };
    });
  const usual = d.usual?.[slot] ?? [];
  const setUsual = (list: UsualItem[]) => setD((x) => ({ ...x, usual: { ...x.usual, [slot]: list } }));
  const addUsual = (f: Food) => {
    const have = usual.find((u) => u.slug === f.slug);
    setUsual(have ? usual.map((u) => (u.slug === f.slug ? { ...u, qty: Math.min(5, u.qty + 1) } : u)) : [...usual, { slug: f.slug, qty: 1 }]);
  };
  const common = useMemo(() => commonFor(slot, me, getFamily().region), [slot, diet, d.eats]); // eslint-disable-line react-hooks/exhaustive-deps
  const found = q.trim().length > 1
    ? FOODS.filter((f) => [f.name, f.hindi, f.bengali ?? ""].some((n) => n.toLowerCase().includes(q.trim().toLowerCase()))).slice(0, 8)
    : [];
  const slotsShown = SLOTS.filter((s) => s.id === "drinks" || d.meals[s.id as TimedSlot]);

  const save = () => {
    const day: DayProfile = {
      ...d,
      eats: diet === "veg" ? [] : diet === "egg" ? ["egg"] : d.eats,
      usual: Object.fromEntries(Object.entries(d.usual ?? {}).map(([k, v]) => [k, cleanUsual(v)])),
      savedAt: new Date().toISOString(),
    };
    updateFamily((st) => {
      const members = st.members.map((x) => (x.id === member.id ? { ...x, diet, routine: r, day } : x));
      const updated = members.find((x) => x.id === member.id)!;
      const reminders = mainMember({ members })?.id === member.id ? retimeReminders(st.reminders, updated) : st.reminders;
      return { ...st, members, reminders };
    });
    fx({ kind: "toast", text: tr("Saved. Fitly will plan {name}'s meals and reminders around this day.", { name: member.name }) });
    onClose();
  };

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="sheet task-sheet day-sheet" role="dialog" aria-modal="true" aria-label={tr("Daily routine and food")} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <header className="ts-head">
          <span className="day-emoji" aria-hidden>🗓️</span>
          <div>
            <h2>{tr("{name}'s day", { name: member.name })}</h2>
            <p className="muted small">
              {tr("Step {n} of {total}", { n: step + 1, total: STEPS.length })} · {tr(STEPS[step])}
            </p>
          </div>
          <button type="button" className="ts-close" aria-label={tr("Close")} onClick={onClose}>
            ×
          </button>
        </header>
        <div className="day-steps" aria-hidden>
          {STEPS.map((s, i) => (
            <i key={s} className={i <= step ? "on" : undefined} />
          ))}
        </div>

        {step === 0 && (
          <div className="day-form">
            <div className="field-row">
              <label className="field">
                <span className="label">😴 {tr("Wake up")}</span>
                <input type="time" value={r.wake} onChange={(e) => setR({ ...r, wake: e.target.value })} />
              </label>
              <label className="field">
                <span className="label">🌙 {tr("Bedtime")}</span>
                <input type="time" value={r.bed} onChange={(e) => setR({ ...r, bed: e.target.value })} />
              </label>
            </div>
            <label className="field">
              <span className="label">💼 {tr("Work or study")}</span>
              <select value={r.work} onChange={(e) => setR({ ...r, work: e.target.value as WorkType })}>
                {(Object.keys(WORK_TYPES) as WorkType[]).map((w) => (
                  <option key={w} value={w}>
                    {tr(WORK_TYPES[w])}
                  </option>
                ))}
              </select>
            </label>
            {(isWorking(r) || r.work === "student") && (
              <div className="field-row">
                <label className="field">
                  <span className="label">{tr("Starts")}</span>
                  <input type="time" value={r.workStart} onChange={(e) => setR({ ...r, workStart: e.target.value })} />
                </label>
                <label className="field">
                  <span className="label">{tr("Ends")}</span>
                  <input type="time" value={r.workEnd} onChange={(e) => setR({ ...r, workEnd: e.target.value })} />
                </label>
              </div>
            )}
            <div className="field-row">
              <label className="field">
                <span className="label">🏋️ {tr("Workout time")}</span>
                <input type="time" value={d.workoutAt ?? ""} onChange={(e) => setD({ ...d, workoutAt: e.target.value || undefined })} />
              </label>
              <label className="field">
                <span className="label">🛋️ {tr("Rest or nap")}</span>
                <input type="time" value={d.restAt ?? ""} onChange={(e) => setD({ ...d, restAt: e.target.value || undefined })} />
              </label>
            </div>
            <div className="field">
              <span className="label">☕ {tr("Short break every")}</span>
              <div className="chips">
                {BREAK_CHOICES.map((n) => (
                  <button key={n} type="button" aria-pressed={(d.breakEvery ?? 0) === n} onClick={() => setD({ ...d, breakEvery: n })}>
                    {n === 0 ? tr("No breaks") : tr("{n} min", { n })}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="label">🏸 {tr("Games or sport days")}</span>
              <div className="chips">
                {WEEKDAYS.map((w, i) => {
                  const on = d.sportDays?.includes(i) ?? false;
                  return (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setD({ ...d, sportDays: on ? d.sportDays!.filter((x) => x !== i) : [...(d.sportDays ?? []), i].sort() })}
                    >
                      {tr(w)}
                    </button>
                  );
                })}
              </div>
            </div>
            {(d.sportDays?.length ?? 0) > 0 && (
              <label className="field">
                <span className="label">{tr("Sport time")}</span>
                <input type="time" value={d.sportAt ?? ""} onChange={(e) => setD({ ...d, sportAt: e.target.value || undefined })} />
              </label>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="day-form">
            <p className="muted small">{tr("Turn off any meal you usually skip.")}</p>
            <ul className="day-meals">
              {TIMED.map((id) => {
                const s = SLOTS.find((x) => x.id === id)!;
                const on = !!d.meals[id];
                return (
                  <li key={id} className={on ? undefined : "is-off"}>
                    <label>
                      <input type="checkbox" checked={on} onChange={(e) => setMeal(id, e.target.checked ? s.time : null)} />
                      <span aria-hidden>{s.emoji}</span> {tr(s.label)}
                    </label>
                    <input type="time" value={d.meals[id] ?? ""} disabled={!on} aria-label={tr("{meal} time", { meal: tr(s.label) })} onChange={(e) => setMeal(id, e.target.value || s.time)} />
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {step === 2 && (
          <div className="day-form">
            <div className="radio-cards">
              {(Object.keys(DIETS) as Diet[]).map((k) => (
                <label key={k} className={diet === k ? "is-on" : undefined}>
                  <input type="radio" name="diet" checked={diet === k} onChange={() => setDiet(k)} />
                  <span aria-hidden>{k === "veg" ? "🥦" : k === "egg" ? "🥚" : "🍗"}</span> {tr(DIETS[k])}
                </label>
              ))}
            </div>
            {diet === "nonveg" && (
              <div className="field">
                <span className="label">{tr("Which of these do you eat?")}</span>
                <div className="chips">
                  {(Object.keys(EATS) as Eat[]).map((k) => {
                    const on = d.eats?.includes(k) ?? false;
                    return (
                      <button key={k} type="button" aria-pressed={on} onClick={() => setD({ ...d, eats: on ? d.eats!.filter((x) => x !== k) : [...(d.eats ?? []), k] })}>
                        {EATS[k].emoji} {tr(EATS[k].label)}
                      </button>
                    );
                  })}
                </div>
                <small className="muted">{tr("Fitly suggests only what you eat, and favours what is fresh and local where you live.")}</small>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="day-form">
            <div className="chips day-slot-tabs" role="tablist">
              {slotsShown.map((s) => (
                <button key={s.id} type="button" role="tab" aria-selected={slot === s.id} aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>
                  {s.emoji} {tr(s.id === "drinks" ? "Drinks" : s.label)}
                  {(d.usual?.[s.id]?.length ?? 0) > 0 && <small> · {d.usual![s.id]!.length}</small>}
                </button>
              ))}
            </div>
            <h3 className="ts-h">{tr("What you usually have")}</h3>
            {usual.length === 0 ? (
              <p className="muted small">{tr("Nothing yet. Tap the foods below.")}</p>
            ) : (
              <ul className="meal-items">
                {usual.map((u) => {
                  const f = FOODS.find((x) => x.slug === u.slug);
                  if (!f) return null;
                  return (
                    <li key={u.slug}>
                      <span className="meal-emoji" aria-hidden>{foodEmoji(f)}</span>
                      <span className="meal-name">
                        {foodName(f)}
                        {qtyText(u.qty)}
                        <small className="muted"> · {Math.round(f.kcal * u.qty)} kcal</small>
                      </span>
                      <span className="mini-step">
                        <button type="button" aria-label={tr("Less")} onClick={() => setUsual(u.qty <= 0.5 ? usual.filter((x) => x.slug !== u.slug) : usual.map((x) => (x.slug === u.slug ? { ...x, qty: x.qty - 0.5 } : x)))}>
                          −
                        </button>
                        <button type="button" aria-label={tr("More")} onClick={() => setUsual(usual.map((x) => (x.slug === u.slug ? { ...x, qty: Math.min(5, x.qty + 0.5) } : x)))}>
                          +
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <h3 className="ts-h">{tr("Popular near you")}</h3>
            <div className="food-chips">
              {common.map((f) => (
                <button key={f.slug} type="button" onClick={() => addUsual(f)}>
                  <span aria-hidden>{foodEmoji(f)}</span> {foodName(f)}
                </button>
              ))}
            </div>
            <input type="search" className="day-search" placeholder={tr("Search any food or drink")} value={q} onChange={(e) => setQ(e.target.value)} />
            {found.length > 0 && (
              <div className="food-chips">
                {found.map((f) => (
                  <button key={f.slug} type="button" onClick={() => addUsual(f)}>
                    <span aria-hidden>{foodEmoji(f)}</span> {foodName(f)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="day-nav">
          {step > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>
              {tr("Back")}
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn" onClick={() => setStep(step + 1)}>
              {tr("Next")}
            </button>
          ) : (
            <button type="button" className="btn" onClick={save}>
              {tr("Save")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** A summary of someone's day on their Family page, with a button to edit it. */
export function DayCard({ m }: { m: Member }) {
  useLang();
  const [open, setOpen] = useState(false);
  const d = m.day;
  const r = m.routine;
  return (
    <section className="card day-card">
      <div className="section-head">
        <h2>🗓️ {tr("Daily routine and food")}</h2>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setOpen(true)}>
          {d ? tr("Edit") : tr("Set up")}
        </button>
      </div>
      {!d ? (
        <p className="muted small">{tr("Add meal times, workout, rest, breaks, sport days and usual meals so Fitly can track calories and nutrition by meal.")}</p>
      ) : (
        <ul className="day-summary">
          {r && (
            <li>
              😴 {r.wake} – 🌙 {r.bed}
              {(isWorking(r) || r.work === "student") && ` · 💼 ${r.workStart}–${r.workEnd}`}
            </li>
          )}
          <li>
            {TIMED.filter((id) => d.meals[id]).map((id) => `${SLOTS.find((s) => s.id === id)!.emoji} ${d.meals[id]}`).join("  ")}
          </li>
          {(d.workoutAt || d.restAt || d.breakEvery) && (
            <li>
              {d.workoutAt && `🏋️ ${d.workoutAt}  `}
              {d.restAt && `🛋️ ${d.restAt}  `}
              {!!d.breakEvery && `☕ ${tr("break every {n} min", { n: d.breakEvery })}`}
            </li>
          )}
          {(d.sportDays?.length ?? 0) > 0 && (
            <li>
              🏸 {d.sportDays!.map((i) => tr(WEEKDAYS[i])).join(", ")}
              {d.sportAt && ` · ${d.sportAt}`}
            </li>
          )}
          <li>
            {tr(DIETS[m.diet])}
            {m.diet !== "veg" && (d.eats?.length ?? 0) > 0 && `: ${d.eats!.map((e) => `${EATS[e].emoji} ${tr(EATS[e].label)}`).join(", ")}`}
          </li>
          <li className="muted small">
            {(() => {
              const n = Object.values(d.usual ?? {}).filter((x) => x && x.length > 0).length;
              return n === 1 ? tr("1 usual meal saved") : tr("{n} usual meals saved", { n });
            })()}
          </li>
        </ul>
      )}
      {open && <DayProfileSheet member={m} onClose={() => setOpen(false)} />}
    </section>
  );
}
