// Server-only helpers for the owner area: who is an admin, the audit log, and the app settings row.
// Admins are listed by Google email in the admins table; only a verified Google email counts.
import { sql } from "./db";
import { me } from "./settingsServer";
import { cleanConfig, DEFAULT_CONFIG, type AppConfig } from "./appConfig";

export type Admin = { id: string; email: string; name: string };

/** The signed-in admin, or null for everyone else (signed out, unverified, or not on the list). */
export async function currentAdmin(): Promise<Admin | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const u = await me();
    if (!u?.email || u.emailVerified === false) return null;
    const email = u.email.trim().toLowerCase();
    const rows = (await sql()`SELECT 1 FROM admins WHERE email = ${email}`) as unknown[];
    return rows.length ? { id: u.id, email, name: u.name } : null;
  } catch {
    return null;
  }
}

export async function audit(a: Admin, action: string, detail: Record<string, unknown> = {}) {
  try {
    await sql()`INSERT INTO admin_audit (email, action, detail) VALUES (${a.email}, ${action}, ${JSON.stringify(detail)}::jsonb)`;
  } catch {
    // The audit log must never block the owner from working.
  }
}

export async function loadConfig(): Promise<AppConfig> {
  if (!process.env.DATABASE_URL) return DEFAULT_CONFIG;
  try {
    const rows = (await sql()`SELECT value FROM app_config WHERE key = 'app'`) as { value: unknown }[];
    return rows[0] ? cleanConfig(rows[0].value) : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function saveConfig(c: AppConfig, by: string) {
  await sql()`INSERT INTO app_config (key, value, updated_by, updated_at) VALUES ('app', ${JSON.stringify(c)}::jsonb, ${by}, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`;
}

export const noStore = { "Cache-Control": "no-store" };
/** Non-admins get a plain 404, so the owner area does not reveal that it exists. */
export const hidden = () => Response.json({ error: "Not found" }, { status: 404, headers: noStore });
