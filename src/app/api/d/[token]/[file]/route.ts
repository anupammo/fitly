// A report photo or PDF opened from a private doctor link: only files the family included.
import { limited, tooMany } from "@/lib/rateLimit";
import { sql } from "@/lib/db";
import { openLink } from "@/lib/doctorLinks";
import { FILE_ID } from "@/lib/medical";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ token: string; file: string }> }) {
  if (await limited(req, "doctor-file", 120, 3600)) return tooMany();
  const { token, file } = await params;
  const gone = new Response("This link has ended", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!FILE_ID.test(file)) return gone;
  const link = await openLink(token);
  if (!link || !link.files.includes(file)) return gone;
  const rows = (await sql()`SELECT mime, encode(bytes, 'base64') AS b64 FROM health_files WHERE id = ${file} AND family_id = ${link.family_id}`) as { mime: string; b64: string }[];
  if (!rows.length) return gone;
  return new Response(Buffer.from(rows[0].b64, "base64"), {
    headers: {
      "Content-Type": rows[0].mime,
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
