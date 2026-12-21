"use client";
// Period summary on the health file: last start, usual cycle and period length, and the next
// expected date, from days marked in "How was today?".
import type { FamilyState, Member } from "@/lib/family";
import { ageOf, isPregnant, localIso } from "@/lib/family";
import { cycles } from "@/lib/periods";
import { locale, t as tr, useLang } from "@/lib/i18n";

const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short" });

export default function PeriodCard({ s, member }: { s: FamilyState; member: Member }) {
  useLang();
  const today = localIso();
  const age = ageOf(member, today);
  if (age < 10 || age > 55 || isPregnant(member)) return null;
  const c = cycles(s, member);
  return (
    <section className="card health-sec" id="periods" aria-labelledby="per-title">
      <h2 id="per-title" className="card-title">
        🌸 {tr("Periods")}
      </h2>
      {!c.starts.length ? (
        <p className="muted">{tr("Mark period days in \"How was today?\" on the Today screen. After two cycles Fitly shows your usual cycle and the next expected date.")}</p>
      ) : (
        <dl className="per-grid">
          <div>
            <dt>{tr("Last started")}</dt>
            <dd>{day(c.starts[c.starts.length - 1])}</dd>
          </div>
          {c.avg && (
            <div>
              <dt>{tr("Usual cycle")}</dt>
              <dd>{tr("{n} days", { n: c.avg })}</dd>
            </div>
          )}
          {c.periodDays && (
            <div>
              <dt>{tr("Period lasts")}</dt>
              <dd>{c.periodDays === 1 ? tr("1 day") : tr("{n} days", { n: c.periodDays })}</dd>
            </div>
          )}
          {c.next && (
            <div>
              <dt>{tr("Next expected")}</dt>
              <dd>{day(c.next)}</dd>
            </div>
          )}
        </dl>
      )}
      {c.irregular && <p className="notice">{tr("Your cycles vary a lot. Mention it at your next check-up.")}</p>}
    </section>
  );
}
