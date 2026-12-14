// Saves (or removes) a phone's push subscription with its reminder times as UTC quarter hours.
import { limited, tooMany } from "@/lib/rateLimit";
import { sql } from "@/lib/db";
import { buildSchedule, validEndpoint } from "@/lib/push";
import { pushEnabled } from "@/lib/webpush";
import { me } from "@/lib/settingsServer";
import type { Member, Reminder } from "@/lib/family";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const bad = (error: string, status = 400) => Response.json({ error }, { status, headers: noStore });

type Body = {
  subscription?: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  tzOffset?: unknown;
  reminders?: unknown;
  title?: unknown;
  members?: unknown;
};

async function readBody(req: Request): Promise<Body | null> {
  const text = await req.text();
  if (text.length > 50_000) return null;
  try {
    return JSON.parse(text) as Body;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  if (!pushEnabled()) return bad("Push is not set up", 503);
  if (await limited(req, "push-sub", 30, 600)) return tooMany();
  const body = await readBody(req);
  const sub = body?.subscription;
  const endpoint = sub?.endpoint;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;
  if (!validEndpoint(endpoint) || typeof p256dh !== "string" || typeof auth !== "string" || p256dh.length > 200 || auth.length > 100) return bad("Bad subscription");
  const tz = Number(body?.tzOffset);
  if (!Number.isFinite(tz) || Math.abs(tz) > 14 * 60) return bad("Bad timezone");
  const reminders = (Array.isArray(body?.reminders) ? body.reminders : []).filter(
    (r): r is Reminder => typeof r?.id === "string" && typeof r?.time === "string" && typeof r?.label === "string" && typeof r?.enabled === "boolean",
  );
  const members = (Array.isArray(body?.members) ? body.members : []).filter((m): m is Pick<Member, "id" | "name"> => typeof m?.id === "string" && typeof m?.name === "string");
  const title = typeof body?.title === "string" && body.title.trim() ? body.title.trim() : undefined;
  const schedule = buildSchedule(reminders, members, tz, title);
  const slots = [...new Set(schedule.map((e) => e.slot))];
  // Remember whose phone this is, so family members can send this person a reminder.
  const userId = (await me().catch(() => null))?.id ?? null;
  await sql()`
    INSERT INTO push_subs (endpoint, p256dh, auth, slots, schedule, user_id)
    VALUES (${endpoint}, ${p256dh}, ${auth}, ${slots}, ${JSON.stringify(schedule)}::jsonb, ${userId})
    ON CONFLICT (endpoint) DO UPDATE SET p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, slots = EXCLUDED.slots, schedule = EXCLUDED.schedule, user_id = COALESCE(EXCLUDED.user_id, push_subs.user_id), updated_at = now()`;
  return Response.json({ ok: true, count: schedule.length }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const body = await readBody(req);
  const endpoint = body?.subscription?.endpoint;
  if (!validEndpoint(endpoint)) return bad("Bad subscription");
  await sql()`DELETE FROM push_subs WHERE endpoint = ${endpoint}`;
  return Response.json({ ok: true }, { headers: noStore });
}
