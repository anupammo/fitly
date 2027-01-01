// Backup files that only Fitly can open. The family (plus this phone's alert settings) is packed,
// compressed and encrypted with AES-GCM before it is saved as a ".fitly" file:
// - signed in: with the family's backup key, kept on the server, so the file opens only in Fitly
//   while signed in to an account in that family (on any phone);
// - signed out: with a passphrase the person chooses (PBKDF2, 250,000 rounds).
// Anyone else who gets the file sees only random bytes.
import { mergeFamily, parseFamily, type FamilyState } from "./family";

export type BackupLock = { kind: "account"; key: string } | { kind: "pass"; pass: string };
type Envelope = { app: "fitly"; type: "backup"; v: 1; lock: "account" | "pass"; salt?: string; iv: string; data: string; made: string };

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (u: Uint8Array) => {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const ROUNDS = 250_000;

async function keyFor(lock: BackupLock, salt?: Uint8Array): Promise<CryptoKey> {
  if (lock.kind === "account") return crypto.subtle.importKey("raw", unb64(lock.key), "AES-GCM", false, ["encrypt", "decrypt"]);
  const base = await crypto.subtle.importKey("raw", enc.encode(lock.pass.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: ROUNDS }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function squeeze(bytes: Uint8Array, mode: "gzip"): Promise<Uint8Array> {
  if (typeof CompressionStream === "undefined") return bytes;
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream(mode));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function unsqueeze(bytes: Uint8Array): Promise<Uint8Array> {
  // gzip starts with 1f 8b; older browsers without CompressionStream wrote plain JSON.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export type BackupContent = { family: FamilyState; extras?: Record<string, string> };

/** Pack and lock a backup. Returns the file's text. */
export async function packBackup(content: BackupContent, lock: BackupLock, now = new Date()): Promise<string> {
  const salt = lock.kind === "pass" ? crypto.getRandomValues(new Uint8Array(16)) : undefined;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(lock, salt);
  const plain = await squeeze(enc.encode(JSON.stringify({ app: "fitly", ...content })), "gzip");
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode("fitly-backup-v1") }, key, plain as BufferSource));
  const env: Envelope = { app: "fitly", type: "backup", v: 1, lock: lock.kind, ...(salt ? { salt: b64(salt) } : {}), iv: b64(iv), data: b64(ct), made: now.toISOString() };
  return JSON.stringify(env);
}

/** Which lock a backup file needs, or null when it is not a Fitly backup. */
export function backupLock(text: string): Envelope["lock"] | null {
  try {
    const e = JSON.parse(text) as Envelope;
    return e?.app === "fitly" && e.type === "backup" && e.v === 1 && (e.lock === "account" || e.lock === "pass") ? e.lock : null;
  } catch {
    return null;
  }
}

export class BackupError extends Error {
  constructor(public reason: "not-fitly" | "wrong-key" | "damaged") {
    super(reason);
  }
}

/** Unlock a backup file. Throws BackupError when it is not a backup or the key or passphrase is wrong. */
export async function openBackup(text: string, lock: BackupLock): Promise<BackupContent> {
  if (!backupLock(text)) throw new BackupError("not-fitly");
  const e = JSON.parse(text) as Envelope;
  let plain: Uint8Array;
  try {
    const key = await keyFor(lock, e.salt ? unb64(e.salt) : undefined);
    plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(e.iv) as BufferSource, additionalData: enc.encode("fitly-backup-v1") }, key, unb64(e.data) as BufferSource));
  } catch {
    throw new BackupError("wrong-key");
  }
  try {
    const obj = JSON.parse(dec.decode(await unsqueeze(plain))) as { app?: string; family?: unknown; extras?: Record<string, string> };
    if (obj.app !== "fitly" || !obj.family) throw new Error();
    const family = parseFamily(JSON.stringify(obj.family));
    return { family, extras: obj.extras };
  } catch {
    throw new BackupError("damaged");
  }
}

/** Bring a backup back without losing anything on this phone: both copies are merged. */
export const restoreInto = (current: FamilyState, backup: FamilyState): FamilyState =>
  current.members.length ? mergeFamily(current, backup) : { ...backup, savedAt: new Date().toISOString() };

export const backupName = (now = new Date()) => `fitly-backup-${now.toISOString().slice(0, 10)}.fitly`;
