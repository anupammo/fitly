// Anonymous daily totals of how people react to health warnings, so the default firmness can be
// softened if warnings annoy more than they help. The phone sends only the event name; the server
// adds 1 to that day's total. No user, family, task or health detail is sent or stored.
// The "Count my visits anonymously" switch in Settings turns this off too.
export const WARN_KINDS = ["shown", "snoozed", "acted", "settings", "level-gentle", "level-firm", "level-strict", "push-off"] as const;
export type WarnKind = (typeof WARN_KINDS)[number];

export function countWarn(kind: WarnKind) {
  try {
    if (localStorage.getItem("fitly:analytics:off") === "1") return;
    void fetch("/api/warn-stats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }), keepalive: true }).catch(() => {});
  } catch {}
}

export type WarnRow = { day: string; kind: string; n: number };

/** The last 30 days against the 30 before, with a suggestion when warnings look unwelcome. */
export function warnReview(rows: WarnRow[], today: string) {
  const back = (d: number) => new Date(Date.parse(`${today}T00:00:00Z`) - d * 86_400_000).toISOString().slice(0, 10);
  const from = back(29), prevFrom = back(59), prevTo = back(30);
  const sum = (kind: string, prev: boolean) =>
    rows.filter((r) => r.kind === kind && (prev ? r.day >= prevFrom && r.day <= prevTo : r.day >= from && r.day <= today)).reduce((a, r) => a + r.n, 0);
  const both = (k: string) => ({ now: sum(k, false), before: sum(k, true) });
  const shown = both("shown"), snoozed = both("snoozed"), acted = both("acted"), pushOff = both("push-off");
  const rate = (a: number, b: number) => (b ? a / b : null);
  const snoozeRate = { now: rate(snoozed.now, shown.now), before: rate(snoozed.before, shown.before) };
  const actRate = { now: rate(acted.now, shown.now), before: rate(acted.before, shown.before) };
  const levels = { gentle: both("level-gentle"), firm: both("level-firm"), strict: both("level-strict") };
  const tips: string[] = [];
  if (shown.now >= 30 && (snoozeRate.now ?? 0) > 0.5) tips.push("More than half of warnings are snoozed. Consider making Gentle the default or showing warnings less often.");
  if (shown.now >= 30 && snoozeRate.before !== null && snoozeRate.now !== null && snoozeRate.now - snoozeRate.before > 0.1)
    tips.push("The snooze rate rose by more than 10 points on the month before. Check recent changes to warning wording or timing.");
  if (levels.gentle.now >= 5 && levels.gentle.now > levels.firm.now + levels.strict.now) tips.push("More people are switching warnings to Gentle than to Firm or Strict. The default may be too firm.");
  if (pushOff.now >= 5 && pushOff.now > pushOff.before * 1.5) tips.push("Phones turning reminders off rose by half on last month. Look at how many notifications a day people get.");
  if (!tips.length) tips.push(shown.now ? "Warnings look welcome: no change needed this month." : "No warnings counted yet.");
  return { from, shown, snoozed, acted, pushOff, snoozeRate, actRate, levels, tips };
}
