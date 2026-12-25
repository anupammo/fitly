"use client";
// "What your habits are leading to": lifestyle risks from the last two weeks, each with what
// Fitly saw, the illnesses linked to it, one thing to do, and when to see a doctor. Also asks the
// three things logs can't show: tobacco, alcohol and family history.
import Link from "next/link";
import { useState } from "react";
import type { FamilyState, Member } from "@/lib/family";
import { localIso } from "@/lib/family";
import { lifestyleRisks, type Risk } from "@/lib/risks";
import { withMedical, type Lifestyle } from "@/lib/medical";
import { updateFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";

export default function RiskInsights({ s, member, compact = false }: { s: FamilyState; member: Member; compact?: boolean }) {
  useLang();
  const today = localIso();
  const { risks, missing } = lifestyleRisks(s, member, today);
  const [open, setOpen] = useState<string | null>(null);
  const shown = compact ? risks.slice(0, 3) : risks;
  const asked = !!member.medical?.lifestyle;
  return (
    <section className="card health-sec risk-card" id="risks" aria-labelledby={`risk-title-${compact ? "c" : "f"}`}>
      <h2 id={`risk-title-${compact ? "c" : "f"}`} className="card-title">
        🧭 {tr("Where your habits are heading")}
      </h2>
      <p className="muted small">{tr("From the last {n} days of logs, your profile and readings. These are risk signals, not a diagnosis.", { n: 14 })}</p>
      {!risks.length && <p className="risk-none">✅ {missing.length >= 2 ? tr("Not enough logs yet to spot risks. Keep logging for a few days.") : tr("No warning signs in the last 2 weeks. Keep it up!")}</p>}
      <ul className="risk-list">
        {shown.map((r) => (
          <RiskRow key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />
        ))}
      </ul>
      {compact ? (
        <Link href={`/health?m=${member.id}#risks`} className="link-button">
          {risks.length > shown.length ? tr("See all {n} and your health file", { n: risks.length }) : tr("Open health file")} ›
        </Link>
      ) : (
        <>
          {missing.length > 0 && risks.length > 0 && <p className="muted small">{tr("For a fuller picture: {list}.", { list: missing.map((x) => tr(x)).join("; ") })}</p>}
          {!asked ? <LifestyleForm member={member} /> : <LifestyleSummary member={member} />}
        </>
      )}
    </section>
  );
}

function RiskRow({ r, open, onToggle }: { r: Risk; open: boolean; onToggle: () => void }) {
  return (
    <li className={`risk-row risk-${r.level}`}>
      <button type="button" className="risk-head" aria-expanded={open} onClick={onToggle}>
        <span aria-hidden>{r.emoji}</span>
        <span>
          <b>{tr(r.title)}</b>
          <small>{tr(r.seen, r.vars)}</small>
        </span>
        <span className="risk-level">{tr(r.level === "high" ? "High risk" : "Watch")}</span>
      </button>
      {open && (
        <div className="risk-body">
          <p>
            <b>{tr("Linked with:")}</b> {r.leads.map((x) => tr(x)).join(", ")}
          </p>
          <p>
            <b>👉 {tr("Do this:")}</b> {tr(r.act)}
          </p>
          {r.doctor && (
            <p>
              <b>🩺 {tr("Doctor:")}</b> {tr(r.doctor)}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

const FAMILY: Record<NonNullable<Lifestyle["family"]>[number], string> = { diabetes: "Diabetes", heart: "Heart disease", bp: "High blood pressure", cancer: "Cancer", thyroid: "Thyroid" };

function LifestyleSummary({ member }: { member: Member }) {
  const [edit, setEdit] = useState(false);
  if (edit) return <LifestyleForm member={member} onDone={() => setEdit(false)} />;
  return (
    <button type="button" className="link-button" onClick={() => setEdit(true)}>
      {tr("Update tobacco, alcohol and family history")}
    </button>
  );
}

function LifestyleForm({ member, onDone }: { member: Member; onDone?: () => void }) {
  const [l, setL] = useState<Lifestyle>(member.medical?.lifestyle ?? {});
  const fam = new Set(l.family ?? []);
  const save = () => {
    updateFamily((st) => withMedical(st, member.id, (md) => ({ ...md, lifestyle: { ...l, family: [...fam] }, updatedAt: new Date().toISOString() })));
    onDone?.();
  };
  return (
    <div className="entry-form life-form">
      <p>
        <b>{tr("Three questions logs can't answer")}</b>
      </p>
      <div className="field">
        <span className="label">{tr("Smoking, bidi, gutkha or khaini?")}</span>
        <div className="segmented">
          {(["never", "quit", "yes"] as const).map((x) => (
            <button type="button" key={x} aria-pressed={l.smoke === x} onClick={() => setL({ ...l, smoke: x })}>
              {tr(x === "never" ? "Never" : x === "quit" ? "Quit" : "Yes")}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">{tr("Alcohol?")}</span>
        <div className="segmented">
          {(["never", "sometimes", "often"] as const).map((x) => (
            <button type="button" key={x} aria-pressed={l.alcohol === x} onClick={() => setL({ ...l, alcohol: x })}>
              {tr(x === "never" ? "Never" : x === "sometimes" ? "Sometimes" : "Most weeks")}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">{tr("Parents, brothers or sisters with:")}</span>
        <div className="chips">
          {(Object.keys(FAMILY) as (keyof typeof FAMILY)[]).map((k) => (
            <button type="button" key={k} role="checkbox" aria-checked={fam.has(k)} onClick={() => setL({ ...l, family: fam.has(k) ? [...fam].filter((x) => x !== k) : [...fam, k] })}>
              {tr(FAMILY[k])}
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="btn small-btn" onClick={save}>
        ✅ {tr("Save")}
      </button>
    </div>
  );
}
