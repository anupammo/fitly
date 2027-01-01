// Desktop reminders from the family's reminder list, checked once a minute from the saved copy.
// Off until switched on in the popup. Uses the app's own rules for what is due and what it says.
import { dueReminders, localIso, type FamilyState } from "@/lib/family";
import { t } from "@/lib/i18n";
import { buildSnap, pickNudge } from "@/lib/nudges";
import { dailyTip } from "@/lib/tip";
import { phoneReminders } from "@/lib/vaccineReminders";
import { readCache } from "./api";
import { ext } from "./ext";

export const REMIND_KEY = "remind";
const FIRED = "fired";

export async function remindersOn(): Promise<boolean> {
  const got = (await ext.storage.local.get(REMIND_KEY)) as { remind?: boolean };
  return got.remind === true;
}

/** With reminders on, the saved copy is fetched again once it is this old, so a reminder added or
 *  changed on the website or a phone is known here within about 5 minutes (not the badge's 30). */
export const REMIND_FRESH_MS = 5 * 60_000;
export const isStale = (syncedAt: number, now: number) => now - syncedAt >= REMIND_FRESH_MS || syncedAt > now;

/** Reminder texts due now that have not been shown today. Pure, for tests. */
export function dueTexts(s: FamilyState, now: Date, fired: string[]): { id: string; text: string; url: string }[] {
  const today = localIso(now);
  return dueReminders(phoneReminders(s, today), now, new Set(fired)).map((r) => {
    const who = r.memberId ? s.members.find((m) => m.id === r.memberId)?.name : null;
    const smart = r.memberId || r.auto === false ? null : pickNudge(r.id, buildSnap(s, (x) => t(x), now), now);
    const label = r.id === "q-tip" ? dailyTip(s) ?? t(r.label) : smart ?? t(r.label);
    return { id: r.id, text: who ? `${who}: ${label}` : label, url: r.url ?? "/today" };
  });
}

/** `sync` fetches the family again; it is skipped while signed out (no saved copy). */
export async function checkReminders(sync: () => Promise<void>) {
  if (!(await remindersOn())) return;
  let c = await readCache();
  if (c && isStale(c.syncedAt, Date.now())) {
    // Offline or a server problem: still remind from the saved copy.
    await sync().catch(() => {});
    c = await readCache();
  }
  if (!c?.data?.members.length) return;
  const today = localIso();
  const got = (await ext.storage.local.get(FIRED)) as { fired?: { day: string; ids: string[] } };
  const fired = got.fired?.day === today ? got.fired.ids : [];
  const due = dueTexts(c.data, new Date(), fired);
  if (!due.length) return;
  for (const d of due) {
    await ext.notifications.create(`fitly|${d.id}|${today}|${d.url}`, {
      type: "basic",
      iconUrl: ext.runtime.getURL("icons/icon-128.png"),
      title: t("Fitly reminder"),
      message: d.text,
    });
  }
  await ext.storage.local.set({ [FIRED]: { day: today, ids: [...fired, ...due.map((d) => d.id)] } });
}

/** Clicking a reminder opens that Fitly page. */
export async function openFromNotification(id: string) {
  const [tag, , , url] = id.split("|");
  if (tag !== "fitly") return;
  const c = await readCache();
  const site = c?.site ?? "https://fitly.anupammondal.in";
  const path = url && url.startsWith("/") && !url.startsWith("//") ? url : "/today";
  await ext.tabs.create({ url: `${site}${path}` });
  await ext.notifications.clear(id);
}
