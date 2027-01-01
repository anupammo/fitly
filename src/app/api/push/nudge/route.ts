// Sends a reminder from one family member to another's phone. Only works within the sender's
// own family, and only to a profile linked to a Google account that has turned reminders on.
import { limited, tooMany } from "@/lib/rateLimit";
import { sql } from "@/lib/db";
import { me } from "@/lib/settingsServer";
import { familyIdFor } from "@/lib/familyAccess";
import { getWebPush, pushEnabled } from "@/lib/webpush";
import { cleanRemind, safeRemindUrl } from "@/lib/remind";
import { notifyIcon } from "@/lib/notifyIcon";
import type { FamilyState } from "@/lib/family";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const reply = (body: object, status = 200) => Response.json(body, { status, headers: noStore });

type Sub = { endpoint: string; p256dh: string; auth: string };

export async function POST(req: Request) {
  const u = await me();
  if (!u) return reply({ error: "Not signed in", reason: "signin" }, 401);
  if (!pushEnabled()) return reply({ sent: 0, reason: "push-off" });
  if (await limited(req, "nudge", 20, 3600, u.id)) return tooMany();
  const body = ((await req.json().catch(() => ({}))) ?? {}) as { memberId?: unknown; text?: unknown; url?: unknown; from?: unknown; kind?: unknown };
  const text = cleanRemind(body.text);
  if (typeof body.memberId !== "string" || !text) return reply({ error: "Bad request" }, 400);

  const familyId = await familyIdFor(u.id);
  const rows = (await sql()`SELECT data FROM family_data WHERE user_id = ${familyId}`) as { data: FamilyState }[];
  const member = rows[0]?.data?.members?.find((m) => m.id === body.memberId);
  if (!member) return reply({ sent: 0, reason: "not-synced" });
  if (!member.account) return reply({ sent: 0, reason: "no-account" });
  if (member.account === u.id) return reply({ sent: 0, reason: "self" });

  const subs = (await sql()`SELECT endpoint, p256dh, auth FROM push_subs WHERE user_id = ${member.account}`) as Sub[];
  if (!subs.length) return reply({ sent: 0, reason: "no-phone" });

  const from = (cleanRemind(body.from) || u.name || "Family").split(" ")[0].slice(0, 40);
  const kind = typeof body.kind === "string" ? body.kind.replace(/[^a-z]/g, "").slice(0, 12) : "";
  const icon = notifyIcon(`fam-${kind}`, `${kind} ${text}`) ?? "/icons/notify/family.png";
  const payload = JSON.stringify({ title: `🔔 ${from}`, body: text, url: safeRemindUrl(body.url), tag: `fam-${u.id.slice(0, 12)}`, icon });
  const wp = getWebPush();
  const gone: string[] = [];
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600, urgency: "high" });
        sent++;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) gone.push(s.endpoint);
      }
    }),
  );
  if (gone.length) await sql()`DELETE FROM push_subs WHERE endpoint = ANY(${gone})`;
  return reply(sent ? { sent } : { sent: 0, reason: "no-phone" });
}
