// Called every 15 minutes by a Neon scheduled function. Sends the reminders due in this
// quarter hour to every phone that asked for them. Safe to call twice for the same slot.
import { sql } from "@/lib/db";
import { currentSlot, type PushEntry } from "@/lib/push";
import { getWebPush, pushEnabled } from "@/lib/webpush";
import { logOps, opsTick } from "@/lib/ops";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Sub = { endpoint: string; p256dh: string; auth: string; schedule: PushEntry[] };

/** Constant-time comparison, so the secret can't be guessed from response timing. */
function sameText(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export async function POST(req: Request) {
  const secret = process.env.PUSH_TICK_SECRET;
  if (!secret || !sameText(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return new Response("Forbidden", { status: 403 });
  const ops = await opsTick();
  if (!pushEnabled()) return Response.json({ sent: 0, reason: "push not configured", ops });

  const now = new Date();
  const slot = new URL(req.url).searchParams.get("slot") ?? currentSlot(now);
  const key = `${now.toISOString().slice(0, 10)}T${slot}`;
  // Claim the slot first so a repeated call never sends twice.
  const subs = (await sql()`
    UPDATE push_subs SET last_sent = ${key}
    WHERE ${slot} = ANY(slots) AND last_sent IS DISTINCT FROM ${key}
    RETURNING endpoint, p256dh, auth, schedule`) as Sub[];

  const wp = getWebPush();
  let sent = 0;
  let failed = 0;
  const gone: string[] = [];
  // At most 50 phones at a time, so thousands of subscribers don't open thousands of connections at once.
  const send = async (s: Sub) => {
    for (const e of s.schedule.filter((x) => x.slot === slot && (!x.on || x.on === key.slice(0, 10)))) {
      try {
        await wp.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: e.title, body: e.body, url: e.url, tag: e.id }),
          { TTL: 30 * 60, urgency: e.id.startsWith("w-") ? "high" : "normal", topic: e.id.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || undefined },
        );
        sent++;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) gone.push(s.endpoint);
        else failed++;
        break;
      }
    }
  };
  for (let i = 0; i < subs.length; i += 50) await Promise.all(subs.slice(i, i + 50).map(send));
  if (gone.length) await sql()`DELETE FROM push_subs WHERE endpoint = ANY(${gone})`;
  if (failed) await logOps("push-fail", `${failed} of ${subs.length} phones at ${slot}`);
  return Response.json({ slot, phones: subs.length, sent, removed: gone.length, ops });
}
