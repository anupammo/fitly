// Report photos and PDFs for the health file. Only people sharing the family can upload, open or
// delete them. Checked by type and first bytes; 3.5 MB each, 50 MB and 300 files per family.
import { limited, tooMany } from "@/lib/rateLimit";
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { familyIdFor } from "@/lib/familyAccess";
import { FILE_ID } from "@/lib/medical";

export const dynamic = "force-dynamic";
const MAX = 3_500_000;
const FAMILY_BYTES = 50_000_000;
const FAMILY_FILES = 300;
const noStore = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => Response.json({ error }, { status, headers: noStore });

/** The first bytes each allowed type starts with. */
function sniff(b: Uint8Array): string | null {
  const at = (i: number, ...xs: number[]) => xs.every((x, j) => b[i + j] === x);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  if (at(0, 0x25, 0x50, 0x44, 0x46)) return "application/pdf";
  return null;
}

async function who(params: Promise<{ id: string }>) {
  const me = await currentUserId();
  const { id } = await params;
  if (!me) return { error: fail("Not signed in", 401) };
  if (!FILE_ID.test(id)) return { error: fail("Not found", 404) };
  return { me, id, familyId: await familyIdFor(me) };
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const w = await who(params);
  if ("error" in w) return w.error;
  if (await limited(req, "files", 60, 3600, w.me)) return tooMany();
  const member = new URL(req.url).searchParams.get("m") ?? "";
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(member)) return fail("Pick a profile");
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return fail("Each file can be up to 3.5 MB.", 413);
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length || bytes.length > MAX) return fail("Each file can be up to 3.5 MB.", 413);
  const mime = sniff(bytes);
  if (!mime) return fail("Only photos (JPG, PNG, WebP) and PDFs can be attached.", 415);
  const use = (await sql()`SELECT count(*)::int AS n, coalesce(sum(size), 0)::bigint AS b FROM health_files WHERE family_id = ${w.familyId}`) as { n: number; b: string }[];
  if (use[0].n >= FAMILY_FILES || Number(use[0].b) + bytes.length > FAMILY_BYTES)
    return fail("Your family's report storage is full (50 MB). Delete old report photos first.", 507);
  const b64 = Buffer.from(bytes).toString("base64");
  const saved = (await sql()`
    INSERT INTO health_files (id, family_id, member_id, mime, size, bytes, created_by)
    VALUES (${w.id}, ${w.familyId}, ${member}, ${mime}, ${bytes.length}, decode(${b64}, 'base64'), ${w.me})
    ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id WHERE health_files.family_id = ${w.familyId}
    RETURNING id`) as unknown[];
  if (!saved.length) return fail("Not found", 404);
  return Response.json({ ok: true, mime, size: bytes.length }, { headers: noStore });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const w = await who(params);
  if ("error" in w) return w.error;
  const rows = (await sql()`SELECT mime, encode(bytes, 'base64') AS b64 FROM health_files WHERE id = ${w.id} AND family_id = ${w.familyId}`) as { mime: string; b64: string }[];
  if (!rows.length) return fail("Not found", 404);
  return new Response(Buffer.from(rows[0].b64, "base64"), {
    headers: {
      "Content-Type": rows[0].mime,
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const w = await who(params);
  if ("error" in w) return w.error;
  await sql()`DELETE FROM health_files WHERE id = ${w.id} AND family_id = ${w.familyId}`;
  return Response.json({ ok: true }, { headers: noStore });
}
