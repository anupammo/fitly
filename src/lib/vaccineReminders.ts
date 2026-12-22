"use client";
// Push reminders for children's vaccines. They are sent to the server ahead of time with their
// dates, so they arrive even if nobody opens the app: a week before, the evening before and the
// morning of each vaccine day (doses due on the same day share one message), and a weekly
// reminder for three weeks when a recent dose was missed. Ticking a dose as given removes them.
import { addDays, daysBetween } from "./calculators";
import { t, locale } from "./i18n";
import { vaccinePlan, VAX_MAX_AGE } from "./vaccines";
import type { FamilyState, Member, Reminder } from "./family";
import { allReminders } from "./dayplan";

/** How far ahead dose days are announced, and how far back a missed dose still gets reminders. */
const AHEAD = 60;
const MISSED = 120;
/** Most vaccine reminders a family sends at once (the phone's reminder list has a limit). */
export const MAX_VAX_REMINDERS = 10;

const short = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h.toString(36);
};
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short" });
const list = (names: string[]) => (names.length > 3 ? `${names.slice(0, 3).join(", ")} +${names.length - 3}` : names.join(", "));

function forChild(m: Member, today: string): Reminder[] {
  if (!m.birthDate || daysBetween(m.birthDate, today) > VAX_MAX_AGE * 365.25) return [];
  const plan = vaccinePlan(m, today);
  if (!plan) return [];
  const open = plan.filter((x) => x.state !== "done");
  const url = `/health?m=${encodeURIComponent(m.id)}#vaccines`;
  const base = { memberId: m.id, enabled: true, url, tier: 1 as const };
  const out: Reminder[] = [];

  // Coming dose days: the next two within 60 days.
  const byDay = new Map<string, string[]>();
  for (const x of open) if (x.due >= today && x.due <= addDays(today, AHEAD)) byDay.set(x.due, [...(byDay.get(x.due) ?? []), t(x.v.name)]);
  for (const [due, names] of [...byDay].sort(([a], [b]) => a.localeCompare(b)).slice(0, 2)) {
    const v = { list: list(names), date: day(due) };
    const id = (k: string) => `vx-${k}-${short(m.id + due)}`;
    const week = addDays(due, -7);
    const eve = addDays(due, -1);
    if (week >= today) out.push({ ...base, id: id("w"), date: week, time: "09:00", label: t("Vaccines due in a week, on {date}: {list}. Book the visit now.", v) });
    if (eve >= today) out.push({ ...base, id: id("e"), date: eve, time: "19:00", label: t("Vaccines due tomorrow: {list}. Keep the vaccination card ready.", v) });
    out.push({ ...base, id: id("d"), date: due, time: "08:30", label: t("Vaccines due today: {list}. Tick them in Fitly once given.", v) });
  }

  // Missed recently: once a week for the next three weeks, on a fixed weekday so it does not
  // move each time the phone updates its reminders.
  const missed = open.filter((x) => x.due < today && daysBetween(x.due, today) <= MISSED);
  if (missed.length) {
    const first = missed.map((x) => x.due).sort()[0];
    const next = addDays(today, (7 - (daysBetween(first, today) % 7)) % 7);
    const v = { n: missed.length, list: list(missed.map((x) => t(x.v.name))) };
    for (let i = 0; i < 3; i++) {
      const date = addDays(next, i * 7);
      out.push({ ...base, id: `vx-o-${short(m.id + date)}`, date, time: "10:00", label: t("{n} vaccines are waiting: {list}. Visit the health centre, then tick them in Fitly.", v) });
    }
  }
  return out;
}

/** Vaccine reminders for every child in the family, soonest first. */
export function vaccineReminders(s: FamilyState, today: string): Reminder[] {
  return s.members
    .flatMap((m) => forChild(m, today))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .slice(0, MAX_VAX_REMINDERS);
}

/** Every reminder this phone sends: the family's list, medicines, today's plan and vaccines. */
export const phoneReminders = (s: FamilyState, today: string): Reminder[] => [...allReminders(s, today), ...vaccineReminders(s, today)];
