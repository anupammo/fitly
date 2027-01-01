// Help and feedback messages, and crash reports from error screens. Anyone may send (signed in or not);
// rate limited per person or IP. Read them with SQL: SELECT * FROM feedback ORDER BY created_at DESC.
import { currentUserId } from "@/lib/auth/server";
import { sql } from "@/lib/db";
import { limited, tooMany } from "@/lib/rateLimit";
import { logOps } from "@/lib/ops";

export const dynamic = "force-dynamic";
const KINDS = new Set(["idea", "problem", "praise", "crash"]);

export async function POST(req: Request) {
  const me = await currentUserId().catch(() => null);
  if (await limited(req, "feedback", 10, 3600, me)) return tooMany();
  const body = ((await req.json().catch(() => null)) ?? {}) as { kind?: string; message?: string; page?: string; lang?: string };
  const kind = typeof body.kind === "string" && KINDS.has(body.kind) ? body.kind : null;
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
  if (!kind || message.length < 3) return Response.json({ error: "Write a few words first." }, { status: 400 });
  const page = typeof body.page === "string" ? body.page.slice(0, 200) : null;
  const lang = typeof body.lang === "string" ? body.lang.slice(0, 8) : null;
  const ua = req.headers.get("user-agent")?.slice(0, 300) ?? null;
  try {
    await sql()`INSERT INTO feedback (user_id, kind, message, page, lang, ua) VALUES (${me}, ${kind}, ${message}, ${page}, ${lang}, ${ua})`;
  } catch {
    return Response.json({ error: "Could not save. Please try again later." }, { status: 503 });
  }
  if (kind === "crash") await logOps("crash", `${page ?? ""} ${message.slice(0, 200)}`);
  return Response.json({ ok: true });
}
