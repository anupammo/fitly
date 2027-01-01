"use client";
// Family challenges: pick a 7-day goal, watch everyone's days fill in from the daily checklist,
// and share the result. ChallengeCard is the compact version on Today.
import Link from "next/link";
import { useMemo } from "react";
import { fx, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import { localIso, mainMember } from "@/lib/family";
import { activeChallenge, CHALLENGE_XP, CHALLENGES, challengeProgress, startChallenge, stopChallenge, WIN_SHARE, type Challenge, type ChallengeKind } from "@/lib/challenges";
import { useSync } from "@/lib/sync";
import Icon3D from "@/components/Icon3D";
import Avatar from "./Avatar";
import { ShareButton } from "./ShareSheet";

function Board({ c, today, full }: { c: Challenge; today: string; full: boolean }) {
  const s = useFamily();
  const p = challengeProgress(s, c, today);
  if (!p) return null;
  const year = Number(today.slice(0, 4));
  const pct = Math.round(p.pct * 100);
  const me = mainMember(s);
  return (
    <div className="ch-board">
      <div className="ch-head">
        <Icon3D name={p.tpl.icon} size={full ? 56 : 44} />
        <span>
          <b>{tr(p.tpl.title)}</b>
          <small className="muted">
            {p.over ? tr("Finished") : tr("Day {d} of {n} · {l} left", { d: p.day, n: c.days, l: p.daysLeft })} · {tr(p.tpl.detail)}
          </small>
        </span>
      </div>
      <div className="ch-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={tr("Family progress")}>
        <span style={{ width: `${Math.min(100, pct)}%` }} />
        <i style={{ left: `${WIN_SHARE * 100}%` }} title={tr("Goal")} />
      </div>
      <p className="small">
        {tr("{done} of {goal} member-days · goal {g}%", { done: p.done, goal: p.goal, g: Math.round(WIN_SHARE * 100) })}
        {p.won && <b className="ch-won"> · {tr("Goal reached! +{xp} XP", { xp: CHALLENGE_XP })}</b>}
      </p>
      {full && (
        <ul className="ch-members">
          {p.members.map(({ m, days, done }) => (
            <li key={m.id}>
              <Avatar member={m} size={30} year={year} />
              <span className="ch-name">{m.name}</span>
              <span className="ch-days" aria-label={tr("{n} days done", { n: done })}>
                {days.map((d, i) => (
                  <i key={i} className={d === true ? "yes" : d === false && (p.over || i < p.day - 1) ? "no" : "later"} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
      {p.won && (
        <ShareButton
          className="btn btn-sm"
          spec={{ kind: "challenge", n: pct, title: tr("We finished the {name}", { name: tr(p.tpl.title) }), sub: tr(p.tpl.detail), emoji: "🚀", challenge: c.kind, by: me?.name, icon: p.tpl.icon }}
          text={tr("Our family finished the {name} on Fitly! Join us:", { name: tr(p.tpl.title) })}
        />
      )}
    </div>
  );
}

/** Compact card on Today: the running challenge, or an invitation to start one. */
export function ChallengeCard() {
  useLang();
  const s = useFamily();
  const today = localIso();
  const c = activeChallenge(s, today);
  if (s.members.length === 0) return null;
  if (!c)
    return (
      <Link href="/challenges" className="card card-icon ch-invite">
        <Icon3D name="rocket" size={40} />
        <span>
          <h3>{tr("Start a family challenge")}</h3>
          <p>{tr("A 7-day goal for everyone. Win {xp} XP together.", { xp: CHALLENGE_XP })}</p>
        </span>
      </Link>
    );
  return (
    <div className="card ch-card">
      <Board c={c} today={today} full={false} />
      <Link href="/challenges" className="ch-more">
        {tr("See everyone's days")} ›
      </Link>
    </div>
  );
}

export default function ChallengeApp() {
  useLang();
  const s = useFamily();
  const hydrated = useHydrated();
  const sync = useSync();
  const today = localIso();
  const active = activeChallenge(s, today);
  const past = useMemo(() => (s.challenges ?? []).filter((c) => c.id !== active?.id).slice().reverse(), [s.challenges, active?.id]);
  if (!hydrated) return <div className="skeleton" aria-busy="true" />;

  const start = (kind: ChallengeKind) => {
    updateFamily((st) => startChallenge(st, kind, today));
    fx({ kind: "toast", text: tr("Challenge started. Everyone's ticks on Today count.") });
  };

  return (
    <div className="challenges">
      <header className="page-head">
        <div>
          <p className="eyebrow">{tr("Family")}</p>
          <h1>{tr("Family challenges")}</h1>
          <p className="lead">{tr("Pick a 7-day goal. Every tick on the daily checklist counts, for everyone in the family.")}</p>
        </div>
        <Icon3D name="rocket" size={72} />
      </header>

      {s.members.length === 0 ? (
        <Link href="/family?new=1" className="btn">
          {tr("Create your first profile")}
        </Link>
      ) : active ? (
        <section className="card">
          <Board c={active} today={today} full />
          <button
            type="button"
            className="link-button ch-stop"
            onClick={() => {
              if (confirm(tr("Stop this challenge? Progress so far is kept, but it won't count as won."))) updateFamily((st) => stopChallenge(st, active.id));
            }}
          >
            {tr("Stop challenge")}
          </button>
        </section>
      ) : (
        <section>
          <h2>{tr("Choose a challenge")}</h2>
          <div className="ch-pick">
            {CHALLENGES.map((c) => (
              <button key={c.kind} type="button" className="card card-icon" onClick={() => start(c.kind)}>
                <Icon3D name={c.icon} size={44} />
                <span>
                  <h3>{tr(c.title)}</h3>
                  <p>{tr(c.detail)}</p>
                </span>
              </button>
            ))}
          </div>
          {s.members.length > 1 && !sync.user && <p className="muted small">{tr("Tip: sign in so family members on other phones see the same challenge.")}</p>}
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2>{tr("Past challenges")}</h2>
          <div className="ch-past">
            {past.map((c) => (
              <div key={c.id} className="card">
                <Board c={c} today={today} full={false} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
