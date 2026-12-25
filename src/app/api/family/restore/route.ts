// Deleted profiles that can be brought back from the family's daily copies (last 14 days).
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { familyIdFor } from "@/lib/familyAccess";
import { newId, parseFamily, type FamilyState } from "@/lib/family";
import { deletedProfiles, restoreProfile } from "@/lib/familyGuard";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => Response.json({ error }, { status, headers: noStore });

async function load(familyId: string) {
  const cur = (await sql()`SELECT data, updated_at::text AS updated_at FROM family_data WHERE user_id = ${familyId}`) as { data: FamilyState; updated_at: string }[];
  const copies = (await sql()`SELECT day::text AS day, data FROM family_snapshots WHERE user_id = ${familyId} ORDER BY day DESC`) as { day: string; data: FamilyState }[];
  return {
    current: cur[0] ? parseFamily(JSON.stringify(cur[0].data)) : null,
    updatedAt: cur[0]?.updated_at ?? null,
    copies: copies.map((c) => ({ day: c.day, data: parseFamily(JSON.stringify(c.data)) })),
  };
}

export async function GET() {
  const me = await currentUserId();
  if (!me) return fail("Not signed in", 401);
  const { current, copies } = await load(await familyIdFor(me));
  return Response.json({ profiles: current ? deletedProfiles(current, copies) : [] }, { headers: noStore });
}

/** Body { id }: anyone in the family can bring a deleted profile back (it only adds). */
export async function POST(req: Request) {
  const me = await currentUserId();
  if (!me) return fail("Not signed in", 401);
  const { id } = ((await req.json().catch(() => ({}))) ?? {}) as { id?: unknown };
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return fail("Pick a profile");
  const familyId = await familyIdFor(me);
  const { current, updatedAt, copies } = await load(familyId);
  if (!current) return fail("Nothing to restore", 404);
  const found = deletedProfiles(current, copies).find((p) => p.id === id);
  const copy = found && copies.find((c) => c.day === found.day);
  if (!found || !copy) return fail("That profile is no longer in the saved copies", 404);
  const next = restoreProfile(current, copy.data, id, newId());
  if (!next) return fail("The family already has the most profiles it can hold. Delete one first.", 409);
  const saved = (await sql()`UPDATE family_data SET data = ${JSON.stringify(next)}::jsonb, updated_at = now() WHERE user_id = ${familyId} AND updated_at = ${updatedAt}::timestamptz RETURNING 1`) as unknown[];
  if (!saved.length) return fail("Busy, try again", 409);
  return Response.json({ ok: true, name: found.name }, { headers: noStore });
}
