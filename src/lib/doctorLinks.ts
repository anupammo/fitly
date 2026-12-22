// Private doctor links: a read-only copy of one person's health summary that a doctor can open
// without an app or sign-in, until it expires or the family stops it. Only a hash of the secret
// part of the link is stored. Server only.
import { createHash, randomBytes } from "node:crypto";
import { cleanUpload } from "./familyGuard";
import type { Member } from "./family";

export const LINK_DAYS = [1, 7, 30] as const;
/** Live links a family can have at once. */
export const MAX_LINKS = 20;
/** Largest stored copy (characters of JSON). */
export const MAX_COPY = 300_000;
export const TOKEN = /^[A-Za-z0-9_-]{32}$/;
export const LINK_ID = /^d[a-z0-9]{10}$/;

export const newToken = () => randomBytes(24).toString("base64url");
export const newLinkId = () => `d${randomBytes(8).toString("hex").slice(0, 10)}`;
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** The fields the summary shows; everything else (account, photo, routine...) stays at home. */
const KEEP = ["id", "name", "birthYear", "birthDate", "sex", "heightCm", "weightKg", "waistCm", "conditions", "meds", "createdAt"] as const;

/** A doctor's copy of one profile, cleaned; null when it is not a profile. Report files are
 *  kept only when `files` is true and they are in `cloudFiles` (stored for this family). */
export function doctorCopy(raw: unknown, withFiles: (id: string) => boolean): Member | null {
  const fam = cleanUpload({ version: 1, members: [raw] });
  const m = fam?.members[0];
  if (!m) return null;
  const out: Record<string, unknown> = {};
  for (const k of KEEP) if (m[k] !== undefined) out[k] = m[k];
  if (m.medical) {
    const { hide: _hide, updatedAt: _u, ...medical } = m.medical as Record<string, unknown> & { entries?: { files?: { id: string }[] }[] };
    void _hide;
    void _u;
    if (Array.isArray(medical.entries))
      medical.entries = medical.entries.map((e) => {
        const files = (e.files ?? []).filter((f) => withFiles(f.id));
        const { files: _f, ...rest } = e;
        void _f;
        return files.length ? { ...rest, files } : rest;
      });
    out.medical = medical;
  }
  return out as unknown as Member;
}

/** Report file ids listed in a profile's health history. */
export const fileIds = (raw: unknown): string[] => {
  const entries = (raw as { medical?: { entries?: { files?: { id?: unknown }[] }[] } })?.medical?.entries;
  if (!Array.isArray(entries)) return [];
  return [...new Set(entries.flatMap((e) => (Array.isArray(e?.files) ? e.files.map((f) => f?.id).filter((x): x is string => typeof x === "string") : [])))].slice(0, 200);
};

export type OpenLink = { id: string; family_id: string; member_id: string; data: Member; files: string[]; created_at: string | Date; expires_at: string | Date };

/** The link for this token while it works; null once stopped, expired or unknown. */
export async function openLink(token: string, count = false): Promise<OpenLink | null> {
  if (!TOKEN.test(token)) return null;
  const { sql } = await import("./db");
  const rows = (count
    ? await sql()`UPDATE doctor_links SET views = views + 1, last_view = now() WHERE token_hash = ${hashToken(token)} AND NOT revoked AND expires_at > now()
        RETURNING id, family_id, member_id, data, files, created_at, expires_at`
    : await sql()`SELECT id, family_id, member_id, data, files, created_at, expires_at FROM doctor_links WHERE token_hash = ${hashToken(token)} AND NOT revoked AND expires_at > now()`) as OpenLink[];
  return rows[0] ?? null;
}

/** Link-preview fetchers (WhatsApp, Facebook, Telegram...) are not the doctor opening it. */
export const isPreviewBot = (ua: string) => /whatsapp|facebookexternalhit|facebot|telegrambot|twitterbot|slackbot|linkedinbot|discordbot|skypeuripreview|googlebot|bingbot|embedly|bot\b/i.test(ua);
