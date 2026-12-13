"use client";
// Weekly family report: a card per member with this week vs last week, shareable on WhatsApp.
import { useMemo, useState } from "react";
import { waterProgress } from "@/lib/water";
import Link from "next/link";
import { localIso, mainMember, reportText, weeklyReport } from "@/lib/family";
import { countShare } from "@/lib/share";
import { ShareButton } from "./ShareSheet";
import { useFamily, useHydrated } from "@/lib/useFamily";
import { SITE } from "@/lib/site";
import Icon3D from "@/components/Icon3D";
import Avatar from "./Avatar";
import Mascot from "./Mascot";
import { locale, t as tr, useLang } from "@/lib/i18n";

const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short" });

export default function ReportApp() {
  useLang();
  const hydrated = useHydrated();
  const s = useFamily();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const [copied, setCopied] = useState(false);
  if (!hydrated) return <div className="skeleton" aria-busy="true" />;
  if (!s.members.length)
    return (
      <p className="notice">
        {tr("Create a profile on the Today screen first. Your weekly report appears here.")} <Link href="/today">{tr("Open Today")}</Link>
      </p>
    );

  const year = Number(today.slice(0, 4));
  const r = weeklyReport(s, today);
  const text = reportText(r, `${SITE.url}/?ref=report`)
    .split("\n")
    .map((line) => tr(line))
    .join("\n");
  const pct = Math.round(r.pct * 100);

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: tr("Our Fitly week"), text });
        countShare();
        return;
      }
    } catch {
      return; // the user closed the share sheet
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    countShare();
  };

  return (
    <div className="report-week">
      <section className="week-hero">
        <Mascot mood={pct >= 70 ? "proud" : pct >= 30 ? "cheer" : "wave"} size={96} />
        <div>
          <p className="eyebrow">
            {tr("Weekly report")} · {fmt(r.from)} – {fmt(r.to)}
          </p>
          <h1>{pct >= 70 ? tr("A brilliant week!") : pct >= 30 ? tr("A good week. Keep it up!") : tr("A fresh start this week")}</h1>
          <div className="week-kpis">
            <span>
              <b>{pct}%</b> {tr("of tasks")}
            </span>
            <span>
              <b>{r.xp.toLocaleString(locale())}</b> XP
            </span>
            {r.star && r.members.length > 1 && (
              <span>
                <b>{r.star.m.name}</b> {tr("star of the week")}
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="week-grid">
        {r.members.map((x) => {
          const delta = Math.round((x.pct - x.prevPct) * 100);
          return (
            <article key={x.m.id} className="week-card">
              <header>
                <Avatar member={x.m} year={year} size={44} />
                <div>
                  <b>{x.m.name}</b>
                  <small className={delta > 0 ? "up" : delta < 0 ? "down" : undefined}>
                    {Math.round(x.pct * 100)}% {tr("of tasks")}{" "}
                    {delta !== 0 && x.prevPct > 0 ? `(${tr("{d} vs last week", { d: `${delta > 0 ? "+" : ""}${delta}` })})` : ""}
                  </small>
                </div>
              </header>
              <div className="week-days" aria-label={tr("Active {n} of 7 days", { n: x.activeDays })}>
                {Array.from({ length: 7 }, (_, i) => (
                  <i key={i} className={i < x.activeDays ? "on" : undefined} />
                ))}
                <span>{tr("{n}/7 active days", { n: x.activeDays })}</span>
              </div>
              <ul>
                <li>
                  <Icon3D name="water" size={22} /> {tr("{a} of {b} glasses a day", { a: x.waterAvg, b: x.waterTarget })} <span className="muted">({waterProgress(x.waterAvg, x.waterTarget)})</span>
                </li>
                <li>
                  <Icon3D name="coin" size={22} /> {tr("{n} XP this week", { n: x.xp })}
                </li>
                {x.best && (
                  <li>
                    <Icon3D name="star" size={22} /> {tr("Best: {task}", { task: x.best.title })} ({Math.round(x.best.rate * 100)}%)
                  </li>
                )}
                {x.weakest && (
                  <li>
                    <Icon3D name="target" size={22} /> {tr("Next focus: {task}", { task: x.weakest.title })}
                  </li>
                )}
              </ul>
              <Link href={`/family?m=${x.m.id}`} className="week-go">
                {tr("See {name}'s plan →", { name: x.m.name })}
              </Link>
            </article>
          );
        })}
      </div>

      <div className="btn-row">
        <button className="btn btn-lg whatsapp" onClick={share}>
          {tr("Share on WhatsApp")}
        </button>
        <button
          className="btn ghost btn-lg"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
        >
          {copied ? tr("Copied!") : tr("Copy text")}
        </button>
        <ShareButton
          className="btn ghost btn-lg"
          label={tr("Share as image")}
          spec={{ kind: "week", n: pct, title: tr("Our family hit {n}% of health goals this week", { n: pct }), sub: `${r.xp} XP`, emoji: "📊", by: mainMember(s)?.name }}
          text={tr("Our family hit {n}% of our health goals this week on Fitly 📊 Try it free:", { n: pct })}
        />
      </div>
      <p className="muted small">{tr("The shared text has names and percentages only, never weights or health conditions.")}</p>
    </div>
  );
}
