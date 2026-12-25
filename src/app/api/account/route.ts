// Delete my account: everything Fitly keeps about me on the server, then the sign-in itself.
// The owner's family copy goes; people who joined keep their own copy of it (as if they left).
// Someone who joined leaves the family and is unlinked from their profile in it.
import { currentUserId, getAuth } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { familyIdFor } from "@/lib/familyAccess";
import { limited } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, private" };

type Fam = { members?: { account?: string; photo?: string; linkedAt?: string }[] } & Record<string, unknown>;

export async function DELETE(req: Request) {
  const me = await currentUserId();
  if (!me) return Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });
  if (await limited(req, "account-delete", 5, 3600, me)) return Response.json({ error: "Too many tries. Wait an hour and try again." }, { status: 429, headers: noStore });
  const body = ((await req.json().catch(() => ({}))) ?? {}) as { confirm?: string };
  if (body.confirm !== "DELETE") return Response.json({ error: "Confirm by sending DELETE" }, { status: 400, headers: noStore });

  const familyId = await familyIdFor(me);
  const db = sql();
  if (familyId === me) {
    // Everyone who joined keeps a copy of the family as their own, then the shared copy goes.
    await db`
      INSERT INTO family_data (user_id, data)
      SELECT a.user_id, d.data FROM family_access a JOIN family_data d ON d.user_id = a.family_id
      WHERE a.family_id = ${me}
      ON CONFLICT (user_id) DO NOTHING`;
    await db`DELETE FROM family_access WHERE family_id = ${me}`;
    await db`DELETE FROM family_invites WHERE family_id = ${me}`;
    await db`DELETE FROM backup_keys WHERE family_id = ${me}`;
  } else {
    // Unlink me from my profile in the family I joined, then leave it.
    const rows = (await db`SELECT data FROM family_data WHERE user_id = ${familyId}`) as { data: Fam }[];
    const data = rows[0]?.data;
    if (data?.members?.some((m) => m.account === me)) {
      const at = new Date().toISOString();
      const members = data.members.map((m) => {
        if (m.account !== me) return m;
        const { account: _a, photo: _p, ...rest } = m;
        return { ...rest, linkedAt: at };
      });
      await db`UPDATE family_data SET data = ${JSON.stringify({ ...data, members })}::jsonb, updated_at = now() WHERE user_id = ${familyId}`;
    }
    await db`DELETE FROM family_access WHERE user_id = ${me}`;
  }
  await db`DELETE FROM family_invites WHERE created_by = ${me}`;
  await db`DELETE FROM family_data WHERE user_id = ${me}`;
  await db`DELETE FROM family_snapshots WHERE user_id = ${me}`;
  await db`DELETE FROM health_files WHERE family_id = ${me}`;
  await db`DELETE FROM doctor_links WHERE family_id = ${me} OR created_by = ${me}`;
  await db`DELETE FROM user_settings WHERE user_id = ${me}`;
  // Blood donation board: their donor entry, requests and replies.
  await db`DELETE FROM blood_responses WHERE donor_id = ${me} OR request_id IN (SELECT id FROM blood_requests WHERE user_id = ${me})`;
  await db`DELETE FROM blood_requests WHERE user_id = ${me}`;
  await db`DELETE FROM blood_donors WHERE user_id = ${me}`;

  // The sign-in: through Neon Auth first; if that is refused, remove the user row
  // (sessions and linked Google accounts go with it).
  let viaAuth = false;
  try {
    const r = (await getAuth().deleteUser({})) as { error?: unknown } | undefined;
    viaAuth = !r?.error;
  } catch {
    viaAuth = false;
  }
  if (!viaAuth) await db`DELETE FROM neon_auth."user" WHERE id::text = ${me}`;
  return Response.json({ ok: true }, { headers: noStore });
}
