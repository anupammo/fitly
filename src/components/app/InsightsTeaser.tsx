"use client";
// A live preview of the insights dashboard for Home and Today: the last 7 days as mini bars and three
// headline numbers with their trend. The whole card opens /dashboard.
import Link from "next/link";
import { useId, useMemo } from "react";
import { addDays } from "@/lib/calculators";
import { daySeries, delta, summarize } from "@/lib/analytics";
import type { Member } from "@/lib/family";
import { useFamily } from "@/lib/useFamily";
import { useSync } from "@/lib/sync";
import { locale, t as tr, useLang } from "@/lib/i18n";

const num = (n: number, d = 0) => n.toLocaleString(locale(), { maximumFractionDigits: d });
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { weekday: "narrow" });

function Trend({ d, unit = "" }: { d: number | null; unit?: string }) {
  if (d === null || Math.abs(d) < 1e-9) return null;
  const up = d > 0;
  return (
    <small className={`it-trend ${up ? "is-up" : "is-down"}`}>
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      <span className="sr-only">{up ? tr("up") : tr("down")}</span> {num(Math.abs(d), unit === "h" ? 1 : 0)}
      {unit}
    </small>
  );
}

export default function InsightsTeaser({ member, today, className = "" }: { member: Member; today: string; className?: string }) {
  useLang();
  const s = useFamily();
  const sync = useSync();
  const cta = useId();
  const x = useMemo(() => {
    const pts = daySeries(s, member, today, 7);
    return { pts, now: summarize(pts), prev: summarize(daySeries(s, member, addDays(today, -7), 7)) };
  }, [s, member, today]);
  const { pts, now, prev } = x;
  const signedIn = !!sync.user;
  const tasks = now.tasksPct === null ? null : Math.round(now.tasksPct * 100);
  const prevTasks = prev.tasksPct === null ? null : Math.round(prev.tasksPct * 100);

  return (
    <Link href="/dashboard" className={`card insights-teaser ${className}`} aria-describedby={cta}>
      <span className="it-head">
        <span className="it-icon" aria-hidden>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
          </svg>
        </span>
        <span className="it-title">
          <b>{tr("Your insights")}</b>
          <small>{tr("{name} · last 7 days", { name: member.name })}</small>
        </span>
        <span className="it-arrow" aria-hidden>
          →
        </span>
      </span>

      <span className="it-body">
        <span className="it-bars" aria-hidden>
          {pts.map((p) => (
            <span key={p.date} className="it-col">
              <span className="it-bar">
                <i className={p.done ? "" : "is-empty"} style={{ height: `${p.done ? Math.max(8, (p.pct ?? 0) * 100) : 8}%` }} />
              </span>
              <small>{day(p.date)}</small>
            </span>
          ))}
        </span>
        <span className="it-stats">
          <span>
            <small>{tr("Tasks")}</small>
            <b>{tasks === null ? "—" : `${tasks}%`}</b>
            <Trend d={delta(tasks, prevTasks)} unit="%" />
          </span>
          <span>
            <small>{tr("Steps")}</small>
            <b>{now.steps === null ? "—" : now.steps >= 1000 ? `${num(now.steps / 1000, 1)}k` : num(now.steps)}</b>
            <Trend d={delta(now.steps, prev.steps)} />
          </span>
          <span>
            <small>{tr("Sleep")}</small>
            <b>{now.sleep === null ? "—" : `${num(now.sleep, 1)} h`}</b>
            <Trend d={delta(now.sleep, prev.sleep)} unit="h" />
          </span>
        </span>
      </span>

      <span id={cta} className="it-cta">
        {signedIn ? tr("Open your dashboard: trends over 7, 30 and 90 days") : tr("Sign in to open your full dashboard with 30 and 90-day trends")}
      </span>
    </Link>
  );
}
