// Photos and PDFs of reports attached to health-history entries.
// Kept on this phone (IndexedDB) and, when signed in, in the family's cloud (app/api/files) so the
// other phones can open them. Photos are shrunk on the phone first (long side 1800 px, JPEG).
import type { FamilyState } from "./family";
import { liveHistory, saveEntry, type FileRef, type HealthEntry } from "./medical";
import { newId } from "./family";

export const FILE_MAX_BYTES = 3_500_000;
export const FILES_PER_ENTRY = 10;
const LONG_SIDE = 1800;
const DB = "fitly-files";
const STORE = "files";

function db(): Promise<IDBDatabase> {
  return new Promise((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((ok, fail) => {
    const req = f(d.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
}
export const putLocal = (id: string, blob: Blob) => tx("readwrite", (s) => s.put(blob, id)).catch(() => undefined);
export const getLocal = (id: string) => tx<Blob | undefined>("readonly", (s) => s.get(id)).catch(() => undefined);
export const delLocal = (id: string) => tx("readwrite", (s) => s.delete(id)).catch(() => undefined);

export class FileError extends Error {}

/** Shrinks a photo to a JPEG; PDFs pass as they are. */
export async function prepare(file: File): Promise<{ blob: Blob; mime: string }> {
  if (file.type === "application/pdf") {
    if (file.size > FILE_MAX_BYTES) throw new FileError("This PDF is larger than 3.5 MB. Take photos of the pages instead.");
    return { blob: file, mime: "application/pdf" };
  }
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new FileError("This file can't be read. Choose a photo (JPG or PNG) or a PDF.");
  }
  const k = Math.min(1, LONG_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  for (const q of [0.82, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", q));
    if (blob && blob.size <= FILE_MAX_BYTES) return { blob, mime: "image/jpeg" };
  }
  throw new FileError("This photo is too large even after shrinking.");
}

export async function upload(memberId: string, ref: FileRef, blob: Blob): Promise<string | null> {
  try {
    const res = await fetch(`/api/files/${ref.id}?m=${encodeURIComponent(memberId)}`, { method: "PUT", headers: { "Content-Type": ref.mime }, body: blob, cache: "no-store" });
    if (res.ok) return null;
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    return j.error ?? "Could not upload right now.";
  } catch {
    return "Could not upload right now.";
  }
}

/** This phone's copy, or the family's cloud copy (then kept on this phone). */
export async function loadFile(ref: FileRef): Promise<Blob | null> {
  const local = await getLocal(ref.id);
  if (local) return local;
  if (!ref.cloud) return null;
  try {
    const res = await fetch(`/api/files/${ref.id}`, { cache: "no-store" });
    if (!res.ok) return null;
    const blob = await res.blob();
    void putLocal(ref.id, blob);
    return blob;
  } catch {
    return null;
  }
}

export const removeCloud = (id: string) => fetch(`/api/files/${id}`, { method: "DELETE", cache: "no-store" }).catch(() => null);

/** Adds the file to the entry (with an updated time, so the change syncs). */
export const withFile = (s: FamilyState, memberId: string, e: HealthEntry, ref: FileRef): FamilyState =>
  saveEntry(s, memberId, { ...e, files: [...(e.files ?? []).filter((f) => f.id !== ref.id), ref], at: new Date().toISOString() });

export const withoutFile = (s: FamilyState, memberId: string, e: HealthEntry, id: string): FamilyState =>
  saveEntry(s, memberId, { ...e, files: (e.files ?? []).filter((f) => f.id !== id), at: new Date().toISOString() });

export const fileRef = (name: string, mime: string, size: number): FileRef => ({ id: `f${newId()}${newId()}`, name: name.slice(0, 80), mime, size, at: new Date().toISOString() });

/** Files on this phone that the cloud does not have yet (taken offline or before signing in). */
export function pendingUploads(s: FamilyState): { memberId: string; entry: HealthEntry; ref: FileRef }[] {
  const out: { memberId: string; entry: HealthEntry; ref: FileRef }[] = [];
  for (const m of s.members) for (const e of liveHistory(m)) for (const ref of e.files ?? []) if (!ref.cloud) out.push({ memberId: m.id, entry: e, ref });
  return out;
}
