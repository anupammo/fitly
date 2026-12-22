// Which family a signed-in user reads and writes. Each user owns a family under their own id;
// someone who accepts an invite reads and writes the inviter's family instead.
import { sql } from "./db";

export async function familyIdFor(userId: string): Promise<string> {
  const rows = (await sql()`SELECT family_id FROM family_access WHERE user_id = ${userId}`) as { family_id: string }[];
  return rows[0]?.family_id ?? userId;
}

export type FamilyPerson = { id: string; name: string; email: string; image: string | null; owner: boolean; you: boolean };

/** Everyone who shares this family: the owner first, then the people who joined. */
export async function familyPeople(familyId: string, me: string): Promise<FamilyPerson[]> {
  const rows = (await sql()`
    SELECT u.id::text AS id, u.name, u.email, u.image, (u.id::text = ${familyId}) AS owner
    FROM neon_auth."user" u
    WHERE u.id::text = ${familyId} OR u.id::text IN (SELECT user_id FROM family_access WHERE family_id = ${familyId})
    ORDER BY owner DESC, u.name`) as Omit<FamilyPerson, "you">[];
  return rows.map((r) => ({ ...r, you: r.id === me }));
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export function inviteCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Keeps one copy of the family a day (the first save of the day stores the copy before it), for
 *  14 days, so deleted profiles can be brought back (see app/api/family/restore). */
export async function dailyCopy(userId: string) {
  await sql()`
    INSERT INTO family_snapshots (user_id, day, data)
    SELECT user_id, current_date, data FROM family_data WHERE user_id = ${userId}
    ON CONFLICT (user_id, day) DO NOTHING`;
  await sql()`DELETE FROM family_snapshots WHERE user_id = ${userId} AND day < current_date - 14`;
}

