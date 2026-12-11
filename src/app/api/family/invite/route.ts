// Creates a link that lets another Google account share this family.
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { familyIdFor, inviteCode } from "@/lib/familyAccess";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST() {
  const me = await currentUserId();
  if (!me) return Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });
  const familyId = await familyIdFor(me);
  const code = inviteCode();
  await sql()`DELETE FROM family_invites WHERE expires_at < now()`;
  await sql()`INSERT INTO family_invites (code, family_id, created_by, expires_at) VALUES (${code}, ${familyId}, ${me}, now() + interval '7 days')`;
  return Response.json({ code }, { headers: noStore });
}
