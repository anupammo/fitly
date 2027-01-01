"use client";
// Naps and rest breaks through the day, with gentle advice on timing and length.
import { useEffect, useState } from "react";
import type { Member } from "@/lib/family";
import { removeEntry } from "@/lib/diary";
import { addRest, dayRests, napTips, restMinutes, type RestKind } from "@/lib/daylog";
import { haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const KIND: Record<RestKind, { emoji: string; label: string }> = { nap: { emoji: "😴", label: "Nap" }, rest: { emoji: "🛋️", label: "Rest" } };
const LENGTHS = [10, 20, 30, 45, 60, 90];

export default function RestCard({ member, today }: { member: Member; today: string }) {
  const s = useFamily();
  const [ready, setReady] = useState(false);
  const [adding, setAdding] = useState<RestKind | null>(null);
  const [mins, setMins] = useState(20);
  const [end, setEnd] = useState("");
  useEffect(() => setReady(true), []);
  if (!ready) return null;
  const r = dayRests(s.diary, today, member.id);
  const tips = napTips(member, today, r.list);
  const fmtMin = (n: number) => (n >= 60 ? tr("{h} h {m} min", { h: Math.floor(n / 60), m: n % 60 }) : tr("{n} min", { n }));

  const open = (k: RestKind) => {
    setAdding(adding === k ? null : k);
    setMins(k === "nap" ? 20 : 15);
    setEnd(hhmm(new Date()));
  };
  const save = () => {
    if (!adding || !/^\d\d:\d\d$/.test(end)) return;
    const [h, m] = end.split(":").map(Number);
    const startMin = (h * 60 + m - mins + 1440) % 1440;
    const start = `${String(Math.floor(startMin / 60)).padStart(2, "0")}:${String(startMin % 60).padStart(2, "0")}`;
    haptic([8, 20, 8]);
    updateFamily((st) => ({ ...st, diary: addRest(st.diary, today, member.id, adding, start, end) }));
    setAdding(null);
  };

  return (
    <section className="card rest-card" id="rest" aria-labelledby="rest-title">
      <div className="meds-top">
        <h2 id="rest-title">😴 {tr("Naps and rest")}</h2>
        {(r.nap > 0 || r.rest > 0) && (
          <span className="meds-count">
            {r.nap > 0 && `${tr("Nap")} ${fmtMin(r.nap)}`}
            {r.nap > 0 && r.rest > 0 && " · "}
            {r.rest > 0 && `${tr("Rest")} ${fmtMin(r.rest)}`}
          </span>
        )}
      </div>
      {!r.list.length && !adding && <p className="small muted">{tr("Had a nap or a quiet break? Log it to see how rest fits your day.")}</p>}
      {r.list.length > 0 && (
        <ul className="tea-list">
          {r.list.map((x) => (
            <li key={x.id}>
              <span className="session-emoji" aria-hidden>
                {KIND[x.kind].emoji}
              </span>
              <span className="dose-name">
                <b>
                  {tr(KIND[x.kind].label)} · {fmtMin(restMinutes(x))}
                </b>
                <small className="muted">
                  {x.start} – {x.end}
                </small>
              </span>
              <button
                type="button"
                className="tea-btn"
                aria-label={tr("Remove")}
                onClick={() => {
                  haptic(6);
                  updateFamily((st) => ({ ...st, diary: removeEntry(st.diary, today, member.id, x.id) }));
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {tips.map((x) => (
        <p key={x.text} className={`small rest-tip ${x.tone}`}>
          {x.tone === "warn" ? "⚠️" : x.tone === "good" ? "✅" : "💡"} {tr(x.text)}
        </p>
      ))}
      <div className="btn-row">
        {(Object.keys(KIND) as RestKind[]).map((k) => (
          <button key={k} type="button" className="chip-btn" aria-pressed={adding === k} onClick={() => open(k)}>
            {KIND[k].emoji} {k === "nap" ? tr("Log a nap") : tr("Log a rest break")}
          </button>
        ))}
      </div>
      {adding && (
        <div className="rest-form">
          <div className="chips" role="group" aria-label={tr("How long?")}>
            {LENGTHS.map((n) => (
              <button key={n} type="button" aria-pressed={n === mins} onClick={() => setMins(n)}>
                {fmtMin(n)}
              </button>
            ))}
          </div>
          <div className="steps-form">
            <label className="field">
              <span>{tr("Ended at")}</span>
              <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
            </label>
            <button type="button" className="btn small-btn" onClick={save}>
              {tr("Save")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
