// Adds 1 to today's anonymous total for a warning event (see src/lib/warnStats.ts). Stores no user.
import { sql } from "@/lib/db";
import { limited, tooMany } from "@/lib/rateLimit";
import { WARN_KINDS } from "@/lib/warnStats";

export const dynamic = "force-dynamic";
const KINDS = new Set<string>(WARN_KINDS);

export async function POST(req: Request) {
  if (await limited(req, "warn-stats", 200, 3600, null)) return tooMany();
  const body = ((await req.json().catch(() => null)) ?? {}) as { kind?: unknown };
  const kind = typeof body.kind === "string" && KINDS.has(body.kind) ? body.kind : null;
  if (!kind) return Response.json({ error: "Unknown event" }, { status: 400 });
  try {
    await sql()`INSERT INTO warn_stats (day, kind, n) VALUES ((now() AT TIME ZONE 'Asia/Kolkata')::date, ${kind}, 1)
      ON CONFLICT (day, kind) DO UPDATE SET n = warn_stats.n + 1`;
  } catch {
    return Response.json({ error: "Could not save" }, { status: 503 });
  }
  return Response.json({ ok: true });
}
