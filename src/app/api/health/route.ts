// Uptime check: answers 200 when the app and its database are reachable, 503 otherwise.
// Point an uptime monitor at /api/health. It reveals nothing about users.
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  let db = false;
  try {
    const rows = (await sql()`SELECT 1 AS ok`) as { ok: number }[];
    db = rows[0]?.ok === 1;
  } catch {
    db = false;
  }
  const body = { ok: db, db, ms: Date.now() - started, commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null, at: new Date().toISOString() };
  return Response.json(body, { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
