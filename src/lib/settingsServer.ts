// Server-side reads for the signed-in person and their settings row.
import { authEnabled, getAuth } from "./auth/server";
import { sql } from "./db";
import type { Socials } from "./settings";

export type Row = {
  lang: string | null;
  phone: string | null;
  phone_verified_at: string | null;
  whatsapp: string | null;
  whatsapp_verified_at: string | null;
  socials: Socials;
  prefs: { whatsappSame?: boolean; whatsappTips?: boolean };
};
export type User = { id: string; name: string; email: string; emailVerified?: boolean; image?: string | null };

export async function me(): Promise<User | null> {
  if (!authEnabled()) return null;
  const { data } = await getAuth().getSession();
  return (data?.user as User | undefined) ?? null;
}

export async function loadRow(userId: string): Promise<Row | null> {
  const rows = (await sql()`SELECT lang, phone, phone_verified_at, whatsapp, whatsapp_verified_at, socials, prefs FROM user_settings WHERE user_id = ${userId}`) as Row[];
  return rows[0] ?? null;
}

