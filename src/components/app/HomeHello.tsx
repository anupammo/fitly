"use client";
// Homepage for people who already use Fitly: a greeting, a "continue" button and a live family card
// replace the sign-up prompts. The <head> script in layout.tsx sets data-family before first paint so
// returning users never see the new-visitor buttons flash; FamilyFlag keeps it right after a sync.
import Link from "next/link";
import { useEffect } from "react";
import { useFamily, useHydrated } from "@/lib/useFamily";
import { useSync } from "@/lib/sync";
import { useT } from "@/lib/i18n";
import { dayPhase, GREETING, familyDay, familyStats, localIso, mainMember, MAX_MEMBERS, memberStats, nextBadge } from "@/lib/family";
import Avatar from "./Avatar";
import { ProgressRing } from "./Rings";
import Icon3D from "@/components/Icon3D";
import SetupMeter from "./SetupMeter";
import WhoAmICard from "./WhoAmICard";
import InsightsTeaser from "./InsightsTeaser";


/** Mirrors "has a family on this phone" onto <html data-family> for the CSS that swaps the homepage. */
export function FamilyFlag() {
  const s = useFamily();
  const hydrated = useHydrated();
  const has = hydrated && s.members.length > 0;
  useEffect(() => {
    if (!hydrated) return;
    if (has) document.documentElement.dataset.family = "1";
    else delete document.documentElement.dataset.family;
  }, [has, hydrated]);
  return null;
}

function useHome() {
  const s = useFamily();
  const hydrated = useHydrated();
  if (!hydrated || s.members.length === 0) return null;
  const today = localIso();
  return { s, today, day: familyDay(s, today), me: mainMember(s) };
}

/** Replaces the "Free · No sign-up" pill with a personal greeting. */
export function HomeGreeting() {
  const t = useT();
  const h = useHome();
  if (!h) return null;
  const streak = familyStats(h.s, h.today).streak;
  return (
    <span className="pill for-returning">
      {t(GREETING[dayPhase(h.me)])}
      {h.me.name ? `, ${h.me.name}` : ""}
      {streak > 1 ? ` · 🔥 ${t("{n}-day streak", { n: streak })}` : ""}
    </span>
  );
}

/** Hero buttons for returning users: carry on with today instead of "start". */
export function HomeHeroCta() {
  const t = useT();
  const h = useHome();
  if (!h) return null;
  const { done, total } = h.day;
  const finished = total > 0 && done === total;
  return (
    <div className="btn-row for-returning">
      <Link href="/today" className="btn btn-lg">
        {finished ? t("All done today. See your day") : done > 0 ? t("Continue today's plan") : t("Start today's checklist")}
      </Link>
      <Link href="/dashboard" className="btn secondary btn-lg btn-insights">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M5 20V11M12 20V5M19 20v-6" />
        </svg>
        {t("My insights")}
      </Link>
    </div>
  );
}

/** Live summary of today for every member, with the one next step that helps most. */
export function FamilyToday() {
  const t = useT();
  const sync = useSync();
  const h = useHome();
  if (!h) return null;
  const { s, today, day } = h;
  const year = Number(today.slice(0, 4));
  const fam = familyStats(s, today);
  const badge = nextBadge(s, today);
  const left = day.total - day.done;

  const steps: { href: string; icon: Parameters<typeof Icon3D>[0]["name"]; title: string; text: string }[] = [];
  // Backing up and adding members are in the setup meter below; these are the steps after setup.
  if (s.members.length >= 2 && s.members.length < MAX_MEMBERS && sync.user)
    steps.push({ href: "/account", icon: "family", title: t("Invite family to this account"), text: t("They see the same profiles and streaks on their own phone.") });
  if (badge)
    steps.push({ href: "/rewards", icon: badge.icon, title: t("Next badge: {name}", { name: t(badge.title) }), text: t("{n}% there", { n: Math.round(badge.progress * 100) }) });

  return (
    <section className="section for-returning family-today" aria-labelledby="ft-title">
      <div className="ft-head">
        <ProgressRing value={day.pct} size={72} stroke={7}>
          <b>{Math.round(day.pct * 100)}%</b>
        </ProgressRing>
        <div>
          <h2 id="ft-title">{t("Your family today")}</h2>
          <p className="muted">
            {left === 0 ? t("Every habit done today. Great work!") : t("{a} of {b} habits done", { a: day.done, b: day.total })}
            {fam.streak > 0 ? ` · 🔥 ${t("{n}-day family streak", { n: fam.streak })}` : ""}
          </p>
        </div>
      </div>

      <ul className="ft-members">
        {day.per.map(({ m, done, total }) => {
          const st = memberStats(s, m, today);
          return (
            <li key={m.id}>
              <Link href={`/family?m=${m.id}`} aria-label={t("{name}: {a} of {b} done", { name: m.name, a: done, b: total })}>
                <Avatar member={m} size={40} year={year} />
                <span className="ft-name">{m.name}</span>
                <span className="ft-bar" aria-hidden>
                  <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                </span>
                <span className="ft-count">
                  {done}/{total}
                  {st.streak > 0 && <small> 🔥{st.streak}</small>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="btn-row">
        <Link href="/today" className="btn">
          {left === 0 ? t("See today's checklist") : t("Tick off today's checklist")}
        </Link>
        <Link href="/report" className="btn ghost">
          {t("Weekly report")}
        </Link>
      </div>

      <InsightsTeaser member={h.me} today={today} />

      <WhoAmICard />
      <SetupMeter compact />

      {steps.length > 0 && (
        <div className="ft-steps">
          {steps.slice(0, 2).map((x) => (
            <Link key={x.href + x.title} href={x.href} className="card card-icon">
              <Icon3D name={x.icon} size={40} />
              <span>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </span>
            </Link>
          ))}
        </div>
      )}

      <nav className="ft-links" aria-label={t("Shortcuts")}>
        <Link href="/dashboard"><Icon3D name="gauge" size={22} /> {t("Insights dashboard")}</Link>
        <Link href="/reminders"><Icon3D name="bell" size={22} /> {t("Reminders")}</Link>
        <Link href="/rewards"><Icon3D name="trophy" size={22} /> {t("Rewards")}</Link>
        <Link href="/tracker"><Icon3D name="water" size={22} /> {t("Food and water tracker")}</Link>
        <Link href="/checkin"><Icon3D name="calendar" size={22} /> {t("Check-in")}</Link>
        <Link href="/shopping"><Icon3D name="cart" size={22} /> {t("Shopping list")}</Link>
        <Link href="/kitchen"><Icon3D name="apple" size={22} /> {t("Family kitchen")}</Link>
        {s.members.some((m) => Number(today.slice(0, 4)) - m.birthYear < 19) && <Link href="/growth"><Icon3D name="ruler" size={22} /> {t("Child growth")}</Link>}
        <Link href="/settings"><Icon3D name="gear" size={22} /> {t("Settings")}</Link>
      </nav>
    </section>
  );
}
