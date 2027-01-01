"use client";
// The daily home screen: member switcher, rings, checklist with rewards, family board.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { addDays } from "@/lib/calculators";
import {
  analyze, applyNudgeLevel, blankMember, defaultNudge, coachLine, dayPhase, GREETING, mainMember, SPORTS, retimeReminders, dayProgress, familyDay, familyStats, isDone, levelFor, localIso, memberStats, nextReminder,
  type Member, type Task,
  isBaby,
} from "@/lib/family";
import { fx, getFamily, haptic, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";
import { waterProgress, waterVolume } from "@/lib/water";
import { locale, t as tr, useLang } from "@/lib/i18n";
import Avatar from "./Avatar";
import { ChallengeCard } from "./ChallengeApp";
import Rings, { ProgressRing } from "./Rings";
import Mascot, { CoachBubble } from "./Mascot";
import MemberForm from "./MemberForm";
import LangToggle from "./LangToggle";
import EngageCards from "./EngageCards";
import { ShareButton } from "./ShareSheet";
import WhoAmICard from "./WhoAmICard";
import TaskSheet from "./TaskSheet";
import MealLog from "./MealLog";
import PendingLogs from "./PendingLogs";
import HealthNudge from "./HealthNudge";
import WellbeingCard from "./WellbeingCard";
import { nowTime, recordMeal } from "@/lib/mealCheck";
import { TODAY_DAYS } from "@/lib/pending";
import Tour from "./Tour";
import ProfileBar, { pickMe } from "./ProfileBar";
import { useSync } from "@/lib/sync";
import MorningSleep from "./MorningSleep";
import DayPlan from "./DayPlan";
import MedsCard from "./MedsCard";
import TeaCard from "./TeaCard";
import StepsCard from "./StepsCard";
import InsightsTeaser from "./InsightsTeaser";
import RestCard from "./RestCard";
import NutritionCard from "./NutritionCard";
import SyncNudge from "./SyncNudge";
import { dayOfUse, FULL_KEY, shows } from "@/lib/firstWeek";
import { markDose, parseDoseReminder, doseId, dosesToday } from "@/lib/dayplan";

/** What tapping a checklist card offers. */
const TASK_MORE: Record<string, string> = {
  water: "Drinks that count",
  fruitveg: "Pick fruits and vegetables",
  protein: "Pick protein foods",
  nosugar: "Healthy swaps",
  steps: "Log a walk or sport",
  play: "Log games and play",
  workout: "Log your workout",
  stretch: "Log yoga or stretching",
  balance: "How to do it",
};


export default function TodayApp() {
  useLang();
  const hydrated = useHydrated();
  const sync = useSync();
  const s = useFamily();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const [full, setFull] = useState(true);
  useEffect(() => {
    try {
      setFull(localStorage.getItem(FULL_KEY) === "1");
    } catch {}
  }, []);
  const showAll = () => {
    try {
      localStorage.setItem(FULL_KEY, "1");
    } catch {}
    setFull(true);
  };
  const year = Number(today.slice(0, 4));
  const [adding, setAdding] = useState(false);
  const [pop, setPop] = useState<string | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const handledAdd = useRef(false);

  useEffect(() => {
    const open = (e: Event) => {
      const want = (e as CustomEvent<string>).detail;
      const st = getFamily();
      const me = st.members.find((x) => x.id === st.activeId) ?? st.members[0];
      if (!me) return;
      const ids = dayProgress(me, st.logs[localIso()], localIso()).tasks.map((x) => x.id);
      const id = ids.includes(want) ? want : want === "steps" ? ids.find((x) => ["play", "workout", "stretch"].includes(x)) : undefined;
      if (id) setSheet(id);
    };
    window.addEventListener("fitly:open-task", open);
    return () => window.removeEventListener("fitly:open-task", open);
  }, []);

  // Home-screen shortcut "Water +1": /today?add=water adds a glass for the selected member.
  useEffect(() => {
    if (!hydrated || handledAdd.current) return;
    const url = new URL(window.location.href);
    const want = url.searchParams.get("task");
    if (want) {
      handledAdd.current = true;
      window.history.replaceState(null, "", "/today");
      // Warnings and follow-up notifications open the task they are about.
      window.setTimeout(() => window.dispatchEvent(new CustomEvent("fitly:open-task", { detail: want })), 0);
      return;
    }
    // Lunch and dinner notifications: /today?meal=lunch (show the question), with &ate=now
    // ("Ate just now ✅") or &ate=skip ("Skipped") answering it in one tap.
    const meal = url.searchParams.get("meal");
    if (meal === "lunch" || meal === "dinner") {
      handledAdd.current = true;
      window.history.replaceState(null, "", "/today");
      const ate = url.searchParams.get("ate");
      const st = getFamily();
      const who = mainMember(st);
      // The notification's own day: "Ate just now" from yesterday's notification would put the
      // wrong time on today, so it opens the list instead; "Skipped" is right for any day.
      const day = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("d") ?? "") ? url.searchParams.get("d")! : localIso();
      const fresh = day === localIso();
      if (who && ((ate === "now" && fresh) || ate === "skip")) {
        const value = ate === "skip" ? "skip" : nowTime();
        updateFamily((x) => recordMeal(x, day, who.id, meal, value));
        const time = new Date(`2000-01-01T${value}:00`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        fx({
          kind: "toast",
          text: value === "skip"
            ? tr(meal === "lunch" ? "Lunch marked as skipped" : "Dinner marked as skipped")
            : tr(meal === "lunch" ? "Lunch recorded at {time} ✅" : "Dinner recorded at {time} ✅", { time }),
        });
        return;
      }
      window.setTimeout(() => window.dispatchEvent(new CustomEvent("fitly:open-task", { detail: meal })), 300);
      return;
    }
    // Morning and evening reminders: /today?log=pending or /today?log=steps open the "To log" list.
    const log = url.searchParams.get("log");
    if (log === "pending" || log === "steps") {
      handledAdd.current = true;
      window.history.replaceState(null, "", "/today");
      window.setTimeout(() => window.dispatchEvent(new CustomEvent("fitly:open-task", { detail: log })), 300);
      return;
    }
    // "Taken ✅" on a medicine notification: /today?took=m-<medicine>-<HHMM>.
    const took = parseDoseReminder(url.searchParams.get("took") ?? "");
    if (took) {
      handledAdd.current = true;
      window.history.replaceState(null, "", "/today#meds");
      const st = getFamily();
      const who = st.members.find((x) => x.meds?.some((md) => md.id === took.medId));
      const med = who?.meds?.find((md) => md.id === took.medId);
      if (!who || !med) return;
      const d = localIso();
      updateFamily((x) => {
        const diary = markDose(x.diary, d, who.id, doseId(med.id, took.time), "taken");
        const m = x.members.find((y) => y.id === who.id) ?? who;
        const all = dosesToday(m, diary, d).every((y) => y.status === "taken");
        const hasTask = dayProgress(m, x.logs[d], d).tasks.some((tk) => tk.id === "meds");
        return { ...x, diary, logs: hasTask ? { ...x.logs, [d]: { ...x.logs[d], [who.id]: { ...x.logs[d]?.[who.id], meds: all ? 1 : 0 } } } : x.logs };
      });
      fx({ kind: "toast", text: tr("{med} taken ✅", { med: med.name }) });
      return;
    }
    if (url.searchParams.get("add") !== "water") return;
    handledAdd.current = true;
    window.history.replaceState(null, "", "/today");
    const st = getFamily();
    const m = st.members.find((x) => x.id === st.activeId) ?? st.members[0];
    if (!m) return;
    const d = localIso();
    const v = (st.logs[d]?.[m.id]?.water ?? 0) + 1;
    updateFamily((x) => ({ ...x, logs: { ...x.logs, [d]: { ...x.logs[d], [m.id]: { ...x.logs[d]?.[m.id], water: v } } } }));
    fx({ kind: "toast", text: tr("Added a glass of water for {name}: {n} today ({vol})", { name: m.name, n: v, vol: waterVolume(v) }) });
  }, [hydrated]);

  // Before the app starts, the server's HTML shows the welcome screen to new visitors and a
  // placeholder to families (the <head> script marks them with html[data-family]), so a first
  // visit paints real content at once instead of waiting for the JavaScript.
  if (!hydrated)
    return (
      <>
        <div className="skeleton for-returning" aria-busy="true" />
        <div className="for-new">
          <Welcome onStart={() => setAdding(true)} />
        </div>
      </>
    );

  if (adding)
    return (
      <MemberForm
        initial={blankMember(s.members.length ? "spouse" : "self", today, s.members.length)}
        year={year}
        isNew
        onCancel={() => setAdding(false)}
        onSave={(m) => {
          updateFamily((st) => {
            const members = [...st.members, m];
            // A brand-new family starts on the reminder level the owner chose in /admin.
            const first = st.members.length === 0;
            const level = first ? defaultNudge() : st.nudgeLevel;
            const base = first ? applyNudgeLevel(st.reminders, level ?? "balanced") : st.reminders;
            return { ...st, members, activeId: m.id, nudgeLevel: level, reminders: mainMember({ members })?.id === m.id ? retimeReminders(base, m) : base };
          });
          setAdding(false);
          fx({ kind: "confetti" });
          fx({ kind: "toast", text: tr("{name}'s plan is ready. Tick a task to earn your first XP!", { name: m.name }) });
        }}
      />
    );
  if (s.members.length === 0) return <Welcome onStart={() => setAdding(true)} />;

  const active: Member = s.members.find((m) => m.id === s.activeId) ?? s.members[0];
  // Babies under 2 skip the adult cards: activity plan, tea, steps and food (interim safety rule).
  const baby = !!active && isBaby(active, today);
  const me = pickMe(s, sync.user?.id) ?? active;
  const day = dayOfUse(s, today, full);
  const p = dayProgress(active, s.logs[today], today);
  const fam = familyStats(s, today);
  const lvl = levelFor(fam.xp);
  const stats = memberStats(s, active, today);
  const scope = analyze(s, active, today);
  const fd = familyDay(s, today);
  const water = p.tasks.find((t) => t.id === "water");
  const feeds = p.tasks.find((t) => t.id === "feeds");
  const move = p.tasks.find((t) => t.id === "steps" || t.id === "play");
  const next = nextReminder(s.reminders, new Date());
  const tip = scope.focus[0] ?? scope.care[0];
  const phase = dayPhase(active);
  const coach = coachLine(active, p.pct, stats.streak, new Date().getHours(), Math.max(0, (water?.target ?? 0) - (p.values.water ?? 0)), phase);
  const hab = s.habits?.[today]?.[active.id];
  const checkins = hab ? [hab.bed, hab.meals, (p.values.water ?? 0) > 0 || undefined, hab.work, hab.minutes].filter((x) => x !== undefined).length : (p.values.water ?? 0) > 0 ? 1 : 0;
  const freezeUsed = stats.frozen.find((d) => d >= addDays(today, -6));

  /** Food logged in the meal log also counts on the checklist (fruit and veg servings, protein). */
  const bumpTask = (id: string, delta: number) => {
    const task = p.tasks.find((x) => x.id === id);
    if (!task) return;
    const v = getFamily().logs[today]?.[active.id]?.[id] ?? 0;
    const next = task.target === 1 ? (delta > 0 ? 1 : v) : Math.max(0, v + delta);
    if (next !== v) setValue(task, next);
  };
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
      fx({ kind: "xp", amount: task.xp, label: tr(task.title) });
      const dp = dayProgress(active, after.logs[today], today);
      if (dp.done === dp.total) {
        fx({ kind: "confetti" });
        fx({ kind: "xp", amount: 20, label: tr("Perfect day bonus") });
      }
      const fdAfter = familyDay(after, today);
      if (after.members.length > 1 && fdAfter.allPerfect && !famBefore) fx({ kind: "toast", text: tr("The whole family finished today! +30 XP family bonus") });
    }
    const lvlAfter = levelFor(familyStats(after, today).xp);
    if (lvlAfter.level > lvlBefore) fx({ kind: "levelup", level: lvlAfter.level, title: tr(lvlAfter.title) });
  };

  return (
    <div className="today">
      <header className="today-head">
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1>
            {tr(GREETING[dayPhase(me)])}, {me.name.split(" ")[0]}
          </h1>
        </div>
        <div className="head-chips">
          <Link href="/rewards" className="chip-stat" aria-label={tr("Streak {n} days", { n: stats.streak })}>
            <Icon3D name="flame" size={22} /> {stats.streak}
          </Link>
          <Link href="/rewards" className="chip-stat" aria-label={tr("Level {n}", { n: lvl.level })}>
            <Icon3D name="star" size={22} /> {lvl.level}
          </Link>
        </div>
      </header>

      <ProfileBar s={s} active={active} today={today} year={year} />

      <CoachBubble mood={coach.mood} text={tr(coach.text)} />
      <WhoAmICard />
      <Tour />
      <PendingLogs key={`log-${active.id}`} member={active} days={TODAY_DAYS} />
      <SyncNudge place="top" />
      <HealthNudge key={`hn-${active.id}`} member={active} />
      {shows(day, "wellbeing") && <WellbeingCard key={`wb-${active.id}`} member={active} today={today} />}
      <MorningSleep key={active.id} member={active} today={today} />
      <MedsCard key={`meds-${active.id}`} member={active} today={today} />
      {!baby && <DayPlan key={`plan-${active.id}`} member={active} today={today} />}
      {!baby && shows(day, "tea") && <TeaCard key={`tea-${active.id}`} member={active} today={today} />}
      <EngageCards />
      {freezeUsed && (
        <p className="freeze-note">
          <span aria-hidden>❄️</span>{" "}
          {tr("Streak freeze used on {day}. Your streak is safe; the next freeze is ready in a week.", {
            day: new Date(`${freezeUsed}T12:00:00`).toLocaleDateString(locale(), { weekday: "long" }),
          })}
        </p>
      )}

      <section className="hero-card">
        <Rings
          size={156}
          rings={[
            { value: p.pct, from: "#4ade80", to: "#0f9d6b", label: tr("Tasks") },
            water
              ? { value: Math.min(1, (p.values.water ?? 0) / water.target), from: "#7dd3fc", to: "#2563eb", label: tr("Water") }
              : { value: feeds && isDone(feeds, p.values.feeds) ? 1 : 0, from: "#7dd3fc", to: "#2563eb", label: tr("Feeds") },
            { value: move && isDone(move, p.values[move.id]) ? 1 : 0, from: "#fdba74", to: "#f0642a", label: tr("Move") },
          ]}
        >
          <b>{Math.round(p.pct * 100)}%</b>
          <small>{tr("today")}</small>
        </Rings>
        <ul className="ring-legend">
          <li>
            <a href="#checklist">
              <i style={{ background: "#0f9d6b" }} />
              <span>{tr("Tasks")}</span>
              <b>
                {p.done}/{p.total}
              </b>
            </a>
          </li>
          <li>
            {water ? (
              <button type="button" onClick={() => setSheet("water")}>
                <i style={{ background: "#2563eb" }} />
                <span>{tr("Water")}</span>
                <b>
                  {p.values.water ?? 0}/{water.target}
                  <small className="water-vol"> · {waterVolume(p.values.water ?? 0)}</small>
                </b>
              </button>
            ) : (
              <button type="button" onClick={() => setSheet("feeds")}>
                <i style={{ background: "#2563eb" }} />
                <span>{tr("Feeds")}</span>
                <b>{feeds && isDone(feeds, p.values.feeds) ? "✓" : "—"}</b>
              </button>
            )}
          </li>
          <li>
            <button type="button" onClick={() => move && setSheet(move.id)}>
              <i style={{ background: "#f0642a" }} />
              <span>{tr("Move")}</span>
              <b>{move && isDone(move, p.values[move.id]) ? tr("Done") : tr("To do")}</b>
            </button>
          </li>
        </ul>
        <Link href="/rewards" className="level-bar">
          <div className="level-row">
            <span>
              {tr("Level {n}", { n: lvl.level })} · {tr(lvl.title)}
            </span>
            <span>
              {lvl.xpInto}/{lvl.xpSpan} XP
            </span>
          </div>
          <div className="bar">
            <div style={{ width: `${(lvl.xpInto / lvl.xpSpan) * 100}%` }} />
          </div>
        </Link>
        <div className="share-row">
          <ShareButton
            label={tr("Share progress")}
            spec={
              p.done === p.total && p.total > 0
                ? { kind: "perfect", title: tr("Every health task done today!"), sub: tr("Water, food, sleep and movement: all done"), emoji: "✅", by: active.name }
                : stats.streak >= 2
                  ? { kind: "streak", n: stats.streak, title: tr("{n}-day health streak", { n: stats.streak }), sub: tr("Building healthy habits every day with Fitly"), emoji: "🔥", by: active.name }
                  : { kind: "level", n: lvl.level, title: tr("Level {n}", { n: lvl.level }) + ` · ${tr(lvl.title)}`, sub: tr("Earning XP for healthy habits with my family"), emoji: "⭐", by: active.name }
            }
            text={
              stats.streak >= 2
                ? tr("I'm on a {n}-day health streak with Fitly 🔥 Join me, it's free:", { n: stats.streak })
                : tr("I'm building healthy habits with my family on Fitly 💪 Try it free:")
            }
          />
        </div>
      </section>

      {shows(day, "insights") && <InsightsTeaser key={`ins-${active.id}`} member={active} today={today} />}
      {!baby && <StepsCard key={`steps-${active.id}`} member={active} today={today} />}
      {!baby && shows(day, "food") && <NutritionCard key={`nutri-${active.id}`} member={active} today={today} />}
      {shows(day, "rest") && <RestCard key={`rest-${active.id}`} member={active} today={today} />}
      <SyncNudge />

      <section className="section-tight" id="checklist">
        <div className="section-head">
          <h2>{tr("{name}'s checklist", { name: active.name })}</h2>
          <span className="muted small">
            {p.done === p.total ? tr("All done. Brilliant!") : tr("{n} to go", { n: p.total - p.done })}
          </span>
        </div>
        <ul className="checklist">
          {p.tasks.map((t) => {
            const v = p.values[t.id] ?? 0;
            const done = isDone(t, v);
            return (
              <li key={t.id} className={`task${done ? " is-done" : ""}${pop === t.id ? " is-pop" : ""}`}>
                <button type="button" className="task-open" onClick={() => setSheet(t.id)} aria-label={tr("Open {task}: choices and details", { task: tr(t.title) })}>
                <Icon3D name={t.icon} size={44} />
                <div className="task-text">
                  <b>{tr(t.title)}</b>
                  <span>
                    {t.target > 1
                      ? `${tr("{v} of {n} {unit}", { v, n: t.target, unit: t.unit ?? "" })}${t.id === "water" ? ` · ${waterProgress(v, t.target)}` : ""}`
                      : t.id === "workout" && active.routine?.sports.length
                        ? `${active.routine.sports.map((x) => tr(SPORTS[x])).join(", ")} · ${tr("30 minutes or more")}`
                        : tr(t.detail)}
                  </span>
                  {t.target > 1 && (
                    <span className="dots" aria-hidden>
                      {Array.from({ length: t.target }, (_, i) => (
                        <i key={i} className={i < v ? "on" : undefined} />
                      ))}
                    </span>
                  )}
                  <span className="task-more">{tr(TASK_MORE[t.id] ?? "Details")} ›</span>
                </div>
                </button>
                {t.target > 1 ? (
                  <div className="stepper">
                    <button type="button" aria-label={tr("Remove one from {task}", { task: t.title })} onClick={() => setValue(t, v - 1)} disabled={v === 0}>
                      −
                    </button>
                    <button type="button" className="plus" aria-label={tr("Add one to {task}", { task: t.title })} onClick={() => setValue(t, v + 1)}>
                      +
                    </button>
                  </div>
                ) : (
                  <button type="button" className="tick" role="checkbox" aria-checked={done} aria-label={tr(t.title)} onClick={() => setValue(t, done ? 0 : 1)}>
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
        {sheet && p.tasks.find((t) => t.id === sheet) && (
          <TaskSheet member={active} task={p.tasks.find((t) => t.id === sheet)!} date={today} onSet={setValue} onClose={() => setSheet(null)} />
        )}
      </section>

      {!baby && <MealLog member={active} date={today} onTask={bumpTask} />}

      {tip && (
        <section className="tip-card">
          <Icon3D name={tip.icon} size={48} />
          <div>
            <p className="eyebrow">{tr("Focus for {name}", { name: active.name })}</p>
            <h3>{tr(tip.title)}</h3>
            <p>{tr(tip.steps[0])}</p>
            <Link href={`/family?m=${active.id}`}>{tr("See the full plan →")}</Link>
          </div>
        </section>
      )}

      {s.members.length > 1 && (
        <section className="section-tight">
          <div className="section-head">
            <h2>{tr("Family board")}</h2>
            <span className="muted small">
              <Icon3D name="flame" size={16} /> {tr("{n}-day family streak", { n: fam.streak })}
            </span>
          </div>
          <ul className="board">
            {fd.per
              .slice()
              .sort((a, b) => b.pct - a.pct)
              .map(({ m, done, total, pct }) => (
                <li key={m.id}>
                  <Link href={`/family?m=${m.id}`} aria-label={tr("{name}: {a} of {b} done", { name: m.name, a: done, b: total })}>
                    <Avatar member={m} year={year} size={36} />
                    <span className="board-name">{m.name}</span>
                    <div className="bar">
                      <div style={{ width: `${pct * 100}%` }} />
                    </div>
                    <b>
                      {done}/{total}
                    </b>
                  </Link>
                </li>
              ))}
          </ul>
          <p className="muted small">{tr("When everyone finishes the day, the family earns a +30 XP bonus.")}</p>
        </section>
      )}

      {shows(day, "challenge") && <ChallengeCard />}
      {day !== null && (
        <section className="card first-week" aria-label={tr("More in Fitly")}>
          <p>
            <b>{tr("Day {n} with Fitly", { n: Math.min(day, 7) })}</b>
            <small className="muted">{tr("We're keeping Today simple while you settle in. Food, rest, insights and challenges appear over the first week.")}</small>
          </p>
          <button type="button" className="btn btn-ghost small-btn" onClick={showAll}>
            {tr("Show everything now")}
          </button>
        </section>
      )}

      <section className="quick-grid">
        <Link href="/checkin" className="quick">
          <Icon3D name="sparkle" size={36} />
          <span>
            <b>{tr("Daily check-in")}</b>
            <small>{tr(checkins === 0 ? "Sleep, meals, work and workouts: 5 quick questions" : "{n} of 5 answered today", { n: checkins })}</small>
          </span>
        </Link>
        <Link href="/reminders" className="quick">
          <Icon3D name="bell" size={36} />
          <span>
            <b>{tr("Reminders")}</b>
            <small>{next ? tr("Next {time}: {label}", { time: next.time, label: next.label }) : tr("Set up daily nudges")}</small>
          </span>
        </Link>
        <Link href={`/family?m=${active.id}`} className="quick">
          <Icon3D name="heart" size={36} />
          <span>
            <b>{tr("Health scope")}</b>
            <small>{tr("Score {n}/100", { n: scope.score })}</small>
          </span>
        </Link>
        <Link href="/tracker" className="quick">
          <Icon3D name="bowl" size={36} />
          <span>
            <b>{tr("Food log")}</b>
            <small>{tr("Calories and protein")}</small>
          </span>
        </Link>
        <Link href="/shopping" className="quick">
          <Icon3D name="cart" size={36} />
          <span>
            <b>{tr("Shopping list")}</b>
            <small>{tr("Shared with the family")}</small>
          </span>
        </Link>
        <Link href="/kitchen" className="quick">
          <Icon3D name="apple" size={36} />
          <span>
            <b>{tr("Family kitchen")}</b>
            <small>{tr("Usual foods, tea and season")}</small>
          </span>
        </Link>
        <Link href="/dashboard" className="quick">
          <Icon3D name="gauge" size={36} />
          <span>
            <b>{tr("Insights dashboard")}</b>
            <small>{tr("Trends over 7, 30 and 90 days")}</small>
          </span>
        </Link>
        <Link href="/report" className="quick">
          <Icon3D name="calendar" size={36} />
          <span>
            <b>{tr("Weekly report")}</b>
            <small>{tr("Share the family's week")}</small>
          </span>
        </Link>
      </section>
      <button type="button" className="link-button add-more" onClick={() => setAdding(true)} hidden={s.members.length >= 8}>
        {tr("+ Add another family member")}
      </button>
    </div>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  useLang();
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
      <LangToggle />
      <h1>{tr("Your family's daily health game")}</h1>
      <p className="lead">
        {tr(
          "Create a profile for yourself and your family. Fitly builds a health score, a daily checklist and step-by-step milestones for each person, and rewards every habit with XP and badges.",
        )}
      </p>
      <ul className="welcome-points">
        <li>
          <Icon3D name="heart" size={32} /> {tr("Health scope and tips for every member")}
        </li>
        <li>
          <Icon3D name="calendar" size={32} /> {tr("A daily checklist made for their age and goals")}
        </li>
        <li>
          <Icon3D name="medal" size={32} /> {tr("XP, levels, streaks and badges")}
        </li>
        <li>
          <Icon3D name="bell" size={32} /> {tr("Reminders for water, walks and medicines")}
        </li>
      </ul>
      <button className="btn btn-lg" onClick={onStart}>
        {tr("Create my profile")}
      </button>
      <p className="muted small">{tr("Free. No sign-up. Your data stays on this phone.")}</p>
    </div>
  );
}
