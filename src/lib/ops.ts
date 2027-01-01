// Operations log and alerts. Server problems (sync failures, notification failures, screen crashes)
// go into ops_events; the 15-minute push tick checks it and, when something is wrong, sends one
// notification an hour to the admins' phones. The admin dashboard shows the same (System health).
// No health data is stored here: only the kind of problem and a short technical note.
import { sql } from "./db";
import { getWebPush, pushEnabled } from "./webpush";

export type OpsKind = "sync-error" | "sync-busy" | "push-fail" | "crash" | "server-error";
/** Kinds that alert the admins, and how many in 15 minutes count as a problem. */
export const ALERT_AT: Record<OpsKind, number> = { "sync-error": 1, "server-error": 1, "push-fail": 5, crash: 3, "sync-busy": 20 };

export async function logOps(kind: OpsKind, detail = "") {
  try {
    await sql()`INSERT INTO ops_events (kind, detail) VALUES (${kind}, ${detail.slice(0, 300)})`;
  } catch {
    // Logging must never break the request it describes.
  }
}

type State = { lastTick?: string; lastAlert?: string };

async function readState(): Promise<State> {
  const rows = (await sql()`SELECT value FROM app_config WHERE key = 'ops'`) as { value: State }[];
  return rows[0]?.value ?? {};
}

async function writeState(s: State) {
  await sql()`INSERT INTO app_config (key, value, updated_by, updated_at) VALUES ('ops', ${JSON.stringify(s)}::jsonb, 'system', now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
}

/** Problems worth an alert in the last 15 minutes, e.g. ["sync-error ×2"]. */
export function problems(counts: { kind: string; n: number }[]): string[] {
  return counts.filter((c) => c.kind in ALERT_AT && c.n >= ALERT_AT[c.kind as OpsKind]).map((c) => `${c.kind} ×${c.n}`);
}

/** Called by every push tick: records the heartbeat, and alerts admins at most once an hour. */
export async function opsTick(now = new Date()): Promise<{ alerted: number; problems: string[] }> {
  try {
    const st = await readState();
    const counts = (await sql()`SELECT kind, count(*)::int AS n FROM ops_events WHERE at > now() - interval '15 minutes' GROUP BY kind`) as { kind: string; n: number }[];
    const found = problems(counts);
    // Old events go after 30 days.
    await sql()`DELETE FROM ops_events WHERE at < now() - interval '30 days'`;
    const quiet = !st.lastAlert || now.getTime() - Date.parse(st.lastAlert) > 3600e3;
    let alerted = 0;
    if (found.length && quiet && pushEnabled()) {
      const phones = (await sql()`
        SELECT p.endpoint, p.p256dh, p.auth FROM push_subs p
        JOIN neon_auth."user" u ON u.id::text = p.user_id
        JOIN admins a ON a.email = lower(u.email)`) as { endpoint: string; p256dh: string; auth: string }[];
      const wp = getWebPush();
      for (const p of phones) {
        try {
          await wp.sendNotification(
            { endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } },
            JSON.stringify({ title: "Fitly: something needs a look", body: found.join(", "), url: "/admin#health", tag: "ops-alert" }),
            { TTL: 3600, urgency: "high" },
          );
          alerted++;
        } catch {}
      }
    }
    await writeState({ lastTick: now.toISOString(), lastAlert: alerted ? now.toISOString() : st.lastAlert });
    return { alerted, problems: found };
  } catch {
    return { alerted: 0, problems: [] };
  }
}

export type OpsHealth = {
  lastTick: string | null;
  lastAlert: string | null;
  dbMs: number;
  day: { kind: string; n: number }[];
  recent: { kind: string; detail: string | null; at: string }[];
};

export async function opsHealth(): Promise<OpsHealth> {
  const t = Date.now();
  await sql()`SELECT 1`;
  const dbMs = Date.now() - t;
  const [st, day, recent] = await Promise.all([
    readState(),
    sql()`SELECT kind, count(*)::int AS n FROM ops_events WHERE at > now() - interval '24 hours' GROUP BY kind ORDER BY n DESC` as unknown as Promise<{ kind: string; n: number }[]>,
    sql()`SELECT kind, detail, to_char(at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS at FROM ops_events ORDER BY at DESC LIMIT 20` as unknown as Promise<{ kind: string; detail: string | null; at: string }[]>,
  ]);
  return { lastTick: st.lastTick ?? null, lastAlert: st.lastAlert ?? null, dbMs, day, recent };
}
