"use client";
// Family level, badges, leaderboard and each member's next milestone.
import { useMemo } from "react";
import Link from "next/link";
import { badges, familyStats, levelFor, localIso, memberStats, milestones, LEVEL_TITLES, xpForLevel } from "@/lib/family";
import { useFamily, useHydrated } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";
import { locale, t as tr, useLang } from "@/lib/i18n";
import Avatar from "./Avatar";
import { ShareButton } from "./ShareSheet";
import { mainMember } from "@/lib/family";

/** Where to go to earn each badge. */
const BADGE_HREF: Record<string, string> = {
  "first-step": "/today", profile: "/today", squad: "/family?new=1", "streak-3": "/today", "streak-7": "/today", "streak-30": "/today",
  hydration: "/today?task=water", perfect: "/today", "perfect-10": "/today", "family-day": "/today", century: "/today", "kg-1": "/family",
  "level-5": "/today", challenge: "/challenges", "all-set": "/settings", share: "/report",
};

export default function RewardsApp() {
  useLang();
  const hydrated = useHydrated();
  const s = useFamily();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const year = Number(today.slice(0, 4));
  if (!hydrated) return <div className="skeleton" aria-busy="true" />;

  const fam = familyStats(s, today);
  const lvl = levelFor(fam.xp);
  const bs = badges(s, today);
  const earned = bs.filter((b) => b.earned).length;
  const me = mainMember(s)?.name;
  const ranked = s.members.map((m, i) => ({ m, xp: fam.memberXps[i], st: memberStats(s, m, today) })).sort((a, b) => b.xp - a.xp);

  return (
    <div className="rewards">
      <section className="level-hero">
        <div className="level-medal">
          <Icon3D name="medalplain" size={112} />
          <b>{lvl.level}</b>
        </div>
        <div>
          <p className="eyebrow">{s.members.length > 1 ? tr("Family level") : tr("Your level")}</p>
          <h1>{tr(lvl.title)}</h1>
          <p>
            {fam.xp.toLocaleString(locale())} XP · {tr("{n} XP to level {l}", { n: lvl.next - fam.xp, l: lvl.level + 1 })}
            {lvl.level < LEVEL_TITLES.length ? ` (${tr(LEVEL_TITLES[lvl.level])})` : ""}
          </p>
          <div className="bar light">
            <div style={{ width: `${(lvl.xpInto / lvl.xpSpan) * 100}%` }} />
          </div>
          <div className="hero-stats">
            <span>
              <Icon3D name="flame" size={22} /> {s.members.length > 1 ? tr("{n}-day family streak", { n: fam.streak }) : tr("{n}-day streak", { n: fam.streak })}
            </span>
            <span>
              <Icon3D name="medal" size={22} /> {tr("{a}/{b} badges", { a: earned, b: bs.length })}
            </span>
          </div>
          {s.members.length > 0 && (
            <ShareButton
              className="btn btn-sm"
              label={tr("Share my level")}
              spec={{ kind: "level", n: lvl.level, title: `${tr("Level {n}", { n: lvl.level })} · ${tr(lvl.title)}`, sub: tr("{n}-day streak", { n: fam.streak }), emoji: "⭐", by: me }}
              text={tr("I reached level {n} on Fitly ⭐ Build healthy habits with your family, free:", { n: lvl.level })}
            />
          )}
        </div>
      </section>

      {s.members.length === 0 && (
        <p className="notice">
          {tr("Create a profile on the Today screen to start earning XP.")} <Link href="/today">{tr("Open Today")}</Link>
        </p>
      )}

      <section className="section-tight">
        <h2>{tr("Badges")}</h2>
        <div className="badge-grid">
          {bs.map((b) => (
            <div key={b.id} className={`badge${b.earned ? " is-earned" : ""}`} title={tr(b.detail)}>
              <Icon3D name={b.icon} size={56} muted={!b.earned} />
              <b>{tr(b.title)}</b>
              <small>{tr(b.detail)}</small>
              {!b.earned && (
                <div className="bar">
                  <div style={{ width: `${b.progress * 100}%` }} />
                </div>
              )}
              {!b.earned && BADGE_HREF[b.id] && (
                <Link href={BADGE_HREF[b.id]} className="badge-go">
                  {tr("How to earn it →")}
                </Link>
              )}
              {b.earned && b.id !== "share" && (
                <ShareButton
                  className="link-button"
                  spec={{ kind: "badge", badge: b.id, title: tr("I earned the “{badge}” badge", { badge: tr(b.title) }), sub: tr(b.detail), emoji: "🏅", icon: b.icon, by: me }}
                  text={tr("I earned the “{badge}” badge on Fitly 🏅 Join me, it's free:", { badge: tr(b.title) })}
                />
              )}
            </div>
          ))}
        </div>
      </section>

      {ranked.length > 0 && (
        <section className="section-tight">
          <h2>{ranked.length > 1 ? tr("Family leaderboard") : tr("Your progress")}</h2>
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
                      {xp.toLocaleString(locale())} XP · {tr("{n}-day streak", { n: st.streak })} · {tr("best {n}", { n: st.best })}
                    </small>
                    {nextM && (
                      <small className="next-m">
                        {tr("Next: {task}", { task: nextM.title })} ({Math.round(nextM.progress * 100)}%)
                      </small>
                    )}
                  </div>
                  <Link href={`/family?m=${m.id}`} aria-label={tr("{name}'s plan", { name: m.name })}>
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
            <b>{tr("This week's family report")}</b>
            <small>{tr("See progress and share it on WhatsApp")}</small>
          </span>
        </Link>
      )}

      <section className="section-tight how-xp">
        <h2>{tr("How to earn XP")}</h2>
        <ul>
          <li>
            <Icon3D name="coin" size={28} /> {tr("10 to 15 XP for every task you tick")}
          </li>
          <li>
            <Icon3D name="star" size={28} /> {tr("+20 XP when you finish every task in a day")}
          </li>
          <li>
            <Icon3D name="family" size={28} /> {tr("+30 XP when the whole family finishes the day")}
          </li>
          <li>
            <Icon3D name="trophy" size={28} /> {tr("20 to 300 XP for each milestone")}
          </li>
        </ul>
        <p className="muted small">
          {tr("Levels")}: {LEVEL_TITLES.slice(0, 6).map((t, i) => `${tr(t)} (${xpForLevel(i + 1)})`).join(" · ")} …
        </p>
      </section>
    </div>
  );
}
