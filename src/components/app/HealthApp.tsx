"use client";
// Health file for each family member: the emergency card first, then routine check-ups, health
// history (diagnoses, tests, visits), home readings and lifestyle risks.
import Link from "next/link";
import { useEffect, useState } from "react";
import { localIso, mainMember } from "@/lib/family";
import { useFamily, useHydrated } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import Avatar from "./Avatar";
import EmergencyCard from "./EmergencyCard";
import { Checkups, History } from "./HealthRecords";
import HealthReadings from "./HealthReadings";
import RiskInsights from "./RiskInsights";
import PeriodCard from "./PeriodCard";
import VaccineCard from "./VaccineCard";
import HealthLock, { HealthLockSettings } from "./HealthLock";
import { UploadPending } from "./ReportFiles";
import DoctorLinks from "./DoctorLinks";
import type { HealthEntry } from "@/lib/medical";

export default function HealthApp() {
  useLang();
  const s = useFamily();
  const ready = useHydrated();
  const [pick, setPick] = useState<string | null>(null);
  const [edit, setEdit] = useState<boolean | null>(null);
  const [draft, setDraft] = useState<Partial<HealthEntry> | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("m")) setPick(q.get("m"));
    if (q.get("edit")) setEdit(true);
  }, []);
  if (!ready) return null;
  const m = s.members.find((x) => x.id === pick) ?? mainMember(s);
  if (!m)
    return (
      <p className="notice">
        {tr("Create a profile on the Today screen first.")} <Link href="/today">{tr("Open Today")}</Link>
      </p>
    );
  const year = Number(localIso().slice(0, 4));
  const choose = (id: string) => {
    setPick(id);
    setEdit(null);
    setDraft(null);
    window.history.replaceState(null, "", `/health?m=${id}`);
  };
  return (
    <HealthLock>
    <UploadPending />
    <div className="health">
      <header className="dash-head">
        <div>
          <p className="eyebrow">{tr("Health file")}</p>
          <h1>{tr("{name}'s health", { name: m.name })}</h1>
        </div>
      </header>
      {s.members.length > 1 && (
        <div className="chips dash-who" role="group" aria-label={tr("Family member")}>
          {s.members.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === m.id} onClick={() => choose(x.id)}>
              <Avatar member={x} size={24} year={year} /> {x.name}
            </button>
          ))}
        </div>
      )}
      <nav className="health-nav chips" aria-label={tr("Sections")}>
        <a href="#emergency">🆘 {tr("Emergency card")}</a>
        <a href="#risks">🧭 {tr("Risks")}</a>
        <a href="#checkups">📋 {tr("Check-ups")}</a>
        {m.birthYear >= year - 18 && <a href="#vaccines">💉 {tr("Vaccines")}</a>}
        <a href="#readings">📊 {tr("Readings")}</a>
        <a href="#history">🗂️ {tr("History")}</a>
      </nav>
      <EmergencyCard key={m.id} member={m} edit={edit} onEdit={setEdit} />
      <RiskInsights key={`r-${m.id}`} s={s} member={m} />
      <Checkups
        member={m}
        onDone={(d) => {
          setDraft(d);
          window.setTimeout(() => document.getElementById("history")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
        }}
      />
      <VaccineCard key={`vx-${m.id}`} member={m} />
      <HealthReadings key={`rd-${m.id}`} member={m} />
      {m.sex === "female" && <PeriodCard s={s} member={m} />}
      <History key={`h-${m.id}`} member={m} draft={draft} setDraft={setDraft} />
      <Link href="/donate" className="card profile-ice">
        <span aria-hidden style={{ fontSize: "1.8rem" }}>
          🩸
        </span>
        <span>
          <b>{tr("Blood and organ donation")}</b>
          <small className="muted">{tr("Find donors when someone needs blood, register as a donor, pledge your organs")}</small>
        </span>
        <span aria-hidden style={{ marginLeft: "auto" }}>
          ›
        </span>
      </Link>
      <DoctorLinks key={`dl-${m.id}`} member={m} />
      <Link href={`/health/print?m=${m.id}`} className="card profile-ice">
        <span aria-hidden style={{ fontSize: "1.8rem" }}>
          🖨️
        </span>
        <span>
          <b>{tr("Summary for the doctor")}</b>
          <small className="muted">{tr("One A4 page or two to print or save as PDF: basics, medicines, readings and history")}</small>
        </span>
        <span aria-hidden style={{ marginLeft: "auto" }}>
          ›
        </span>
      </Link>
      <HealthLockSettings />
      <p className="muted small">{tr("General information only, not medical advice. Always follow your doctor.")}</p>
    </div>
    </HealthLock>
  );
}
