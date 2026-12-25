// Who shares this family, and removing someone (or leaving).
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { familyIdFor, familyPeople } from "@/lib/familyAccess";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  const me = await currentUserId();
  if (!me) return Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });
  const familyId = await familyIdFor(me);
  return Response.json({ owner: familyId === me, people: await familyPeople(familyId, me) }, { headers: noStore });
}

/** Body { userId }: the owner removes someone, or anyone removes themselves (leave). */
export async function DELETE(req: Request) {
  const me = await currentUserId();
  if (!me) return Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });
  const { userId } = ((await req.json().catch(() => ({}))) ?? {}) as { userId?: string };
  const target = typeof userId === "string" && userId ? userId : me;
  const familyId = await familyIdFor(me);
  if (target === familyId) return Response.json({ error: "The family owner cannot leave. Delete the cloud copy instead." }, { status: 400, headers: noStore });
  if (target !== me && familyId !== me) return Response.json({ error: "Only the person who invited can remove others" }, { status: 403, headers: noStore });
  // The person leaving keeps a copy of the family as their own.
  await sql()`
    INSERT INTO family_data (user_id, data)
    SELECT ${target}, data FROM family_data WHERE user_id = ${familyId}
    ON CONFLICT (user_id) DO NOTHING`;
  await sql()`DELETE FROM family_access WHERE user_id = ${target} AND family_id = ${familyId}`;
  return Response.json({ ok: true }, { headers: noStore });
}
