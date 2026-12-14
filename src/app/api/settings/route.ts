// The signed-in person's own settings: language, contact numbers and social profiles.
// Kept apart from the family data, which everyone in the family can read.
import { limited, tooMany } from "@/lib/rateLimit";
import { sql } from "@/lib/db";
import { cleanHandle, normalizePhone, SOCIALS, type SettingsView, type SocialNetwork, type Socials } from "@/lib/settings";
import { verifyConfigured } from "@/lib/verifyPhone";
import { loadRow, me, type Row, type User } from "@/lib/settingsServer";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

function view(u: User, r: Row | null): SettingsView {
  const same = r?.prefs?.whatsappSame ?? true;
  return {
    name: u.name,
    email: u.email,
    emailVerified: Boolean(u.emailVerified),
    image: u.image ?? null,
    lang: r?.lang === "en" || r?.lang === "hi" || r?.lang === "bn" ? r.lang : null,
    phone: r?.phone ?? null,
    phoneVerified: Boolean(r?.phone && r.phone_verified_at),
    whatsapp: same ? r?.phone ?? null : r?.whatsapp ?? null,
    whatsappVerified: Boolean(r?.whatsapp && r.whatsapp_verified_at && (!same || r.whatsapp === r.phone)),
    whatsappSame: same,
    whatsappTips: Boolean(r?.prefs?.whatsappTips),
    socials: r?.socials ?? {},
    verifyAvailable: verifyConfigured(),
  };
}

const unauthorized = () => Response.json({ error: "Not signed in" }, { status: 401, headers: noStore });

export async function GET() {
  const u = await me();
  if (!u) return unauthorized();
  return Response.json(view(u, await loadRow(u.id)), { headers: noStore });
}

type Patch = { lang?: string; phone?: string | null; dial?: string; whatsapp?: string | null; whatsappDial?: string; whatsappSame?: boolean; whatsappTips?: boolean; socials?: Record<string, string> };

export async function PUT(req: Request) {
  const u = await me();
  if (!u) return unauthorized();
  if (await limited(req, "settings", 30, 600, u.id)) return tooMany();
  let body: Patch;
  try {
    body = (await req.json()) as Patch;
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400, headers: noStore });
  }
  const row = await loadRow(u.id);
  const next = {
    lang: row?.lang ?? null,
    phone: row?.phone ?? null,
    phoneAt: row?.phone_verified_at ?? null,
    whatsapp: row?.whatsapp ?? null,
    whatsappAt: row?.whatsapp_verified_at ?? null,
    socials: { ...(row?.socials ?? {}) } as Socials,
    prefs: { whatsappSame: true, ...(row?.prefs ?? {}) },
  };

  if (body.lang !== undefined) next.lang = ["en", "hi", "bn"].includes(body.lang) ? body.lang : null;

  if (body.phone !== undefined) {
    const p = body.phone ? normalizePhone(body.phone, body.dial) : null;
    if (body.phone && !p) return Response.json({ error: "That mobile number doesn't look right." }, { status: 400, headers: noStore });
    if (p !== next.phone) [next.phone, next.phoneAt] = [p, null];
  }
  if (body.whatsappSame !== undefined) next.prefs.whatsappSame = Boolean(body.whatsappSame);
  if (body.whatsappTips !== undefined) next.prefs.whatsappTips = Boolean(body.whatsappTips);
  if (next.prefs.whatsappSame) {
    // Same number: a WhatsApp check of a previous number no longer counts.
    if (next.whatsapp !== next.phone) [next.whatsapp, next.whatsappAt] = [next.phone, null];
  } else if (body.whatsapp !== undefined) {
    const w = body.whatsapp ? normalizePhone(body.whatsapp, body.whatsappDial) : null;
    if (body.whatsapp && !w) return Response.json({ error: "That WhatsApp number doesn't look right." }, { status: 400, headers: noStore });
    if (w !== next.whatsapp) [next.whatsapp, next.whatsappAt] = [w, null];
  }

  if (body.socials && typeof body.socials === "object") {
    for (const net of Object.keys(SOCIALS) as SocialNetwork[]) {
      if (!(net in body.socials)) continue;
      const raw = String(body.socials[net] ?? "");
      if (!raw.trim()) {
        delete next.socials[net];
        continue;
      }
      const h = cleanHandle(net, raw);
      if (!h) return Response.json({ error: `That ${SOCIALS[net].label} profile doesn't look right.` }, { status: 400, headers: noStore });
      next.socials[net] = h;
    }
  }

  await sql()`INSERT INTO user_settings (user_id, lang, phone, phone_verified_at, whatsapp, whatsapp_verified_at, socials, prefs, updated_at)
    VALUES (${u.id}, ${next.lang}, ${next.phone}, ${next.phoneAt}, ${next.whatsapp}, ${next.whatsappAt}, ${JSON.stringify(next.socials)}::jsonb, ${JSON.stringify(next.prefs)}::jsonb, now())
    ON CONFLICT (user_id) DO UPDATE SET lang = EXCLUDED.lang, phone = EXCLUDED.phone, phone_verified_at = EXCLUDED.phone_verified_at,
      whatsapp = EXCLUDED.whatsapp, whatsapp_verified_at = EXCLUDED.whatsapp_verified_at, socials = EXCLUDED.socials, prefs = EXCLUDED.prefs, updated_at = now()`;
  return Response.json(view(u, await loadRow(u.id)), { headers: noStore });
}

/** Forget the contact numbers and social profiles (the account itself stays). */
export async function DELETE() {
  const u = await me();
  if (!u) return unauthorized();
  await sql()`DELETE FROM user_settings WHERE user_id = ${u.id}`;
  return Response.json(view(u, null), { headers: noStore });
}
