"use client";
// Children's growth: height, weight and BMI against the WHO percentile curves, with plain words
// and a "talk to your paediatrician" flag outside the healthy range. Needs the full birth date.
import Link from "next/link";
import { useState } from "react";
import { fx, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import { ageOf, localIso, type Member } from "@/lib/family";
import { ageMonths, BANDS, bmiOf, curveValue, growthNote, INDICATORS, percentile, zScore, type GrowthEntry, type Indicator, type Sex } from "@/lib/growth";
import Icon3D from "@/components/Icon3D";
import Avatar from "./Avatar";

const sexOf = (m: Member): Sex => (m.sex === "female" ? "female" : "male");
const ord = (p: number) => {
  const n = Math.max(1, Math.min(99, Math.round(p)));
  return tr("{n}th percentile", { n });
};

function points(entries: GrowthEntry[], birth: string, ind: Indicator): { x: number; y: number; date: string }[] {
  const out: { x: number; y: number; date: string }[] = [];
  let lastCm: number | undefined;
  for (const e of entries) {
    if (e.cm) lastCm = e.cm;
    const x = ageMonths(birth, e.date);
    const y = ind === "hfa" ? e.cm : ind === "wfa" ? e.kg : e.kg && (e.cm ?? lastCm) ? bmiOf(e.kg, (e.cm ?? lastCm)!) : undefined;
    if (y && x >= 0 && x <= INDICATORS[ind].maxMonths) out.push({ x, y, date: e.date });
  }
  return out;
}

function Chart({ ind, sex, pts, nowMonths }: { ind: Indicator; sex: Sex; pts: { x: number; y: number }[]; nowMonths: number }) {
  const W = 320;
  const H = 210;
  const pad = { l: 34, r: 34, t: 10, b: 26 };
  const max = INDICATORS[ind].maxMonths;
  const lastX = Math.max(nowMonths, ...pts.map((p) => p.x));
  const x0 = Math.max(0, Math.floor(Math.min(lastX - 24, ...pts.map((p) => p.x - 3))));
  const x1 = Math.min(max, Math.ceil(Math.max(x0 + 24, lastX + 6)));
  const curves = BANDS.map(([name, z]) => {
    const row: [number, number][] = [];
    for (let m = x0; m <= x1; m += Math.max(1, Math.round((x1 - x0) / 60))) {
      const v = curveValue(ind, sex, m, z);
      if (v) row.push([m, v]);
    }
    return { name, z, row };
  });
  const ys = [...curves.flatMap((c) => c.row.map((r) => r[1])), ...pts.map((p) => p.y)];
  const y0 = Math.floor(Math.min(...ys) * 0.97);
  const y1 = Math.ceil(Math.max(...ys) * 1.02);
  const X = (m: number) => pad.l + ((m - x0) / Math.max(1, x1 - x0)) * (W - pad.l - pad.r);
  const Y = (v: number) => H - pad.b - ((v - y0) / Math.max(1, y1 - y0)) * (H - pad.t - pad.b);
  const years = x1 - x0 > 36;
  const ticks: number[] = [];
  for (let m = Math.ceil(x0 / (years ? 12 : 6)) * (years ? 12 : 6); m <= x1; m += years ? 12 : 6) ticks.push(m);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="growth-chart" role="img" aria-label={tr(INDICATORS[ind].label)}>
      <path
        d={`${curves[0].row.map(([m, v], i) => `${i ? "L" : "M"}${X(m)},${Y(v)}`).join("")}${curves[4].row
          .slice()
          .reverse()
          .map(([m, v]) => `L${X(m)},${Y(v)}`)
          .join("")}Z`}
        className="gc-band"
      />
      {curves.map((c) => (
        <g key={c.name}>
          <path d={c.row.map(([m, v], i) => `${i ? "L" : "M"}${X(m)},${Y(v)}`).join("")} className={c.z === 0 ? "gc-mid" : "gc-line"} />
          {c.row.length > 0 && (
            <text x={W - pad.r + 3} y={Y(c.row[c.row.length - 1][1]) + 3} className="gc-label">
              {c.name}
            </text>
          )}
        </g>
      ))}
      {ticks.map((m) => (
        <text key={m} x={X(m)} y={H - 8} className="gc-axis" textAnchor="middle">
          {years ? `${m / 12}y` : m % 12 === 0 ? `${m / 12}y` : `${Math.floor(m / 12)}y${m % 12}m`}
        </text>
      ))}
      {[y0, Math.round((y0 + y1) / 2), y1].map((v) => (
        <text key={v} x={pad.l - 4} y={Y(v) + 3} className="gc-axis" textAnchor="end">
          {v}
          {v === y1 && <tspan x={pad.l - 4} dy={10}>{INDICATORS[ind].unit}</tspan>}
        </text>
      ))}
      {pts.length > 1 && <path d={pts.map((p, i) => `${i ? "L" : "M"}${X(p.x)},${Y(p.y)}`).join("")} className="gc-child" />}
      {pts.map((p, i) => (
        <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={i === pts.length - 1 ? 5 : 3.5} className="gc-dot" />
      ))}
    </svg>
  );
}

