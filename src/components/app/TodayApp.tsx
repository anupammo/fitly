"use client";
// The daily home screen: member switcher, rings, checklist with rewards, family board.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { addDays } from "@/lib/calculators";
import {
  analyze, blankMember, coachLine, dayProgress, familyDay, familyStats, isDone, levelFor, localIso, memberStats, nextReminder,
  type Member, type Task,
} from "@/lib/family";
import { fx, getFamily, haptic, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";
import Avatar from "./Avatar";
import Rings, { ProgressRing } from "./Rings";
import Mascot, { CoachBubble } from "./Mascot";
import MemberForm from "./MemberForm";

function greeting(h: number) {
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function TodayApp() {
  const hydrated = useHydrated();
  const s = useFamily();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const year = Number(today.slice(0, 4));
  const [adding, setAdding] = useState(false);
  const [pop, setPop] = useState<string | null>(null);
  const handledAdd = useRef(false);

  // Home-screen shortcut "Water +1": /today?add=water adds a glass for the selected member.
  useEffect(() => {
    if (!hydrated || handledAdd.current) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("add") !== "water") return;
    handledAdd.current = true;
    window.history.replaceState(null, "", "/today");
    const st = getFamily();
    const m = st.members.find((x) => x.id === st.activeId) ?? st.members[0];
    if (!m) return;
    const d = localIso();
    const v = (st.logs[d]?.[m.id]?.water ?? 0) + 1;
    updateFamily((x) => ({ ...x, logs: { ...x.logs, [d]: { ...x.logs[d], [m.id]: { ...x.logs[d]?.[m.id], water: v } } } }));
    fx({ kind: "toast", text: `Added a glass of water for ${m.name} (${v} today)` });
  }, [hydrated]);

  if (!hydrated) return <div className="skeleton" aria-busy="true" />;

  if (adding)
    return (
      <MemberForm
        initial={blankMember(s.members.length ? "spouse" : "self", today, s.members.length)}
        year={year}
        isNew
        onCancel={() => setAdding(false)}
        onSave={(m) => {
          updateFamily((st) => ({ ...st, members: [...st.members, m], activeId: m.id }));
          setAdding(false);
          fx({ kind: "confetti" });
          fx({ kind: "toast", text: `${m.name}'s plan is ready. Tick a task to earn your first XP!` });
        }}
      />
    );
  if (s.members.length === 0) return <Welcome onStart={() => setAdding(true)} />;

  const active: Member = s.members.find((m) => m.id === s.activeId) ?? s.members[0];
  const p = dayProgress(active, s.logs[today], today);
  const fam = familyStats(s, today);
  const lvl = levelFor(fam.xp);
  const stats = memberStats(s, active, today);
  const scope = analyze(s, active, today);
  const fd = familyDay(s, today);
  const water = p.tasks.find((t) => t.id === "water")!;
  const move = p.tasks.find((t) => t.id === "steps" || t.id === "play");
  const next = nextReminder(s.reminders, new Date());
  const tip = scope.focus[0] ?? scope.care[0];
  const coach = coachLine(active, p.pct, stats.streak, new Date().getHours(), Math.max(0, water.target - (p.values.water ?? 0)));
  const freezeUsed = stats.frozen.find((d) => d >= addDays(today, -6));

  const setValue = (task: Task, value: number) => {
    const before = getFamily();
    const lvlBefore = levelFor(familyStats(before, today).xp).level;
    const wasDone = isDone(task, before.logs[today]?.[active.id]?.[task.id]);
    const famBefore = familyDay(before, today).allPerfect;
    updateFamily((st) => ({
      ...st,
      logs: { ...st.logs, [today]: { ...st.logs[today], [active.id]: { ...st.logs[today]?.[active.id], [task.id]: Math.max(0, value) } } },
    }));
    const after = getFamily();
    const nowDone = isDone(task, value);
    haptic(nowDone && !wasDone ? [15, 30, 15] : 8);
    if (nowDone && !wasDone) {
      setPop(task.id);
      window.setTimeout(() => setPop(null), 500);
      fx({ kind: "xp", amount: task.xp, label: task.title.split(" ").slice(0, 3).join(" ") });
      const dp = dayProgress(active, after.logs[today], today);
      if (dp.done === dp.total) {
        fx({ kind: "confetti" });
        fx({ kind: "xp", amount: 20, label: "Perfect day bonus" });
      }
      const fdAfter = familyDay(after, today);
      if (after.members.length > 1 && fdAfter.allPerfect && !famBefore) fx({ kind: "toast", text: "The whole family finished today! +30 XP family bonus" });
    }
    const lvlAfter = levelFor(familyStats(after, today).xp);
    if (lvlAfter.level > lvlBefore) fx({ kind: "levelup", level: lvlAfter.level, title: lvlAfter.title });
  };

  return (
    <div className="today">
      <header className="today-head">
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1>
            {greeting(new Date().getHours())}, {active.name}
          </h1>
        </div>
        <div className="head-chips">
          <Link href="/rewards" className="chip-stat" aria-label={`Streak ${stats.streak} days`}>
            <Icon3D name="flame" size={22} /> {stats.streak}
          </Link>
          <Link href="/rewards" className="chip-stat" aria-label={`Level ${lvl.level}`}>
            <Icon3D name="star" size={22} /> {lvl.level}
          </Link>
        </div>
      </header>

      <div className="member-strip" role="tablist" aria-label="Family members">
        {s.members.map((m) => {
          const mp = dayProgress(m, s.logs[today], today);
          const on = m.id === active.id;
          return (
            <button
              key={m.id}
              role="tab"
              aria-selected={on}
              className={on ? "is-active" : undefined}
              onClick={() => {
                haptic(6);
                updateFamily((st) => ({ ...st, activeId: m.id }));
              }}
            >
              <ProgressRing value={mp.pct} size={62} stroke={4}>
                <Avatar member={m} year={year} size={50} />
              </ProgressRing>
              <span>{m.name}</span>
            </button>
          );
        })}
        {s.members.length < 8 && (
          <Link href="/family?new=1" className="member-add" aria-label="Add a family member">
            <span>+</span>
            <span>Add</span>
          </Link>
        )}
      </div>

      <CoachBubble mood={coach.mood} text={coach.text} />
      {freezeUsed && (
        <p className="freeze-note">
          <span aria-hidden>❄️</span> Streak freeze used on {new Date(`${freezeUsed}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long" })}. Your streak is safe; the next freeze is ready in a week.
        </p>
      )}

      <section className="hero-card">
        <Rings
          size={156}
          rings={[
            { value: p.pct, from: "#4ade80", to: "#0f9d6b", label: "Tasks" },
            { value: Math.min(1, (p.values.water ?? 0) / water.target), from: "#7dd3fc", to: "#2563eb", label: "Water" },
            { value: move && isDone(move, p.values[move.id]) ? 1 : 0, from: "#fdba74", to: "#f0642a", label: "Move" },
          ]}
        >
          <b>{Math.round(p.pct * 100)}%</b>
          <small>today</small>
        </Rings>
        <ul className="ring-legend">
          <li>
            <i style={{ background: "#0f9d6b" }} />
            <span>Tasks</span>
            <b>
              {p.done}/{p.total}
            </b>
          </li>
          <li>
            <i style={{ background: "#2563eb" }} />
            <span>Water</span>
            <b>
              {p.values.water ?? 0}/{water.target}
            </b>
          </li>
          <li>
            <i style={{ background: "#f0642a" }} />
            <span>Move</span>
            <b>{move && isDone(move, p.values[move.id]) ? "Done" : "To do"}</b>
          </li>
        </ul>
        <div className="level-bar">
          <div className="level-row">
            <span>
              Level {lvl.level} · {lvl.title}
            </span>
            <span>
              {lvl.xpInto}/{lvl.xpSpan} XP
            </span>
          </div>
          <div className="bar">
            <div style={{ width: `${(lvl.xpInto / lvl.xpSpan) * 100}%` }} />
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="section-head">
          <h2>{active.name}&apos;s checklist</h2>
          <span className="muted small">
            {p.done === p.total ? "All done. Brilliant!" : `${p.total - p.done} to go`}
          </span>
        </div>
        <ul className="checklist">
          {p.tasks.map((t) => {
            const v = p.values[t.id] ?? 0;
            const done = isDone(t, v);
            return (
              <li key={t.id} className={`task${done ? " is-done" : ""}${pop === t.id ? " is-pop" : ""}`}>
                <Icon3D name={t.icon} size={44} />
                <div className="task-text">
                  <b>{t.title}</b>
                  <span>{t.target > 1 ? `${v} of ${t.target} ${t.unit}` : t.detail}</span>
                  {t.target > 1 && (
                    <span className="dots" aria-hidden>
                      {Array.from({ length: t.target }, (_, i) => (
                        <i key={i} className={i < v ? "on" : undefined} />
                      ))}
                    </span>
                  )}
                </div>
                {t.target > 1 ? (
                  <div className="stepper">
                    <button type="button" aria-label={`Remove one from ${t.title}`} onClick={() => setValue(t, v - 1)} disabled={v === 0}>
                      −
                    </button>
                    <button type="button" className="plus" aria-label={`Add one to ${t.title}`} onClick={() => setValue(t, v + 1)}>
                      +
                    </button>
                  </div>
                ) : (
                  <button type="button" className="tick" role="checkbox" aria-checked={done} aria-label={t.title} onClick={() => setValue(t, done ? 0 : 1)}>
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
                      <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
                <span className="task-xp">+{t.xp}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {tip && (
        <section className="tip-card">
          <Icon3D name={tip.icon} size={48} />
          <div>
            <p className="eyebrow">Focus for {active.name}</p>
            <h3>{tip.title}</h3>
            <p>{tip.steps[0]}</p>
            <Link href={`/family?m=${active.id}`}>See the full plan →</Link>
          </div>
        </section>
      )}

      {s.members.length > 1 && (
        <section className="section-tight">
          <div className="section-head">
            <h2>Family board</h2>
            <span className="muted small">
              <Icon3D name="flame" size={16} /> {fam.streak}-day family streak
            </span>
          </div>
          <ul className="board">
            {fd.per
              .slice()
              .sort((a, b) => b.pct - a.pct)
              .map(({ m, done, total, pct }) => (
                <li key={m.id}>
                  <Avatar member={m} year={year} size={36} />
                  <span className="board-name">{m.name}</span>
                  <div className="bar">
                    <div style={{ width: `${pct * 100}%` }} />
                  </div>
                  <b>
                    {done}/{total}
                  </b>
                </li>
              ))}
          </ul>
          <p className="muted small">When everyone finishes the day, the family earns a +30 XP bonus.</p>
        </section>
      )}

      <section className="quick-grid">
        <Link href="/reminders" className="quick">
          <Icon3D name="bell" size={36} />
          <span>
            <b>Reminders</b>
            <small>{next ? `Next ${next.time}: ${next.label}` : "Set up daily nudges"}</small>
          </span>
        </Link>
        <Link href={`/family?m=${active.id}`} className="quick">
          <Icon3D name="heart" size={36} />
          <span>
            <b>Health scope</b>
            <small>Score {scope.score}/100</small>
          </span>
        </Link>
        <Link href="/tracker" className="quick">
          <Icon3D name="bowl" size={36} />
          <span>
            <b>Food log</b>
            <small>Calories and protein</small>
          </span>
        </Link>
        <Link href="/report" className="quick">
          <Icon3D name="calendar" size={36} />
          <span>
            <b>Weekly report</b>
            <small>Share the family&apos;s week</small>
          </span>
        </Link>
      </section>
      <button type="button" className="link-button add-more" onClick={() => setAdding(true)} hidden={s.members.length >= 8}>
        + Add another family member
      </button>
    </div>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <div className="welcome">
      <div className="welcome-art" aria-hidden>
        <div className="orb" />
        <span className="float-a welcome-mascot">
          <Mascot mood="wave" size={150} />
        </span>
        <Icon3D name="water" size={56} className="float-b" />
        <Icon3D name="flame" size={52} className="float-c" />
        <Icon3D name="trophy" size={60} className="float-d" />
        <Icon3D name="heart" size={48} className="float-e" />
      </div>
      <h1>Your family&apos;s daily health game</h1>
      <p className="lead">
        Create a profile for yourself and your family. Fitly builds a health score, a daily checklist and step-by-step milestones for
        each person, and rewards every habit with XP and badges.
      </p>
      <ul className="welcome-points">
        <li>
          <Icon3D name="heart" size={32} /> Health scope and tips for every member
        </li>
        <li>
          <Icon3D name="calendar" size={32} /> A daily checklist made for their age and goals
        </li>
        <li>
          <Icon3D name="medal" size={32} /> XP, levels, streaks and badges
        </li>
        <li>
          <Icon3D name="bell" size={32} /> Reminders for water, walks and medicines
        </li>
      </ul>
      <button className="btn btn-lg" onClick={onStart}>
        Create my profile
      </button>
      <p className="muted small">Free. No sign-up. Your data stays on this phone.</p>
    </div>
  );
}
