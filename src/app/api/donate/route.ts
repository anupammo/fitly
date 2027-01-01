// Blood donation board. Signed-in people can register as donors (blood group, city, phone) and
// post requests for a patient. A request is shown only to registered donors in the same city whose
// blood suits the patient, with the requester's phone (they agree to that when posting). A donor's
// phone is shared only with that requester, and only after the donor taps "I can donate".
// Matching donors with reminders on get a notification. Requests close after the date needed.
import { limited, tooMany } from "@/lib/rateLimit";
import { sql } from "@/lib/db";
import { me } from "@/lib/settingsServer";
import { getWebPush, pushEnabled } from "@/lib/webpush";
import { CAN_RECEIVE_FROM, canGiveTo, cityLabel, cleanDonor, cleanRequest, isGroup } from "@/lib/donate";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const reply = (body: object, status = 200) => Response.json(body, { status, headers: noStore });
const today = () => new Date().toISOString().slice(0, 10);
const HIDE_AFTER_REPORTS = 3;

type Donor = { user_id: string; name: string; blood_group: string; city: string; phone: string; available: boolean; last_donated: string | null; gap_days: number };
type Req = { id: string; user_id: string; patient: string; blood_group: string; units: number; city: string; hospital: string; phone: string; note: string | null; needed_by: string; status: string; created_at: string };

async function myDonor(uid: string) {
  const rows = (await sql()`SELECT user_id, name, blood_group, city, phone, available, last_donated::text AS last_donated, gap_days FROM blood_donors WHERE user_id = ${uid}`) as Donor[];
  return rows[0] ?? null;
}

export async function GET(req: Request) {
  const u = await me();
  if (!u) return reply({ error: "Not signed in" }, 401);
  if (await limited(req, "donate-get", 120, 600, u.id)) return tooMany();
  const donor = await myDonor(u.id);
  const db = sql();
  await db`UPDATE blood_requests SET status = 'closed' WHERE status = 'open' AND expires_at < now()`;

  // My own requests, with the donors who offered to help.
  const mine = (await db`SELECT id, user_id, patient, blood_group, units, city, hospital, phone, note, needed_by::text AS needed_by, status, created_at::text AS created_at FROM blood_requests WHERE user_id = ${u.id} ORDER BY created_at DESC LIMIT 10`) as Req[];
  const ids = mine.map((r) => r.id);
  const helpers = ids.length
    ? ((await db`SELECT r.request_id, d.name, d.blood_group, d.phone, r.created_at::text AS at FROM blood_responses r JOIN blood_donors d ON d.user_id = r.donor_id WHERE r.kind = 'help' AND r.request_id = ANY(${ids}) ORDER BY r.created_at`) as { request_id: string; name: string; blood_group: string; phone: string; at: string }[])
    : [];
  const donorsNear = async (city: string, group: string) =>
    Number(((await db`SELECT count(*)::int AS n FROM blood_donors WHERE city = ${city} AND available AND blood_group = ANY(${CAN_RECEIVE_FROM[group as keyof typeof CAN_RECEIVE_FROM] ?? []}) AND user_id <> ${u.id}`) as { n: number }[])[0]?.n ?? 0);
  const myRequests = await Promise.all(
    mine.map(async (r) => ({
      id: r.id, patient: r.patient, group: r.blood_group, units: r.units, city: cityLabel(r.city), hospital: r.hospital, note: r.note, neededBy: r.needed_by, status: r.status,
      donorsNear: r.status === "open" ? await donorsNear(r.city, r.blood_group) : 0,
      helpers: helpers.filter((h) => h.request_id === r.id).map((h) => ({ name: h.name, group: h.blood_group, phone: h.phone, at: h.at })),
    })),
  );

  // Requests a registered, available donor can answer.
  let nearby: object[] = [];
  if (donor?.available && isGroup(donor.blood_group)) {
    const groups = canGiveTo(donor.blood_group);
    const rows = (await db`SELECT q.id, q.patient, q.blood_group, q.units, q.city, q.hospital, q.phone, q.note, q.needed_by::text AS needed_by, q.created_at::text AS created_at,
        EXISTS (SELECT 1 FROM blood_responses r WHERE r.request_id = q.id AND r.donor_id = ${u.id} AND r.kind = 'help') AS helped
      FROM blood_requests q WHERE q.status = 'open' AND q.city = ${donor.city} AND q.blood_group = ANY(${groups}) AND q.user_id <> ${u.id} AND q.reports < ${HIDE_AFTER_REPORTS}
        AND NOT EXISTS (SELECT 1 FROM blood_responses r WHERE r.request_id = q.id AND r.donor_id = ${u.id} AND r.kind = 'report')
      ORDER BY q.needed_by, q.created_at DESC LIMIT 20`) as (Req & { helped: boolean })[];
    nearby = rows.map((r) => ({ id: r.id, patient: r.patient, group: r.blood_group, units: r.units, city: cityLabel(r.city), hospital: r.hospital, phone: r.phone, note: r.note, neededBy: r.needed_by, helped: r.helped }));
  }
  const total = Number(((await db`SELECT count(*)::int AS n FROM blood_donors WHERE available`) as { n: number }[])[0]?.n ?? 0);
  return reply({
    donor: donor && { name: donor.name, group: donor.blood_group, city: cityLabel(donor.city), phone: donor.phone, available: donor.available, lastDonated: donor.last_donated },
    myRequests, nearby, donors: total, today: today(),
  });
}

