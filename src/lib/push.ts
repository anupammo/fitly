// Shared by the phone and the server: turns a family's reminders into 15-minute UTC slots
// that the scheduled sender can look up quickly.
import type { Member, Reminder } from "./family";

export type PushEntry = { slot: string; id: string; title: string; body: string; url: string; on?: string };

const pad = (n: number) => String(n).padStart(2, "0");
const toSlot = (mins: number) => {
  const m = (((Math.round(mins / 15) * 15) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

/** A local "HH:MM" in a timezone that is `tzOffsetMin` ahead of UTC, as the nearest UTC quarter hour. */
export function utcSlot(time: string, tzOffsetMin: number): string {
  const [h, m] = time.split(":").map(Number);
  return toSlot(h * 60 + m - tzOffsetMin);
}

/** The UTC date of a local date and time. */
export function utcDate(date: string, time: string, tzOffsetMin: number): string {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, m] = time.split(":").map(Number);
  return new Date(Date.UTC(y, mo - 1, d, h, m) - tzOffsetMin * 60_000).toISOString().slice(0, 10);
}

/** The quarter hour a sender run at `now` is responsible for. */
export function currentSlot(now: Date): string {
  return toSlot(now.getUTCHours() * 60 + now.getUTCMinutes() + now.getUTCSeconds() / 60);
}

export function buildSchedule(reminders: Reminder[], members: Pick<Member, "id" | "name">[], tzOffsetMin: number, title = "Fitly reminder"): PushEntry[] {
  return reminders
    .filter((r) => r.enabled && /^\d{2}:\d{2}$/.test(r.time))
    .slice(0, 60)
    .map((r) => {
      const who = r.memberId ? members.find((m) => m.id === r.memberId)?.name : null;
      // A one-day reminder carries the UTC date it fires on, so it never repeats the next day.
      const on = r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? utcDate(r.date, r.time, tzOffsetMin) : undefined;
      return { slot: utcSlot(r.time, tzOffsetMin), id: r.id.slice(0, 40), title: title.slice(0, 60), body: (who ? `${who}: ${r.label}` : r.label).slice(0, 160), url: typeof r.url === "string" && /^\/[A-Za-z0-9?=&/#_-]*$/.test(r.url) ? r.url : "/today", ...(on ? { on } : {}) };
    });
}

const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.apple\.com$/];

/** Only accept subscriptions on the browsers' real push services. */
export function validEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}
