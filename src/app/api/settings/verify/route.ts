// One-time codes to prove a mobile or WhatsApp number belongs to the signed-in person.
import { sql } from "@/lib/db";
import { checkCode, sendCode, verifyConfigured, type Channel } from "@/lib/verifyPhone";
import { loadRow, me } from "@/lib/settingsServer";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const GAP_SECONDS = 60;
const PER_DAY = 6;

const err = (error: string, status: number) => Response.json({ error }, { status, headers: noStore });

export async function POST(req: Request) {
  const u = await me();
  if (!u) return err("Not signed in", 401);
  if (!verifyConfigured()) return err("Number verification is being set up. Your number is saved for now.", 503);
  const body = (await req.json().catch(() => ({}))) as { action?: string; channel?: string; code?: string };
  const channel: Channel = body.channel === "whatsapp" ? "whatsapp" : "sms";
  const row = await loadRow(u.id);
  const same = row?.prefs?.whatsappSame ?? true;
  const to = channel === "sms" ? row?.phone : same ? row?.phone : row?.whatsapp;
  if (!to) return err("Save the number first.", 400);

  if (body.action === "start") {
    // Rate limit per person: one code a minute, a few a day.
    const ok = (await sql()`UPDATE user_settings SET
        otp_count = CASE WHEN otp_day = CURRENT_DATE THEN otp_count + 1 ELSE 1 END,
        otp_day = CURRENT_DATE, otp_sent_at = now()
      WHERE user_id = ${u.id}
        AND (otp_sent_at IS NULL OR otp_sent_at < now() - make_interval(secs => ${GAP_SECONDS}))
        AND (otp_day IS DISTINCT FROM CURRENT_DATE OR otp_count < ${PER_DAY})
      RETURNING otp_count`) as unknown[];
    if (!ok.length) return err("Please wait a minute before asking for another code. You can ask a few times a day.", 429);
    const problem = await sendCode(to, channel);
    return problem ? err(problem, 502) : Response.json({ sent: true }, { headers: noStore });
  }

  if (body.action === "check") {
    const code = String(body.code ?? "").replace(/\D/g, "");
    if (!/^\d{4,10}$/.test(code)) return err("Enter the code you received.", 400);
    if (!(await checkCode(to, code))) return err("That code is wrong or has expired. Ask for a new one.", 400);
    if (channel === "sms") await sql()`UPDATE user_settings SET phone_verified_at = now() WHERE user_id = ${u.id} AND phone = ${to}`;
    else {
      // A WhatsApp code reaching the number proves the mobile number too when they're the same.
      await sql()`UPDATE user_settings SET whatsapp = ${to}, whatsapp_verified_at = now() WHERE user_id = ${u.id}`;
      if (same) await sql()`UPDATE user_settings SET phone_verified_at = now() WHERE user_id = ${u.id} AND phone = ${to}`;
    }
    return Response.json({ verified: true }, { headers: noStore });
  }
  return err("Unknown action", 400);
}
