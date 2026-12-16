// Who can open the owner area. Admins add or remove others by Google email; nobody can remove
// themselves, and there is always at least one admin left. Every change is in the audit log.
import { audit, currentAdmin, hidden, noStore } from "@/lib/adminServer";
import { loadAdmins } from "@/lib/adminData";
import { sql } from "@/lib/db";
import { limited, tooMany } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
const MAX_ADMINS = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function body(req: Request) {
  const b = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : "";
  return EMAIL.test(email) && email.length <= 120 ? email : null;
}

export async function GET() {
  if (!(await currentAdmin())) return hidden();
  return Response.json(await loadAdmins(), { headers: noStore });
}

export async function POST(req: Request) {
  const a = await currentAdmin();
  if (!a) return hidden();
  if (await limited(req, "admin-admins", 20, 3600, a.id)) return tooMany();
  const email = await body(req);
  if (!email) return Response.json({ error: "Enter a valid Google email address." }, { status: 400, headers: noStore });
  const [{ n }] = (await sql()`SELECT count(*)::int AS n FROM admins`) as { n: number }[];
  if (n >= MAX_ADMINS) return Response.json({ error: `At most ${MAX_ADMINS} admins.` }, { status: 400, headers: noStore });
  await sql()`INSERT INTO admins (email, added_by) VALUES (${email}, ${a.email}) ON CONFLICT (email) DO NOTHING`;
  await audit(a, "add-admin", { email });
  return Response.json(await loadAdmins(), { headers: noStore });
}

export async function DELETE(req: Request) {
  const a = await currentAdmin();
  if (!a) return hidden();
  if (await limited(req, "admin-admins", 20, 3600, a.id)) return tooMany();
  const email = await body(req);
  if (!email) return Response.json({ error: "Enter a valid Google email address." }, { status: 400, headers: noStore });
  if (email === a.email) return Response.json({ error: "You can't remove yourself. Ask another admin." }, { status: 400, headers: noStore });
  const gone = (await sql()`DELETE FROM admins WHERE email = ${email} AND (SELECT count(*) FROM admins) > 1 RETURNING email`) as unknown[];
  if (gone.length) await audit(a, "remove-admin", { email });
  return Response.json(await loadAdmins(), { headers: noStore });
}
