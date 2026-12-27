// Cloud copy of a signed-in user's family. The phone sends its copy; the server merges it with
// the stored one (nothing logged on either side is lost) and returns the result.
import { limited, tooMany } from "@/lib/rateLimit";
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { dailyCopy, familyIdFor } from "@/lib/familyAccess";
import { mergeFamily, parseFamily, type FamilyState } from "@/lib/family";
import { cleanUpload, keepProfiles } from "@/lib/familyGuard";
import { gunzipSync } from "node:zlib";
import { logOps } from "@/lib/ops";

export const dynamic = "force-dynamic";
/** Vercel accepts request bodies up to 4.5 MB; stay under it. Counted in bytes, not characters.
 *  Phones send the family gzipped (about 5 to 10 times smaller); unpacked it may be up to 20 MB. */
const MAX_BYTES = 4_000_000;
const MAX_UNPACKED = 20_000_000;

async function readText(req: Request): Promise<string | null> {
  const raw = Buffer.from(await req.arrayBuffer());
  if (raw.length > MAX_BYTES) return null;
  if (req.headers.get("x-fitly-gzip") !== "1") return raw.toString("utf8");
  try {
    return gunzipSync(raw, { maxOutputLength: MAX_UNPACKED }).toString("utf8");
  } catch {
    return null;
  }
}


type Row = { data: FamilyState; updated_at: string };

const noStore = { "Cache-Control": "no-store" };
const unauthorized = () => Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });

async function load(userId: string): Promise<Row | null> {
  // updated_at as text: the driver turns timestamps into JS Dates, which drop the microseconds,
  // so comparing a Date back against the column never matches and every save looked "busy".
  const rows = (await sql()`SELECT data, updated_at::text AS updated_at FROM family_data WHERE user_id = ${userId}`) as Row[];
  return rows[0] ?? null;
}

/** The family this account reads and writes (its own, or one it was invited to). */
async function family(): Promise<string | null> {
  const me = await currentUserId();
  return me ? familyIdFor(me) : null;
}

export async function GET() {
  const userId = await family();
  if (!userId) return unauthorized();
  const row = await load(userId);
  return Response.json({ data: row ? parseFamily(JSON.stringify(row.data)) : null, updatedAt: row?.updated_at ?? null, now: Date.now() }, { headers: noStore });
}

export async function PUT(req: Request) {
  try {
    return await save(req);
  } catch (e) {
    await logOps("sync-error", e instanceof Error ? `${e.name}: ${e.message}` : "unknown");
    return Response.json({ error: "Could not save. Your data is safe on this phone; it will retry." }, { status: 500, headers: noStore });
  }
}

async function save(req: Request) {
  const me = await currentUserId();
  if (!me) return unauthorized();
  const userId = await familyIdFor(me);
  const owner = userId === me;
  if (await limited(req, "sync", 120, 60, userId)) return tooMany();
  const text = await readText(req);
  if (text === null) return Response.json({ error: "Too much data" }, { status: 413, headers: noStore });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400, headers: noStore });
  }
  const incoming = cleanUpload((body as { data?: unknown })?.data);
  if (!incoming) return Response.json({ error: "Not a Fitly family" }, { status: 400, headers: noStore });
  await dailyCopy(userId).catch(() => {});

  // Optimistic write: if another phone saved in between, merge again with its copy.
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await load(userId);
    const stored = row ? parseFamily(JSON.stringify(row.data)) : null;
    // Only the person who started the family can delete profiles; other phones get them back.
    const { upload, kept } = keepProfiles(incoming, stored, owner);
    const merged = stored ? mergeFamily(upload, stored) : upload;
    const json = JSON.stringify(merged);
    const saved = row
      ? ((await sql()`UPDATE family_data SET data = ${json}::jsonb, updated_at = now() WHERE user_id = ${userId} AND updated_at = ${row.updated_at}::timestamptz RETURNING updated_at`) as { updated_at: string }[])
      : ((await sql()`INSERT INTO family_data (user_id, data) VALUES (${userId}, ${json}::jsonb) ON CONFLICT (user_id) DO NOTHING RETURNING updated_at`) as { updated_at: string }[]);
    // "now" lets the phone measure its clock against the server's (see lib/stamps.ts).
    if (saved.length) return Response.json({ data: merged, updatedAt: saved[0].updated_at, now: Date.now(), ...(kept.length ? { kept } : {}) }, { headers: noStore });
  }
  await logOps("sync-busy", "3 tries");
  return Response.json({ error: "Busy, try again" }, { status: 409, headers: noStore });
}

export async function DELETE() {
  const me = await currentUserId();
  if (!me) return unauthorized();
  const familyId = await familyIdFor(me);
  if (familyId !== me) {
    // Someone who joined a family just stops sharing it; the family itself stays.
    await sql()`DELETE FROM family_access WHERE user_id = ${me}`;
    return Response.json({ ok: true }, { headers: noStore });
  }
  await sql()`DELETE FROM family_access WHERE family_id = ${me}`;
  await sql()`DELETE FROM family_invites WHERE family_id = ${me}`;
  await sql()`DELETE FROM family_data WHERE user_id = ${me}`;
  await sql()`DELETE FROM family_snapshots WHERE user_id = ${me}`;
  await sql()`DELETE FROM health_files WHERE family_id = ${me}`;
  await sql()`DELETE FROM doctor_links WHERE family_id = ${me}`;
  return Response.json({ ok: true }, { headers: noStore });
}