function Child({ m, today }: { m: Member; today: string }) {
  const s = useFamily();
  const [ind, setInd] = useState<Indicator>("hfa");
  const [form, setForm] = useState({ date: today, cm: "", kg: "" });
  const [birth, setBirth] = useState("");
  const year = Number(today.slice(0, 4));
  const entries = s.growth?.[m.id] ?? [];

  if (!m.birthDate)
    return (
      <form
        className="growth-birth"
        onSubmit={(e) => {
          e.preventDefault();
          if (!birth) return;
          updateFamily((st) => ({ ...st, members: st.members.map((x) => (x.id === m.id ? { ...x, birthDate: birth, birthYear: Number(birth.slice(0, 4)) } : x)) }));
        }}
      >
        <label>
          <span className="label">{tr("Date of birth of {name}", { name: m.name })}</span>
          <input type="date" value={birth} max={today} min={`${year - 19}-01-01`} onChange={(e) => setBirth(e.target.value)} required />
        </label>
        <button type="submit" className="btn btn-sm">
          {tr("Save")}
        </button>
        <p className="muted small">{tr("Percentiles need the exact age in months. The date stays in your family's data only.")}</p>
      </form>
    );

  const months = ageMonths(m.birthDate, today);
  const sex = sexOf(m);
  // Before any measurement, use the profile's height and weight as today's point.
  const list = entries.length ? entries : [{ date: m.createdAt <= today ? m.createdAt : today, cm: m.heightCm, kg: m.weightKg }];
  const pts = points(list, m.birthDate, ind);
  const last = pts[pts.length - 1];
  const z = last ? zScore(ind, sex, last.x, last.y) : null;
  const note = z !== null && last ? growthNote(ind, z, last.x) : null;
  const available = (Object.keys(INDICATORS) as Indicator[]).filter((k) => months <= INDICATORS[k].maxMonths);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const cm = Number(form.cm) || undefined;
    const kg = Number(form.kg) || undefined;
    if (!cm && !kg) return;
    if ((cm && (cm < 40 || cm > 210)) || (kg && (kg < 1.5 || kg > 150))) {
      fx({ kind: "toast", text: tr("Check the numbers: height in cm, weight in kg.") });
      return;
    }
    updateFamily((st) => {
      const prev = st.growth?.[m.id] ?? [];
      const same = prev.find((x) => x.date === form.date);
      const next = same ? prev.map((x) => (x === same ? { ...x, ...(cm ? { cm } : {}), ...(kg ? { kg } : {}) } : x)) : [...prev, { date: form.date, cm, kg }];
      const sorted = next.sort((a, b) => a.date.localeCompare(b.date));
      const latest = sorted[sorted.length - 1];
      return {
        ...st,
        growth: { ...(st.growth ?? {}), [m.id]: sorted },
        members: st.members.map((x) => (x.id === m.id && latest.date === form.date ? { ...x, ...(cm ? { heightCm: cm } : {}) } : x)),
      };
    });
    setForm({ date: today, cm: "", kg: "" });
    fx({ kind: "toast", text: tr("Saved {name}'s measurement.", { name: m.name }) });
  };

  return (
    <div className="growth-child">
      <div className="growth-tabs" role="tablist">
        {available.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={ind === k} onClick={() => setInd(k)}>
            {tr(INDICATORS[k].label)}
          </button>
        ))}
      </div>
      {available.includes(ind) ? (
        <>
          <Chart ind={ind} sex={sex} pts={pts} nowMonths={months} />
          {z !== null && note && last && (
            <div className={`growth-note ${note.tone}`}>
              <b>
                {ind === "bfa" ? `${last.y.toFixed(1)} ${INDICATORS[ind].unit}` : `${Number(last.y.toFixed(1))} ${INDICATORS[ind].unit}`} · {ord(percentile(z))}
              </b>
              <span>{tr(note.text)}</span>
            </div>
          )}
        </>
      ) : (
        <p className="muted small">{tr("Weight for age is only used up to 10 years. See BMI for age instead.")}</p>
      )}

      <form className="growth-form" onSubmit={save}>
        <input type="date" value={form.date} max={today} min={m.birthDate} onChange={(e) => setForm({ ...form, date: e.target.value })} aria-label={tr("Date")} />
        <input type="number" inputMode="decimal" step="0.1" placeholder={tr("Height cm")} value={form.cm} onChange={(e) => setForm({ ...form, cm: e.target.value })} aria-label={tr("Height in cm")} />
        <input type="number" inputMode="decimal" step="0.1" placeholder={tr("Weight kg")} value={form.kg} onChange={(e) => setForm({ ...form, kg: e.target.value })} aria-label={tr("Weight in kg")} />
        <button type="submit" className="btn btn-sm">
          {tr("Add")}
        </button>
      </form>
      {entries.length > 0 && (
        <details className="growth-log">
          <summary>{tr("{n} measurements", { n: entries.length })}</summary>
          <ul>
            {entries
              .slice()
              .reverse()
              .map((e) => (
                <li key={e.date}>
                  <span>{new Date(`${e.date}T00:00:00`).toLocaleDateString()}</span>
                  <span>{[e.cm && `${e.cm} cm`, e.kg && `${e.kg} kg`].filter(Boolean).join(" · ")}</span>
                  <button
                    type="button"
                    className="shop-del"
                    aria-label={tr("Delete")}
                    onClick={() => updateFamily((st) => ({ ...st, growth: { ...(st.growth ?? {}), [m.id]: (st.growth?.[m.id] ?? []).filter((x) => x.date !== e.date) } }))}
                  >
                    ×
                  </button>
                </li>
              ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export default function GrowthApp() {
  useLang();
  const s = useFamily();
  const hydrated = useHydrated();
  const today = localIso();
  const kids = s.members.filter((m) => ageOf(m, today) < 19);
  const [open, setOpen] = useState<string | null>(null);
  if (!hydrated) return <div className="skeleton" aria-busy="true" />;
  const year = Number(today.slice(0, 4));
  const active = kids.find((k) => k.id === open) ?? kids[0];

  return (
    <div className="growth">
      <header className="page-head">
        <div>
          <p className="eyebrow">{tr("Family")}</p>
          <h1>{tr("Child growth")}</h1>
          <p className="lead">{tr("Height, weight and BMI on the WHO growth charts, explained in plain words.")}</p>
        </div>
        <Icon3D name="ruler" size={72} />
      </header>

      {kids.length === 0 ? (
        <div className="card">
          <p>{tr("Add a child's profile to track their growth.")}</p>
          <Link href="/family?new=1" className="btn btn-sm">
            {tr("Add a child")}
          </Link>
        </div>
      ) : (
        <>
          {kids.length > 1 && (
            <div className="chips who" role="tablist" aria-label={tr("Children")}>
              {kids.map((k) => (
                <button key={k.id} type="button" aria-pressed={k.id === active?.id} onClick={() => setOpen(k.id)}>
                  <Avatar member={k} size={22} year={year} /> {k.name}
                </button>
              ))}
            </div>
          )}
          {active && (
            <section className="card">
              <h2 className="growth-name">
                <Avatar member={active} size={36} year={year} /> {active.name}
                {active.birthDate && <small className="muted"> · {tr("{y} y {m} m", { y: Math.floor(ageMonths(active.birthDate, today) / 12), m: Math.floor(ageMonths(active.birthDate, today) % 12) })}</small>}
              </h2>
              <Child key={active.id} m={active} today={today} />
            </section>
          )}
          <p className="muted small">
            {tr("Based on the WHO Child Growth Standards (0–5 years) and WHO Growth Reference (5–19 years). A guide for parents, not a diagnosis: your paediatrician measures and decides.")}
          </p>
        </>
      )}
    </div>
  );
}
