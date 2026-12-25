"use client";
// Routine check-ups (what is due, when) and the health history: diagnoses, check-ups, test
// results, doctor visits, vaccines and surgeries, newest first. Marking a check-up done adds a
// history entry, which moves its next due date.
import { useState } from "react";
import type { Member } from "@/lib/family";
import { localIso } from "@/lib/family";
import { checkupPlan, everyText, type CheckupStatus } from "@/lib/checkups";
import { ENTRY_KINDS, cleanEntry, dropEntry, liveHistory, saveEntry, type EntryKind, type HealthEntry } from "@/lib/medical";
import { fx, haptic, updateFamily } from "@/lib/useFamily";
import ReportFiles from "./ReportFiles";
import { delLocal, removeCloud } from "@/lib/healthFiles";
import { locale, t as tr, useLang } from "@/lib/i18n";

const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });

export function Checkups({ member, onDone }: { member: Member; onDone: (draft: Partial<HealthEntry>) => void }) {
  useLang();
  const today = localIso();
  const plan = checkupPlan(member, today);
  const [all, setAll] = useState(false);
  if (!plan.length) return null;
  const urgent = plan.filter((x) => x.state !== "ok");
  const shown = all ? plan : urgent.length ? urgent.slice(0, 5) : plan.slice(0, 3);
  return (
    <section className="card health-sec" id="checkups" aria-labelledby="ck-title">
      <h2 id="ck-title" className="card-title">
        📋 {tr("Routine check-ups")}
      </h2>
      <p className="muted small">{tr("Based on {name}'s age, sex and health conditions. Your doctor's advice comes first.", { name: member.name })}</p>
      <ul className="ck-list">
        {shown.map((x) => (
          <CheckupRow key={x.c.id} x={x} onDone={() => onDone({ kind: x.c.id === "flu" ? "vaccine" : "checkup", checkup: x.c.id, title: tr(x.c.title), date: today })} />
        ))}
      </ul>
      {shown.length < plan.length && (
        <button type="button" className="link-button" onClick={() => setAll(true)}>
          {tr("See all {n} check-ups", { n: plan.length })}
        </button>
      )}
    </section>
  );
}

function CheckupRow({ x, onDone }: { x: CheckupStatus; onDone: () => void }) {
  const ev = everyText(x.months);
  const badge =
    x.state === "overdue" ? tr("Due now") : x.state === "unknown" ? tr("Not recorded") : x.state === "soon" ? tr("Due {date}", { date: day(x.due!) }) : tr("Next {date}", { date: day(x.due!) });
  return (
    <li className={`ck-row ck-${x.state}`}>
      <span className="ck-emoji" aria-hidden>
        {x.c.emoji}
      </span>
      <div className="ck-main">
        <b>{tr(x.c.title)}</b>
        <small className="muted">
          {tr(ev.text, ev.n ? { n: ev.n } : undefined)} · {x.last ? tr("Last: {date}", { date: day(x.last.date) }) : tr(x.c.why)}
        </small>
      </div>
      <span className="ck-badge">{badge}</span>
      <button type="button" className="btn btn-ghost small-btn" onClick={onDone}>
        ✅ {tr("Done")}
      </button>
    </li>
  );
}

export function History({ member, draft, setDraft }: { member: Member; draft: Partial<HealthEntry> | null; setDraft: (d: Partial<HealthEntry> | null) => void }) {
  useLang();
  const list = liveHistory(member);
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 6);
  const years = [...new Set(shown.map((e) => e.date.slice(0, 4)))];
  return (
    <section className="card health-sec" id="history" aria-labelledby="hist-title">
      <div className="health-sec-head">
        <h2 id="hist-title" className="card-title">
          🗂️ {tr("Health history")}
        </h2>
        {!draft && (
          <button type="button" className="btn small-btn" onClick={() => setDraft({ kind: "diagnosis", date: localIso() })}>
            + {tr("Add")}
          </button>
        )}
      </div>
      {draft && <EntryForm member={member} draft={draft} onClose={() => setDraft(null)} />}
      {!list.length && !draft && <p className="muted">{tr("Record diagnoses, test results, doctor visits, vaccines and surgeries, so they are in one place when a doctor asks.")}</p>}
      {years.map((y) => (
        <div key={y} className="hist-year">
          <h3>{y}</h3>
          <ul className="hist-list">
            {shown
              .filter((e) => e.date.startsWith(y))
              .map((e) => (
                <li key={e.id} className="hist-row">
                  <span aria-hidden>{ENTRY_KINDS[e.kind].emoji}</span>
                  <div>
                    <b>{e.title}</b>
                    {e.result && <span className="hist-result"> · {e.result}</span>}
                    {e.kind === "diagnosis" && <span className={`hist-status ${e.status}`}>{tr(e.status === "resolved" ? "Resolved" : "Ongoing")}</span>}
                    <small className="muted">
                      {tr(ENTRY_KINDS[e.kind].label)} · {day(e.date)}
                      {e.doctor ? ` · ${e.doctor}` : ""}
                    </small>
                    {e.notes && <small>{e.notes}</small>}
                    <ReportFiles memberId={member.id} entry={e} />
                  </div>
                  <div className="hist-acts">
                    <button type="button" className="link-button" onClick={() => setDraft(e)}>
                      {tr("Edit")}
                    </button>
                    <button
                      type="button"
                      className="link-button danger"
                      onClick={() => {
                        if (!window.confirm(tr(e.files?.length ? "Delete this record and its report files?" : "Delete this record?"))) return;
                        updateFamily((s) => dropEntry(s, member.id, e.id));
                        for (const f of e.files ?? []) {
                          void delLocal(f.id);
                          void removeCloud(f.id);
                        }
                      }}
                    >
                      {tr("Delete")}
                    </button>
                  </div>
                </li>
              ))}
          </ul>
        </div>
      ))}
      {shown.length < list.length && (
        <button type="button" className="link-button" onClick={() => setAll(true)}>
          {tr("Show all {n}", { n: list.length })}
        </button>
      )}
    </section>
  );
}

