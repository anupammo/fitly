// Loads the database rows the owner dashboard needs and turns them into combined numbers.
// Server only. Reads whole family copies to count them; nothing personal is returned.
import { sql } from "./db";
import { parseFamily } from "./family";
import { computeStats, pgIso, type FeedbackRow } from "./adminStats";

/** Today's date in India, where nearly all Fitly families live. */
export const indiaToday = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

export async function loadStats(minGroup: number) {
  const db = sql();
  const [fams, users, langs, counts, fb, phones, warns] = await Promise.all([
    db`SELECT user_id, data, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS updated_at FROM family_data` as unknown as Promise<{ user_id: string; data: unknown; created_at: string; updated_at: string }[]>,
    db`SELECT to_char("createdAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at FROM neon_auth."user"` as unknown as Promise<{ created_at: string }[]>,
    db`SELECT lang FROM user_settings` as unknown as Promise<{ lang: string | null }[]>,
    db`SELECT (SELECT count(*) FROM family_access)::int AS shared, (SELECT count(*) FROM family_invites)::int AS invites, (SELECT count(*) FROM push_subs)::int AS push` as unknown as Promise<{ shared: number; invites: number; push: number }[]>,
    db`SELECT kind, message, page, lang, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at FROM feedback ORDER BY created_at DESC LIMIT 200` as unknown as Promise<{ kind: string; message: string; page: string | null; lang: string | null; created_at: string }[]>,
    db`SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at FROM push_subs WHERE created_at > now() - interval '15 days'` as unknown as Promise<{ created_at: string }[]>,
    db`SELECT to_char(day, 'YYYY-MM-DD') AS day, kind, n FROM warn_stats WHERE day > now() - interval '61 days'`.catch(() => []) as unknown as Promise<{ day: string; kind: string; n: number }[]>,
  ]);
  const ok = <T,>(x: T | null): x is T => x !== null;
  return computeStats({
    today: indiaToday(),
    minGroup,
    families: fams.map((r) => ({ userId: r.user_id, data: parseFamily(JSON.stringify(r.data)), createdAt: pgIso(r.created_at) ?? `${indiaToday()}T00:00:00.000Z`, updatedAt: pgIso(r.updated_at) ?? "" })),
    userCreated: users.map((u) => pgIso(u.created_at)).filter(ok),
    langs: langs.map((l) => l.lang),
    shared: counts[0]?.shared ?? 0,
    invites: counts[0]?.invites ?? 0,
    pushSubs: counts[0]?.push ?? 0,
    warnRows: warns.map((w) => ({ day: w.day, kind: w.kind, n: Number(w.n) })),
    pushCreated: phones.map((p) => pgIso(p.created_at)).filter(ok),
    feedback: fb.map((f): FeedbackRow => ({ kind: f.kind, message: f.message, page: f.page, lang: f.lang, createdAt: pgIso(f.created_at) ?? "" })).filter((f) => f.createdAt),
  });
}

export type AdminRow = { email: string; added_by: string | null; added_at: string };
export type AuditRow = { email: string; action: string; detail: Record<string, unknown> | null; at: string };

export async function loadAdmins() {
  const db = sql();
  const [admins, log] = await Promise.all([
    db`SELECT email, added_by, to_char(added_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS added_at FROM admins ORDER BY added_at` as unknown as Promise<AdminRow[]>,
    db`SELECT email, action, detail, to_char(at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS at FROM admin_audit ORDER BY at DESC LIMIT 50` as unknown as Promise<AuditRow[]>,
  ]);
  return { admins, log };
}
