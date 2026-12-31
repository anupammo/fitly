// Keeps the toolbar badge fresh: refreshes every 30 minutes and when the browser starts.
import { refresh } from "./api";
import { ext } from "./ext";
import { setBadge } from "./today";

async function tick() {
  const r = await refresh();
  if (r.kind === "ok" || r.kind === "offline") await setBadge(r.cache?.data ?? null, r.cache?.user.id);
  else await setBadge(null);
}

ext.runtime.onInstalled.addListener(() => {
  ext.alarms.create("refresh", { periodInMinutes: 30 });
  void tick();
});
ext.runtime.onStartup.addListener(() => {
  ext.alarms.create("refresh", { periodInMinutes: 30 });
  void tick();
});
ext.alarms.onAlarm.addListener((a: { name: string }) => {
  if (a.name === "refresh") void tick();
});
// The popup asks for a refresh after a change, so the badge updates at once.
ext.runtime.onMessage.addListener((msg: { type?: string }) => {
  if (msg?.type === "badge") void tick();
});
