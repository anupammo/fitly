// The key that locks this family's backup files. One random key per family, kept on the server,
// so a backup file can only be opened by Fitly while signed in to an account in that family.
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { familyIdFor } from "@/lib/familyAccess";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, private" };

export async function GET() {
  const me = await currentUserId();
  if (!me) return Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });
  const familyId = await familyIdFor(me);
  const fresh = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64");
  await sql()`INSERT INTO backup_keys (family_id, key) VALUES (${familyId}, ${fresh}) ON CONFLICT (family_id) DO NOTHING`;
  const rows = (await sql()`SELECT key FROM backup_keys WHERE family_id = ${familyId}`) as { key: string }[];
  return Response.json({ key: rows[0].key }, { headers: noStore });
}
