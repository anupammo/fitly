"use client";
// One line on Today pointing to the health file when something needs doing there: no emergency
// card yet, check-ups due, or a high lifestyle risk. Hidden for 2 weeks with "Later".
import Link from "next/link";
import { useEffect, useState } from "react";
import { localIso, type Member } from "@/lib/family";
import { checkupsDue } from "@/lib/checkups";
import { emergencyGaps } from "@/lib/medical";
import { lifestyleRisks } from "@/lib/risks";
import { vaccinesDue } from "@/lib/vaccines";
import { useFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";

const KEY = "fitly:healthNudge:v1";

export default function HealthNudge({ member }: { member: Member }) {
  useLang();
  const s = useFamily();
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    try {
      const until = localStorage.getItem(`${KEY}:${member.id}`);
      setHidden(!!until && until > localIso());
    } catch {
      setHidden(false);
    }
  }, [member.id]);
  const today = localIso();
  // Children's vaccines due anywhere in the family (shown on the parent's Today too).
  const kids = s.members.map((x) => ({ x, n: vaccinesDue(x, today).length })).filter((k) => k.n);
  if (hidden) return null;
  const parts: string[] = kids.map((k) => tr("{name}: {n} vaccines due", { name: k.x.name, n: k.n }));
  if (emergencyGaps(member).length >= 2) parts.push(tr("add blood group and emergency contacts"));
  const due = checkupsDue(member, today).length;
  if (due) parts.push(tr("{n} check-ups due", { n: due }));
  const high = lifestyleRisks(s, member, today).risks.filter((r) => r.level === "high").length;
  if (high) parts.push(tr("{n} high health risks", { n: high }));
  if (!parts.length) return null;
  const later = () => {
    const d = new Date();
    // Vaccines can't wait two weeks: ask again in 3 days.
    d.setDate(d.getDate() + (kids.length ? 3 : 14));
    try {
      localStorage.setItem(`${KEY}:${member.id}`, localIso(d));
    } catch {}
    setHidden(true);
  };
  return (
    <div className="card health-nudge">
      <Link href={`/health?m=${kids.length && !kids.some((k) => k.x.id === member.id) ? `${kids[0].x.id}#vaccines` : member.id}`}>
        <span aria-hidden>🩺</span>
        <span>
          <b>{tr("{name}'s health file", { name: member.name })}</b>
          <small>{parts.join(" · ")}</small>
        </span>
        <span aria-hidden>›</span>
      </Link>
      <button type="button" className="link-button" onClick={later}>
        {tr("Later")}
      </button>
    </div>
  );
}
