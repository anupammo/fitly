// Creates a link that lets another Google account share this family.
import { limited, tooMany } from "@/lib/rateLimit";
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { familyIdFor, inviteCode } from "@/lib/familyAccess";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  const me = await currentUserId();
  if (!me) return Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });
  if (await limited(req, "invite", 20, 3600, me)) return tooMany();
  const familyId = await familyIdFor(me);
  // An invite can be for one profile ("Invite Priya"): whoever opens it is linked to that profile.
  const body = ((await req.json().catch(() => ({}))) ?? {}) as { memberId?: unknown };
  const memberId = typeof body.memberId === "string" && /^[a-z0-9-]{1,40}$/i.test(body.memberId) ? body.memberId : null;
  const code = inviteCode();
  await sql()`DELETE FROM family_invites WHERE expires_at < now()`;
  await sql()`INSERT INTO family_invites (code, family_id, created_by, expires_at, member_id) VALUES (${code}, ${familyId}, ${me}, now() + interval '7 days', ${memberId})`;
  return Response.json({ code }, { headers: noStore });
}
