// Make, list and stop private doctor links (see lib/doctorLinks.ts). Signed-in family members only.
import { limited, tooMany } from "@/lib/rateLimit";
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { familyIdFor } from "@/lib/familyAccess";
import { doctorCopy, fileIds, hashToken, LINK_DAYS, LINK_ID, MAX_COPY, MAX_LINKS, newLinkId, newToken } from "@/lib/doctorLinks";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => Response.json({ error }, { status, headers: noStore });

async function who() {
  const me = await currentUserId();
  if (!me) return null;
  return { me, familyId: await familyIdFor(me) };
}

export type DoctorLinkRow = { id: string; member_id: string; created_at: string; expires_at: string; views: number; last_view: string | null; files: number; mine: boolean };

export async function GET() {
  const w = await who();
  if (!w) return fail("Not signed in", 401);
  const rows = (await sql()`
    SELECT id, member_id, created_at, expires_at, views, last_view, cardinality(files) AS files, created_by = ${w.me} AS mine
    FROM doctor_links WHERE family_id = ${w.familyId} AND NOT revoked AND expires_at > now()
    ORDER BY created_at DESC LIMIT 50`) as DoctorLinkRow[];
  return Response.json({ links: rows }, { headers: noStore });
}

export async function POST(req: Request) {
  const w = await who();
  if (!w) return fail("Sign in to make a doctor link", 401);
  if (await limited(req, "doctor-link", 20, 3600, w.me)) return tooMany();
  const text = await req.text();
  if (text.length > MAX_COPY + 2000) return fail("This health file is too large to share as a link. Use the printable summary instead.", 413);
  let body: { member?: unknown; days?: unknown; files?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return fail("Bad request");
  }
  const days = Number(body.days);
  if (!LINK_DAYS.includes(days as (typeof LINK_DAYS)[number])) return fail("Pick how long the link works");
  // Only files this family really stored can be opened through the link.
  const asked = body.files === true ? fileIds(body.member) : [];
  const stored = asked.length
    ? new Set(((await sql()`SELECT id FROM health_files WHERE family_id = ${w.familyId} AND id = ANY(${asked})`) as { id: string }[]).map((r) => r.id))
    : new Set<string>();
  const copy = doctorCopy(body.member, (id) => stored.has(id));
  if (!copy) return fail("Not a Fitly profile");
  const data = JSON.stringify(copy);
  if (data.length > MAX_COPY) return fail("This health file is too large to share as a link. Use the printable summary instead.", 413);
  const live = (await sql()`SELECT count(*)::int AS n FROM doctor_links WHERE family_id = ${w.familyId} AND NOT revoked AND expires_at > now()`) as { n: number }[];
  if (live[0].n >= MAX_LINKS) return fail("Your family has 20 doctor links open. Stop some old ones first.", 429);
  // Old links are kept a month after they end (so the list can say so), then removed.
  await sql()`DELETE FROM doctor_links WHERE family_id = ${w.familyId} AND (expires_at < now() - interval '30 days' OR (revoked AND created_at < now() - interval '30 days'))`;
  const token = newToken();
  const id = newLinkId();
  const files = [...stored];
  const rows = (await sql()`
    INSERT INTO doctor_links (id, token_hash, family_id, member_id, created_by, data, files, expires_at)
    VALUES (${id}, ${hashToken(token)}, ${w.familyId}, ${copy.id}, ${w.me}, ${data}::jsonb, ${files}, now() + make_interval(days => ${days}))
    RETURNING expires_at`) as { expires_at: string }[];
  return Response.json({ id, token, expires: rows[0].expires_at, files: files.length }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const w = await who();
  if (!w) return fail("Not signed in", 401);
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (typeof id !== "string" || !LINK_ID.test(id)) return fail("Not found", 404);
  await sql()`UPDATE doctor_links SET revoked = true WHERE id = ${id} AND family_id = ${w.familyId}`;
  return Response.json({ ok: true }, { headers: noStore });
}
