"use client";
// Daily medicines on Today: each dose with its time, Taken / Skip, a "missed" nudge, and an
// editor to add medicines with their times. Every dose gets a reminder, on the phone too.
import { useEffect, useState } from "react";
import { dayProgress, type Member } from "@/lib/family";
import { cleanMedicine, dosesToday, isMissed, markDose, MAX_MEDS, MAX_TIMES, MED_FOOD, type Dose, type MedFood, type Medicine } from "@/lib/dayplan";
import { fx, haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";

const clock = (t: string) => new Date(`2000-01-01T${t}:00`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const ADULT_AGE = 18;

export default function MedsCard({ member, today }: { member: Member; today: string }) {
  const s = useFamily();
  const [now, setNow] = useState<Date | null>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    const open = () => setEditing(true);
    window.addEventListener("fitly:edit-meds", open);
    return () => {
      clearInterval(id);
      window.removeEventListener("fitly:edit-meds", open);
    };
  }, []);
  if (!now) return null;

  const meds = member.meds;
  const needsMeds = dayProgress(member, s.logs[today], today).tasks.some((t) => t.id === "meds");
  const adult = new Date().getFullYear() - member.birthYear >= ADULT_AGE;
  const editor = editing && <MedsSheet member={member} onClose={() => setEditing(false)} />;

  // Not asked yet: a slim question. "No" stores an empty list so it isn't asked again.
  if (!meds) {
    if (!needsMeds && !adult) return editor || null;
    return (
      <>
        <section className="card meds-ask" aria-label={tr("Daily medicines")}>
          <span className="meds-pill" aria-hidden>
            💊
          </span>
          <p>
            <b>{tr("Take daily medicines or supplements?")}</b>
            <small className="muted">{tr("Add them with their times and Fitly reminds you at each dose.")}</small>
          </p>
          <div className="btn-row">
            <button type="button" className="btn small-btn" onClick={() => setEditing(true)}>
              + {tr("Add")}
            </button>
            <button type="button" className="link-button" onClick={() => updateFamily((st) => ({ ...st, members: st.members.map((m) => (m.id === member.id ? { ...m, meds: [] } : m)) }))}>
              {tr("No medicines")}
            </button>
          </div>
        </section>
        {editor}
      </>
    );
  }
  if (!meds.length) return editor || null;

  const doses = dosesToday(member, s.diary, today);
  const taken = doses.filter((d) => d.status === "taken").length;

  const mark = (d: Dose, status: "taken" | "skipped" | null) => {
    haptic(status === "taken" ? [10, 30, 10] : 8);
    updateFamily((st) => {
      const diary = markDose(st.diary, today, member.id, d.id, status);
      const m = st.members.find((x) => x.id === member.id) ?? member;
      const all = dosesToday(m, diary, today).every((x) => x.status === "taken");
      // Every dose taken ticks "Medicines on time" on the checklist.
      const logs = needsMeds ? { ...st.logs, [today]: { ...st.logs[today], [member.id]: { ...st.logs[today]?.[member.id], meds: all ? 1 : 0 } } } : st.logs;
      return { ...st, diary, logs };
    });
    if (status === "taken") fx({ kind: "toast", text: tr("{med} taken ✅", { med: d.med.name }) });
  };

  return (
    <section className="card meds-card" id="meds" aria-labelledby="meds-title">
      <div className="meds-top">
        <h2 id="meds-title">💊 {tr("Today's medicines")}</h2>
        <span className="meds-count">{tr("{a} of {b} taken", { a: taken, b: doses.length })}</span>
      </div>
      <ul className="dose-list">
        {doses.map((d) => {
          const missed = isMissed(d, now);
          return (
            <li key={d.id} className={`dose ${d.status ?? (missed ? "missed" : "due")}`}>
              <span className="dose-time">{clock(d.time)}</span>
              <span className="dose-name">
                <b>{d.med.name}</b>
                <small className="muted">
                  {[d.med.dose, d.med.food && d.med.food !== "any" ? tr(MED_FOOD[d.med.food]) : null].filter(Boolean).join(" · ")}
                  {missed && <span className="dose-missed"> · {tr("Missed? Take it now if your doctor allows")}</span>}
                </small>
              </span>
              {d.status ? (
                <button type="button" className={`dose-state ${d.status}`} onClick={() => mark(d, null)} aria-label={tr("Undo")}>
                  {d.status === "taken" ? `✅ ${tr("Taken")}` : `⏭️ ${tr("Skipped")}`}
                </button>
              ) : (
                <span className="dose-actions">
                  <button type="button" className="btn small-btn" onClick={() => mark(d, "taken")}>
                    {tr("Taken")}
                  </button>
                  <button type="button" className="link-button" onClick={() => mark(d, "skipped")}>
                    {tr("Skip")}
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" className="chip-btn" onClick={() => setEditing(true)}>
        ✏️ {tr("Edit medicines")}
      </button>
      {editor}
    </section>
  );
}

const QUICK: [string, string][] = [
  ["🌅", "08:00"],
  ["🌞", "14:00"],
  ["🌇", "18:00"],
  ["🌙", "21:00"],
];

function MedsSheet({ member, onClose }: { member: Member; onClose: () => void }) {
  const [list, setList] = useState<Partial<Medicine>[]>(() => (member.meds?.length ? member.meds.map((m) => ({ ...m })) : [{ name: "", dose: "", times: ["08:00"], food: "after" }]));
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);

  const set = (i: number, change: Partial<Medicine>) => setList((l) => l.map((x, j) => (j === i ? { ...x, ...change } : x)));
  const clean = list.map(cleanMedicine);
  const valid = clean.filter((x): x is Medicine => !!x);
  const incomplete = list.some((x, i) => (x.name ?? "").trim() && !clean[i]);

  const save = () => {
    haptic([10, 30, 10]);
    updateFamily((st) => ({ ...st, members: st.members.map((m) => (m.id === member.id ? { ...m, meds: valid } : m)) }));
    fx({ kind: "toast", text: valid.length ? tr("Saved. Fitly will remind {name} at each dose 💊", { name: member.name.split(" ")[0] }) : tr("Medicines cleared.") });
    onClose();
  };

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="sheet meds-sheet" role="dialog" aria-modal="true" aria-labelledby="meds-edit-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <h2 id="meds-edit-title">💊 {tr("{name}'s daily medicines", { name: member.name.split(" ")[0] })}</h2>
        <p className="muted small">{tr("Add each medicine or supplement and when to take it. Take them exactly as your doctor prescribed.")}</p>
        {list.map((x, i) => (
          <fieldset key={i} className="med-edit">
            <legend className="sr-only">{tr("Medicine {n}", { n: i + 1 })}</legend>
            <div className="field-row">
              <div className="field">
                <label htmlFor={`med-name-${i}`}>{tr("Name")}</label>
                <input id={`med-name-${i}`} value={x.name ?? ""} maxLength={40} placeholder={tr("e.g. Metformin")} onChange={(e) => set(i, { name: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor={`med-dose-${i}`}>{tr("Dose")}</label>
                <input id={`med-dose-${i}`} value={x.dose ?? ""} maxLength={30} placeholder={tr("e.g. 500 mg, 1 tablet")} onChange={(e) => set(i, { dose: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <span className="small">{tr("When")}</span>
              <div className="med-times">
                {(x.times ?? []).map((t, k) => (
                  <span key={k} className="med-time">
                    <input type="time" aria-label={tr("Time {n}", { n: k + 1 })} value={t} onChange={(e) => e.target.value && set(i, { times: (x.times ?? []).map((y, j) => (j === k ? e.target.value : y)) })} />
                    {(x.times ?? []).length > 1 && (
                      <button type="button" className="icon-x" aria-label={tr("Remove time")} onClick={() => set(i, { times: (x.times ?? []).filter((_, j) => j !== k) })}>
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
              {(x.times ?? []).length < MAX_TIMES && (
                <div className="chips">
                  {QUICK.filter(([, t]) => !(x.times ?? []).includes(t)).map(([e, t]) => (
                    <button key={t} type="button" onClick={() => set(i, { times: [...(x.times ?? []), t].sort() })}>
                      {e} + {clock(t)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="chips" role="radiogroup" aria-label={tr("With food?")}>
              {(Object.keys(MED_FOOD) as MedFood[]).map((f) => (
                <button key={f} type="button" role="radio" aria-pressed={(x.food ?? "any") === f} aria-checked={(x.food ?? "any") === f} onClick={() => set(i, { food: f })}>
                  {tr(MED_FOOD[f])}
                </button>
              ))}
            </div>
            <button type="button" className="link-button danger" onClick={() => setList((l) => l.filter((_, j) => j !== i))}>
              {tr("Remove this medicine")}
            </button>
          </fieldset>
        ))}
        {list.length < MAX_MEDS && (
          <button type="button" className="chip-btn" onClick={() => setList((l) => [...l, { name: "", dose: "", times: ["08:00"], food: "after" }])}>
            + {tr("Add another medicine")}
          </button>
        )}
        {incomplete && <p className="small warn-text">{tr("Each medicine needs a name and at least one time.")}</p>}
        <div className="btn-row">
          <button type="button" className="btn" disabled={incomplete} onClick={save}>
            {tr("Save medicines")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {tr("Cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
