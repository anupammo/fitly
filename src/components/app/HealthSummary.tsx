"use client";
// A4 health summary to print or save as PDF for a doctor: basics, allergies, conditions, medicines,
// contacts, lifestyle, recent home readings, check-ups, vaccines and the full history.
// Made on the phone from what the family entered; nothing is uploaded.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ageOf, localIso, mainMember, type Member } from "@/lib/family";
import { bmi } from "@/lib/calculators";
import { conditionList, ENTRY_KINDS, liveHistory, liveReadings, type ReadingKind } from "@/lib/medical";
import { READING_KINDS, judge, readingValue } from "@/lib/readings";
import { MED_FOOD } from "@/lib/dayplan";
import { useFamily, useHydrated } from "@/lib/useFamily";
import { locale, t as tr, useLang } from "@/lib/i18n";
import HealthLock from "./HealthLock";

const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });

export default function HealthSummary() {
  useLang();
  const s = useFamily();
  const ready = useHydrated();
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get("m"));
    document.body.classList.add("print-a4");
    return () => document.body.classList.remove("print-a4");
  }, []);
  if (!ready) return null;
  const m = s.members.find((x) => x.id === id) ?? mainMember(s);
  if (!m) return <p className="notice">{tr("Create a profile on the Today screen first.")}</p>;
  return (
    <HealthLock>
      <div className="a4-tools no-print">
        <Link href={`/health?m=${m.id}`} className="btn btn-ghost">
          ‹ {tr("Back")}
        </Link>
        <button type="button" className="btn" onClick={() => window.print()}>
          🖨️ {tr("Print or save as PDF")}
        </button>
      </div>
      <Summary m={m} />
    </HealthLock>
  );
}

type Shared = { token: string; created: string; expires: string; files: string[] };

/** The doctor's view of a private doctor link (app/d/[token]): read-only, with report files. */
export function SharedSummary({ member, token, created, expires, files }: { member: Member } & Shared) {
  useLang();
  useEffect(() => {
    document.body.classList.add("print-a4", "doctor-view");
    return () => document.body.classList.remove("print-a4", "doctor-view");
  }, []);
  return (
    <>
      <div className="a4-tools no-print doctor-bar">
        <span className="muted small">🔒 {tr("Private, read-only link. Works until {date}.", { date: day(expires) })}</span>
        <button type="button" className="btn" onClick={() => window.print()}>
          🖨️ {tr("Print or save as PDF")}
        </button>
      </div>
      <Summary m={member} shared={{ token, created, expires, files }} />
    </>
  );
}