const PLACEHOLDER: Record<EntryKind, string> = {
  diagnosis: "e.g. Type 2 diabetes, asthma",
  checkup: "e.g. Annual health check-up",
  test: "e.g. HbA1c, lipid profile, X-ray",
  visit: "e.g. Fever, follow-up with cardiologist",
  vaccine: "e.g. Flu vaccine, Covishield dose 2",
  surgery: "e.g. Appendix removal, cataract",
};

function EntryForm({ member, draft, onClose }: { member: Member; draft: Partial<HealthEntry>; onClose: () => void }) {
  const [e, setE] = useState<Partial<HealthEntry>>(draft);
  const set = <K extends keyof HealthEntry>(k: K, v: HealthEntry[K]) => setE((x) => ({ ...x, [k]: v }));
  const kind = e.kind ?? "diagnosis";
  const ok = !!e.title?.trim() && !!e.date && e.date <= localIso();
  const save = () => {
    const clean = cleanEntry({ ...e, kind });
    if (!clean) return;
    haptic(10);
    updateFamily((s) => saveEntry(s, member.id, clean));
    fx({ kind: "toast", text: tr("Saved to {name}'s health history ✅", { name: member.name }) });
    onClose();
  };
  return (
    <form
      className="entry-form"
      onSubmit={(ev) => {
        ev.preventDefault();
        save();
      }}
    >
      <div className="field">
        <span className="label">{tr("Type")}</span>
        <div className="chips">
          {(Object.keys(ENTRY_KINDS) as EntryKind[]).map((k) => (
            <button type="button" key={k} aria-pressed={kind === k} onClick={() => set("kind", k)}>
              {ENTRY_KINDS[k].emoji} {tr(ENTRY_KINDS[k].label)}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="he-title">{tr("What")}</label>
        <input id="he-title" value={e.title ?? ""} placeholder={tr(PLACEHOLDER[kind])} onChange={(x) => set("title", x.target.value)} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="he-date">{kind === "diagnosis" ? tr("Diagnosed on") : tr("Date")}</label>
          <input id="he-date" type="date" max={localIso()} value={e.date ?? ""} onChange={(x) => set("date", x.target.value)} />
        </div>
        {(kind === "test" || kind === "checkup") && (
          <div className="field">
            <label htmlFor="he-res">{tr("Result")}</label>
            <input id="he-res" value={e.result ?? ""} placeholder={tr("e.g. 6.2%, normal")} onChange={(x) => set("result", x.target.value)} />
          </div>
        )}
        {kind === "diagnosis" && (
          <div className="field">
            <span className="label">{tr("Status")}</span>
            <div className="segmented">
              {(["active", "resolved"] as const).map((st) => (
                <button type="button" key={st} aria-pressed={(e.status ?? "active") === st} onClick={() => set("status", st)}>
                  {tr(st === "active" ? "Ongoing" : "Resolved")}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="field">
        <label htmlFor="he-doc">{tr("Doctor or hospital (optional)")}</label>
        <input id="he-doc" value={e.doctor ?? ""} onChange={(x) => set("doctor", x.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="he-notes">{tr("Notes (optional)")}</label>
        <textarea id="he-notes" rows={2} value={e.notes ?? ""} placeholder={tr("Medicines started, advice, next visit")} onChange={(x) => set("notes", x.target.value)} />
      </div>
      <div className="ice-actions">
        <button type="submit" className="btn" disabled={!ok}>
          ✅ {tr("Save")}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {tr("Cancel")}
        </button>
      </div>
    </form>
  );
}