export async function POST(req: Request) {
  const u = await me();
  if (!u) return reply({ error: "Not signed in" }, 401);
  if (await limited(req, "donate", 40, 3600, u.id)) return tooMany();
  const body = ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
  const db = sql();
  const action = body.action;

  if (action === "register") {
    const d = cleanDonor(body, today());
    if (!d) return reply({ error: "Check the name, blood group, city and phone." }, 400);
    await db`INSERT INTO blood_donors (user_id, name, blood_group, city, phone, available, last_donated, gap_days)
      VALUES (${u.id}, ${d.name}, ${d.group}, ${d.city}, ${d.phone}, ${d.available}, ${d.lastDonated}, ${d.gapDays})
      ON CONFLICT (user_id) DO UPDATE SET name = EXCLUDED.name, blood_group = EXCLUDED.blood_group, city = EXCLUDED.city, phone = EXCLUDED.phone,
        available = EXCLUDED.available, last_donated = EXCLUDED.last_donated, gap_days = EXCLUDED.gap_days, updated_at = now()`;
    return reply({ ok: true });
  }
  if (action === "unregister") {
    await db`DELETE FROM blood_responses WHERE donor_id = ${u.id} AND kind = 'help'`;
    await db`DELETE FROM blood_donors WHERE user_id = ${u.id}`;
    return reply({ ok: true });
  }
  if (action === "request") {
    if (await limited(req, "blood-req", 3, 86400, u.id)) return reply({ error: "You can post 3 requests a day." }, 429);
    const r = cleanRequest(body, today());
    if (!r) return reply({ error: "Check the blood group, units, hospital, city, phone and date (within 14 days)." }, 400);
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    await db`INSERT INTO blood_requests (id, user_id, patient, blood_group, units, city, hospital, phone, note, needed_by, expires_at)
      VALUES (${id}, ${u.id}, ${r.patient}, ${r.group}, ${r.units}, ${r.city}, ${r.hospital}, ${r.phone}, ${r.note || null}, ${r.neededBy}, (${r.neededBy}::date + interval '1 day 12 hours'))`;
    const notified = await notifyDonors(u.id, id, r.group, r.city, r.hospital);
    return reply({ ok: true, id, notified });
  }
  const id = typeof body.id === "string" ? body.id.slice(0, 32) : "";
  if (!id) return reply({ error: "Bad request" }, 400);
  if (action === "close") {
    await db`UPDATE blood_requests SET status = 'closed' WHERE id = ${id} AND user_id = ${u.id}`;
    return reply({ ok: true });
  }
  if (action === "help" || action === "unhelp" || action === "report") {
    const q = ((await db`SELECT user_id, blood_group, city, status FROM blood_requests WHERE id = ${id}`) as Pick<Req, "user_id" | "blood_group" | "city" | "status">[])[0];
    if (!q || q.status !== "open" || q.user_id === u.id) return reply({ error: "This request is closed." }, 404);
    if (action === "report") {
      const added = (await db`INSERT INTO blood_responses (request_id, donor_id, kind) VALUES (${id}, ${u.id}, 'report') ON CONFLICT DO NOTHING RETURNING 1`) as unknown[];
      if (added.length) await db`UPDATE blood_requests SET reports = reports + 1 WHERE id = ${id}`;
      return reply({ ok: true });
    }
    const donor = await myDonor(u.id);
    if (!donor || !isGroup(donor.blood_group) || !CAN_RECEIVE_FROM[q.blood_group as keyof typeof CAN_RECEIVE_FROM]?.includes(donor.blood_group) || donor.city !== q.city)
      return reply({ error: "Register as a donor in this city with a suitable blood group first." }, 403);
    if (action === "unhelp") {
      await db`DELETE FROM blood_responses WHERE request_id = ${id} AND donor_id = ${u.id} AND kind = 'help'`;
      return reply({ ok: true });
    }
    const added = (await db`INSERT INTO blood_responses (request_id, donor_id, kind) VALUES (${id}, ${u.id}, 'help') ON CONFLICT DO NOTHING RETURNING 1`) as unknown[];
    if (added.length) await pushTo([q.user_id], { title: "🩸 A donor can help", body: `${donor.name} (${donor.blood_group}) offered to donate. Open Fitly to call.`, url: "/donate", tag: `blood-${id}` });
    return reply({ ok: true });
  }
  return reply({ error: "Bad request" }, 400);
}

async function notifyDonors(requester: string, id: string, group: string, city: string, hospital: string) {
  const groups = CAN_RECEIVE_FROM[group as keyof typeof CAN_RECEIVE_FROM] ?? [];
  const donors = (await sql()`SELECT user_id FROM blood_donors WHERE city = ${city} AND available AND blood_group = ANY(${groups}) AND user_id <> ${requester}
    AND (last_donated IS NULL OR last_donated + gap_days <= current_date) LIMIT 60`) as { user_id: string }[];
  return pushTo(donors.map((d) => d.user_id), { title: `🩸 ${group} blood needed in ${cityLabel(city)}`, body: `At ${hospital}. Can you help? Tap to see the request.`, url: "/donate", tag: `blood-${id}` });
}

async function pushTo(users: string[], msg: { title: string; body: string; url: string; tag: string }) {
  if (!users.length || !pushEnabled()) return 0;
  const subs = (await sql()`SELECT endpoint, p256dh, auth FROM push_subs WHERE user_id = ANY(${users})`) as { endpoint: string; p256dh: string; auth: string }[];
  const wp = getWebPush();
  const payload = JSON.stringify({ ...msg, icon: "/icons/notify/family.png" });
  const gone: string[] = [];
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 12 * 3600, urgency: "high" });
        sent++;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) gone.push(s.endpoint);
      }
    }),
  );
  if (gone.length) await sql()`DELETE FROM push_subs WHERE endpoint = ANY(${gone})`;
  return sent;
}
