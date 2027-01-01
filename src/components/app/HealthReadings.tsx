"use client";
// Home readings: blood pressure, sugar, pulse, oxygen, temperature and waist. Each shows what the
// number means and when to see a doctor; the latest few of each kind are listed.
import { useState } from "react";
import type { Member } from "@/lib/family";
import { localIso } from "@/lib/family";
import { cleanReading, dropReading, liveReadings, saveReading, type Reading, type ReadingKind } from "@/lib/medical";
import { READING_KINDS, judge, readingValue } from "@/lib/readings";
import { fx, haptic, updateFamily } from "@/lib/useFamily";
import { locale, t as tr, useLang } from "@/lib/i18n";

const when = (r: Reading) =>
  new Date(`${r.date}T${r.time ?? "12:00"}:00`).toLocaleString(locale(), { day: "numeric", month: "short", ...(r.time ? { hour: "numeric", minute: "2-digit" } : {}) });

export default function HealthReadings({ member }: { member: Member }) {
  useLang();
  const [kind, setKind] = useState<ReadingKind | null>(null);
  const kinds = Object.keys(READING_KINDS) as ReadingKind[];
  const have = kinds.filter((k) => liveReadings(member, k).length);
  return (
    <section className="card health-sec" id="readings" aria-labelledby="rd-title">
      <h2 id="rd-title" className="card-title">
        📊 {tr("Home readings")}
      </h2>
      <div className="chips" role="group" aria-label={tr("Add a reading")}>
        {kinds.map((k) => (
          <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>
            {READING_KINDS[k].emoji} {tr(READING_KINDS[k].label)}
          </button>
        ))}
      </div>
      {kind && <ReadingForm key={kind} member={member} kind={kind} onClose={() => setKind(null)} />}
      {!have.length && !kind && <p className="muted">{tr("Tap one above to add a reading from a home BP machine, glucometer, oximeter or thermometer.")}</p>}
      {have.map((k) => {
        const list = liveReadings(member, k).slice(0, 4);
        const v = judge(list[0], member);
        return (
          <div key={k} className="rd-kind">
            <div className={`rd-latest tone-${v.tone}`}>
              <span aria-hidden>{READING_KINDS[k].emoji}</span>
              <div>
                <small className="muted">{tr(READING_KINDS[k].label)}</small>
                <b>
                  {readingValue(list[0])} <small>{READING_KINDS[k].unit}</small>
                  {list[0].tag && list[0].tag !== "random" ? <small> · {tr(list[0].tag === "fasting" ? "Fasting" : "After a meal")}</small> : null}
                </b>
                <span className={`rd-verdict tone-${v.tone}`}>{tr(v.label)}</span>
                {v.advice && <small>{tr(v.advice)}</small>}
              </div>
            </div>
            <ul className="rd-list">
              {list.map((r) => (
                <li key={r.id}>
                  <span>{when(r)}</span>
                  <b>{readingValue(r)}</b>
                  <span className={`rd-dot tone-${judge(r, member).tone}`} aria-label={tr(judge(r, member).label)} />
                  <button type="button" className="link-button danger" aria-label={tr("Delete")} onClick={() => updateFamily((s) => dropReading(s, member.id, r.id))}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <p className="muted small">{tr("Typical adult ranges. One reading is not a diagnosis; see a doctor about a pattern.")}</p>
    </section>
  );
}

function ReadingForm({ member, kind, onClose }: { member: Member; kind: ReadingKind; onClose: () => void }) {
  const now = new Date();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [tag, setTag] = useState<"fasting" | "after" | "random">("fasting");
  const [date, setDate] = useState(localIso());
  const [time, setTime] = useState(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`);
  const r = cleanReading({ kind, a: Number(a), b: Number(b), tag, date, time });
  const meta = READING_KINDS[kind];
  const save = () => {
    if (!r) return;
    haptic(10);
    updateFamily((s) => saveReading(s, member.id, r));
    const v = judge(r, member);
    fx({ kind: "toast", text: `${tr("Saved")}: ${readingValue(r)} ${meta.unit} · ${tr(v.label)}` });
    onClose();
  };
  return (
    <form
      className="entry-form rd-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="field-row">
        <div className="field">
          <label htmlFor="rd-a">{kind === "bp" ? tr("Upper (systolic)") : `${tr(meta.label)} (${meta.unit})`}</label>
          <input id="rd-a" inputMode="decimal" value={a} placeholder={kind === "bp" ? "120" : kind === "sugar" ? "95" : kind === "temp" ? "98.6" : ""} onChange={(e) => setA(e.target.value)} />
        </div>
        {kind === "bp" && (
          <div className="field">
            <label htmlFor="rd-b">{tr("Lower (diastolic)")}</label>
            <input id="rd-b" inputMode="numeric" value={b} placeholder="80" onChange={(e) => setB(e.target.value)} />
          </div>
        )}
      </div>
      {kind === "sugar" && (
        <div className="field">
          <span className="label">{tr("When")}</span>
          <div className="segmented">
            {(["fasting", "after", "random"] as const).map((x) => (
              <button type="button" key={x} aria-pressed={tag === x} onClick={() => setTag(x)}>
                {tr(x === "fasting" ? "Fasting" : x === "after" ? "2 h after a meal" : "Any time")}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="field-row">
        <div className="field">
          <label htmlFor="rd-d">{tr("Date")}</label>
          <input id="rd-d" type="date" max={localIso()} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="rd-t">{tr("Time")}</label>
          <input id="rd-t" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>
      {a && !r && <small className="error">{tr("That number looks wrong. Check the reading.")}</small>}
      <div className="ice-actions">
        <button type="submit" className="btn" disabled={!r}>
          ✅ {tr("Save")}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {tr("Cancel")}
        </button>
      </div>
    </form>
  );
}
