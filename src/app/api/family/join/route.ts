// Accepts an invite: this account starts sharing the inviter's family. Anything this account
// already had in the cloud is merged into it, so nothing is lost.
import { limited, tooMany } from "@/lib/rateLimit";
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { dailyCopy, familyIdFor } from "@/lib/familyAccess";
import { linkAccount, MAX_MEMBERS, mergeFamily, parseFamily, type FamilyState } from "@/lib/family";
import { cleanUpload } from "@/lib/familyGuard";

/** Google accounts that can share one family (the owner included). */
const MAX_PEOPLE = MAX_MEMBERS;

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => Response.json({ error }, { status, headers: noStore });

export async function POST(req: Request) {
  const me = await currentUserId();
  if (!me) return fail("Not signed in", 401);
  if (await limited(req, "join", 10, 3600, me)) return tooMany();
  const { code } = ((await req.json().catch(() => ({}))) ?? {}) as { code?: string };
  if (typeof code !== "string" || !/^[a-z0-9]{6,32}$/.test(code)) return fail("This invite link is not valid.");
  const inv = (await sql()`SELECT family_id, member_id FROM family_invites WHERE code = ${code} AND expires_at > now()`) as { family_id: string; member_id: string | null }[];
  if (!inv.length) return fail("This invite has expired or was already used. Ask for a new link.", 410);
  const familyId = inv[0].family_id;
  const memberId = inv[0].member_id;

  const current = await familyIdFor(me);
  if (current === familyId) {
    // Already in this family: a profile invite still links this account to that profile.
    const linked = memberId && familyId !== me ? await linkProfile(familyId, memberId, me) : null;
    return Response.json({ ok: true, already: true, memberId: linked }, { headers: noStore });
  }
  if (current !== me) return fail("You already share another family. Leave it first on the Account screen.", 409);
  const people = (await sql()`SELECT count(*)::int AS n FROM family_access WHERE family_id = ${familyId}`) as { n: number }[];
  if ((people[0]?.n ?? 0) + 1 >= MAX_PEOPLE) return fail("This family already has the most people it can share with.", 409);
  const sharing = (await sql()`SELECT 1 FROM family_access WHERE family_id = ${me} LIMIT 1`) as unknown[];
  if (sharing.length) return fail("Others already share your family, so you cannot join another one.", 409);

  // Each link lets one person in: it stops working once used, so a forwarded link is harmless.
  const used = (await sql()`DELETE FROM family_invites WHERE code = ${code} AND expires_at > now() RETURNING code`) as unknown[];
  if (!used.length) return fail("This invite was already used. Ask for a new link.", 410);

  // Fold this account's own cloud copy into the family it is joining.
  const mine = (await sql()`SELECT data FROM family_data WHERE user_id = ${me}`) as { data: FamilyState }[];
  if (mine.length) {
    await dailyCopy(familyId).catch(() => {});
    const theirs = (await sql()`SELECT data FROM family_data WHERE user_id = ${familyId}`) as { data: FamilyState }[];
    const own = cleanUpload(mine[0].data) ?? parseFamily(null);
    const merged = theirs.length ? mergeFamily(parseFamily(JSON.stringify(theirs[0].data)), own) : own;
    await sql()`
      INSERT INTO family_data (user_id, data) VALUES (${familyId}, ${JSON.stringify(merged)}::jsonb)
      ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
    await sql()`DELETE FROM family_data WHERE user_id = ${me}`;
  }
  await sql()`INSERT INTO family_access (user_id, family_id) VALUES (${me}, ${familyId}) ON CONFLICT (user_id) DO UPDATE SET family_id = EXCLUDED.family_id, joined_at = now()`;
  const linked = memberId ? await linkProfile(familyId, memberId, me) : null;
  return Response.json({ ok: true, memberId: linked }, { headers: noStore });
}

/** Links this account (and its Google photo) to the invited profile, unlinking it from any other. */
async function linkProfile(familyId: string, memberId: string, userId: string): Promise<string | null> {
  const rows = (await sql()`SELECT data FROM family_data WHERE user_id = ${familyId}`) as { data: FamilyState }[];
  if (!rows.length) return null;
  const fam = parseFamily(JSON.stringify(rows[0].data));
  const target = fam.members.find((m) => m.id === memberId);
  // The "Me" profile always belongs to the family owner.
  if (!target || target.relation === "self") return null;
  const u = (await sql()`SELECT image FROM neon_auth."user" WHERE id::text = ${userId}`) as { image: string | null }[];
  const next = linkAccount(fam, memberId, userId, u[0]?.image ?? null);
  await sql()`UPDATE family_data SET data = ${JSON.stringify({ ...next, savedAt: new Date().toISOString() })}::jsonb, updated_at = now() WHERE user_id = ${familyId}`;
  return memberId;
}