function Summary({ m, shared }: { m: Member; shared?: Shared }) {
  const today = localIso();
  const md = m.medical ?? {};
  const b = bmi(m.weightKg, m.heightCm);
  const hist = liveHistory(m);
  const vax = hist.filter((e) => e.kind === "vaccine");
  const other = hist.filter((e) => e.kind !== "vaccine");
  const life = md.lifestyle;
  const kinds = (Object.keys(READING_KINDS) as ReadingKind[]).filter((k) => liveReadings(m, k).length);
  const Row = ({ label, value }: { label: string; value?: string | null }) =>
    value ? (
      <tr>
        <th>{label}</th>
        <td>{value}</td>
      </tr>
    ) : null;
  return (
    <article className="a4-summary">
      <header>
        <h1>{tr("Health summary: {name}", { name: m.name })}</h1>
        <p>
          {shared
            ? tr("Shared by the family on {date} through Fitly, from what they entered. Please verify with the patient.", { date: day(shared.created) })
            : tr("Prepared on {date} with Fitly from what the family entered. Please verify with the patient.", { date: day(today) })}
        </p>
      </header>

      <section>
        <h2>{tr("Basics")}</h2>
        <table>
          <tbody>
            <Row label={tr("Age")} value={`${ageOf(m, today)} ${tr("years")}${m.birthDate ? ` (${day(m.birthDate)})` : ""}`} />
            <Row label={tr("Sex")} value={tr(m.sex === "female" ? "Female" : "Male")} />
            <Row label={tr("Blood group")} value={md.blood} />
            <Row label={tr("Height and weight")} value={`${m.heightCm} cm · ${m.weightKg} kg${b ? ` · BMI ${b.toFixed(1)}` : ""}`} />
            <Row label={tr("Waist")} value={m.waistCm ? `${m.waistCm} cm` : null} />
            <Row label={tr("Allergies")} value={md.allergies || tr("Not recorded")} />
            <Row label={tr("Health conditions")} value={conditionList(m).map((c) => tr(c)).join(", ") || tr("None recorded")} />
            <Row label={tr("Other notes")} value={md.notes} />
          </tbody>
        </table>
      </section>

      <section>
        <h2>{tr("Current medicines")}</h2>
        {m.meds?.length ? (
          <table>
            <tbody>
              {m.meds.map((x) => (
                <tr key={x.id}>
                  <th>
                    {x.name}
                    {x.dose ? ` ${x.dose}` : ""}
                  </th>
                  <td>
                    {x.times.join(", ")}
                    {x.food && x.food !== "any" ? ` · ${tr(MED_FOOD[x.food])}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{m.meds ? tr("Takes no regular medicines.") : tr("Not recorded")}</p>
        )}
      </section>

      {(life?.smoke || life?.alcohol || life?.family?.length) && (
        <section>
          <h2>{tr("Lifestyle and family history")}</h2>
          <table>
            <tbody>
              <Row label={tr("Tobacco")} value={life?.smoke ? tr({ never: "Never", quit: "Quit", yes: "Yes" }[life.smoke]) : null} />
              <Row label={tr("Alcohol")} value={life?.alcohol ? tr({ never: "Never", sometimes: "Sometimes", often: "Most weeks" }[life.alcohol]) : null} />
              <Row label={tr("Runs in the family")} value={life?.family?.map((f) => tr({ diabetes: "Diabetes", heart: "Heart disease", bp: "High blood pressure", cancer: "Cancer", thyroid: "Thyroid" }[f])).join(", ")} />
            </tbody>
          </table>
        </section>
      )}

      {kinds.length > 0 && (
        <section>
          <h2>{tr("Home readings (latest 5)")}</h2>
          <table className="a4-grid">
            <tbody>
              {kinds.map((k) => (
                <tr key={k}>
                  <th>
                    {tr(READING_KINDS[k].label)} ({READING_KINDS[k].unit})
                  </th>
                  <td>
                    {liveReadings(m, k)
                      .slice(0, 5)
                      .map((r) => `${readingValue(r)} ${r.tag ? `(${tr(r.tag === "fasting" ? "Fasting" : r.tag === "after" ? "After a meal" : r.tag)}) ` : ""}— ${day(r.date)} · ${tr(judge(r, m).label)}`)
                      .join("; ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section>
        <h2>{tr("Health history")}</h2>
        {other.length ? (
          <table className="a4-grid">
            <thead>
              <tr>
                <th>{tr("Date")}</th>
                <th>{tr("Type")}</th>
                <th>{tr("What")}</th>
                <th>{tr("Result or notes")}</th>
              </tr>
            </thead>
            <tbody>
              {other.map((e) => (
                <tr key={e.id}>
                  <td>{day(e.date)}</td>
                  <td>{tr(ENTRY_KINDS[e.kind].label)}</td>
                  <td>
                    {e.title}
                    {e.kind === "diagnosis" ? ` (${tr(e.status === "resolved" ? "Resolved" : "Ongoing")})` : ""}
                  </td>
                  <td>
                    {[e.result, e.doctor && `${tr("Dr.")} ${e.doctor}`, e.notes, !shared && e.files?.length && `📎 ${tr("{n} report files in Fitly", { n: e.files.length })}`].filter(Boolean).join(" · ")}
                    {shared &&
                      e.files
                        ?.filter((f) => shared.files.includes(f.id))
                        .map((f, i) => (
                          <a key={f.id} className="doctor-file" href={`/api/d/${shared.token}/${f.id}`} target="_blank" rel="noopener noreferrer">
                            📎 {f.mime === "application/pdf" ? tr("Report PDF {n}", { n: i + 1 }) : tr("Report photo {n}", { n: i + 1 })}
                          </a>
                        ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{tr("Nothing recorded yet.")}</p>
        )}
      </section>

      {vax.length > 0 && (
        <section>
          <h2>{tr("Vaccines given")}</h2>
          <p>{vax.map((e) => `${tr(e.title)} (${day(e.date)})`).join(", ")}</p>
        </section>
      )}

      <section>
        <h2>{tr("Emergency contacts")}</h2>
        <p>
          {[...(md.contacts ?? []).map((c) => `${c.name}${c.relation ? ` (${c.relation})` : ""}: ${c.phone}`), md.doctor?.name && `${tr("Family doctor")}: ${md.doctor.name}${md.doctor.phone ? `, ${md.doctor.phone}` : ""}`, md.hospital && `${tr("Preferred hospital")}: ${md.hospital}`]
            .filter(Boolean)
            .join(" · ") || tr("Not recorded")}
        </p>
      </section>
    </article>
  );
}
