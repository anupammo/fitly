// Keeps the toolbar badge fresh (every 30 minutes and when the browser starts) and, when switched
// on in the popup, shows the family's reminders as desktop notifications (then it syncs every 5 minutes).
import { refresh } from "./api";
import { ext } from "./ext";
import { setBadge } from "./today";
import { checkReminders, openFromNotification } from "./remind";
import { loadLang, setLang, type Lang } from "@/lib/i18n";

async function tick() {
  const r = await refresh();
  if (r.kind === "ok" || r.kind === "offline") await setBadge(r.cache?.data ?? null, r.cache?.user.id);
  else await setBadge(null);
}

/** Reminder texts in the language picked in the popup. */
async function useSavedLang() {
  const got = (await ext.storage.local.get("lang")) as { lang?: Lang };
  const lang = got.lang ?? "en";
  await loadLang(lang);
  setLang(lang, false);
  await new Promise((r) => setTimeout(r, 0));
}

function schedule() {
  ext.alarms.create("refresh", { periodInMinutes: 30 });
  ext.alarms.create("remind", { periodInMinutes: 1 });
}

ext.runtime.onInstalled.addListener(() => {
  schedule();
  void tick();
});
ext.runtime.onStartup.addListener(() => {
  schedule();
  void tick();
});
ext.alarms.onAlarm.addListener((a: { name: string }) => {
  if (a.name === "refresh") void tick();
  if (a.name === "remind") void useSavedLang().then(() => checkReminders(tick));
});
// The popup asks for a refresh after a change, so the badge updates at once.
ext.notifications.onClicked.addListener((id: string) => void openFromNotification(id));
ext.runtime.onMessage.addListener((msg: { type?: string }) => {
  if (msg?.type === "badge") void tick();
});
