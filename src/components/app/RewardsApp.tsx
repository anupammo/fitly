"use client";
// Family level, badges, leaderboard and each member's next milestone.
import { useMemo } from "react";
import Link from "next/link";
import { badges, familyStats, levelFor, localIso, memberStats, milestones, LEVEL_TITLES, xpForLevel } from "@/lib/family";
import { useFamily, useHydrated } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";
import Avatar from "./Avatar";

export default function RewardsApp() {
  const hydrated = useHydrated();
  const s = useFamily();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const year = Number(today.slice(0, 4));
  if (!hydrated) return <div className="skeleton" aria-busy="true" />;

  const fam = familyStats(s, today);
  const lvl = levelFor(fam.xp);
  const bs = badges(s, today);
  const earned = bs.filter((b) => b.earned).length;
  const ranked = s.members.map((m, i) => ({ m, xp: fam.memberXps[i], st: memberStats(s, m, today) })).sort((a, b) => b.xp - a.xp);

  return (
    <div className="rewards">
      <section className="level-hero">
        <div className="level-medal">
          <Icon3D name="medalplain" size={112} />
          <b>{lvl.level}</b>
        </div>
        <div>
          <p className="eyebrow">{s.members.length > 1 ? "Family level" : "Your level"}</p>
          <h1>{lvl.title}</h1>
          <p>
            {fam.xp.toLocaleString("en-IN")} XP · {lvl.next - fam.xp} XP to level {lvl.level + 1}
            {lvl.level < LEVEL_TITLES.length ? ` (${LEVEL_TITLES[lvl.level]})` : ""}
          </p>
          <div className="bar light">
            <div style={{ width: `${(lvl.xpInto / lvl.xpSpan) * 100}%` }} />
          </div>
          <div className="hero-stats">
            <span>
              <Icon3D name="flame" size={22} /> {s.members.length > 1 ? `${fam.streak}-day family streak` : `${fam.streak}-day streak`}
            </span>
            <span>
              <Icon3D name="medal" size={22} /> {earned}/{bs.length} badges
            </span>
          </div>
        </div>
      </section>

      {s.members.length === 0 && (
        <p className="notice">
          Create a profile on the <Link href="/today">Today</Link> screen to start earning XP.
        </p>
      )}

      <section className="section-tight">
        <h2>Badges</h2>
        <div className="badge-grid">
          {bs.map((b) => (
            <div key={b.id} className={`badge${b.earned ? " is-earned" : ""}`} title={b.detail}>
              <Icon3D name={b.icon} size={56} muted={!b.earned} />
              <b>{b.title}</b>
              <small>{b.detail}</small>
              {!b.earned && (
                <div className="bar">
                  <div style={{ width: `${b.progress * 100}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {ranked.length > 0 && (
        <section className="section-tight">
          <h2>{ranked.length > 1 ? "Family leaderboard" : "Your progress"}</h2>
          <ol className="leaderboard">
            {ranked.map(({ m, xp, st }, i) => {
              const nextM = milestones(s, m, today).find((x) => !x.done);
              return (
                <li key={m.id}>
                  <span className={`rank rank-${i + 1}`}>{i + 1}</span>
                  <Avatar member={m} year={year} size={44} />
                  <div className="lb-text">
                    <b>{m.name}</b>
                    <small>
                      {xp.toLocaleString("en-IN")} XP · {st.streak}-day streak · best {st.best}
                    </small>
                    {nextM && (
                      <small className="next-m">
                        Next: {nextM.title} ({Math.round(nextM.progress * 100)}%)
                      </small>
                    )}
                  </div>
                  <Link href={`/family?m=${m.id}`} aria-label={`${m.name}'s plan`}>
                    ›
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {s.members.length > 0 && (
        <Link href="/report" className="quick report-link">
          <Icon3D name="calendar" size={36} />
          <span>
            <b>This week&apos;s family report</b>
            <small>See progress and share it on WhatsApp</small>
          </span>
        </Link>
      )}

      <section className="section-tight how-xp">
        <h2>How to earn XP</h2>
        <ul>
          <li>
            <Icon3D name="coin" size={28} /> 10 to 15 XP for every task you tick
          </li>
          <li>
            <Icon3D name="star" size={28} /> +20 XP when you finish every task in a day
          </li>
          <li>
            <Icon3D name="family" size={28} /> +30 XP when the whole family finishes the day
          </li>
          <li>
            <Icon3D name="trophy" size={28} /> 20 to 300 XP for each milestone
          </li>
        </ul>
        <p className="muted small">
          Levels: {LEVEL_TITLES.slice(0, 6).map((t, i) => `${t} (${xpForLevel(i + 1)})`).join(" · ")} …
        </p>
      </section>
    </div>
  );
}
