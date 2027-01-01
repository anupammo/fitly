// Talks to Fitly with the browser's own Fitly sign-in (the session cookie of the Fitly site).
// The extension keeps no password or token: if you are signed in to Fitly in this browser,
// it can read and update your family; sign out of Fitly and it stops.
import { parseFamily, type FamilyState } from "@/lib/family";
import { serverNow, setClockOffset, stampChanges } from "@/lib/stamps";
import { ext } from "./ext";

/** Fitly's addresses, the main one first. The extension uses whichever you are signed in on. */
export const SITES = ["https://fitly.anupammondal.in", "https://fitly-virid-phi.vercel.app"];
export const ORIGINS = SITES.map((s) => `${s}/*`);

export type User = { id: string; name: string; email: string };
export type Cache = { site: string; user: User; data: FamilyState | null; pending: boolean; syncedAt: number };
export type Status =
  | { kind: "ok"; cache: Cache }
  | { kind: "offline"; cache: Cache | null }
  | { kind: "signed-out"; site: string }
  | { kind: "no-access" };

const CACHE = "cache";

export async function readCache(): Promise<Cache | null> {
  const got = (await ext.storage.local.get(CACHE)) as { cache?: Cache };
  return got.cache ?? null;
}
const writeCache = (c: Cache | null) => (c ? ext.storage.local.set({ [CACHE]: c }) : ext.storage.local.remove(CACHE));

export async function hasAccess(): Promise<boolean> {
  try {
    return await ext.permissions.contains({ origins: ORIGINS });
  } catch {
    return true;
  }
}

async function session(site: string): Promise<User | null | "down"> {
  try {
    const res = await fetch(`${site}/api/auth/get-session`, { credentials: "include", cache: "no-store" });
    if (!res.ok) return "down";
    const body = (await res.json().catch(() => null)) as { user?: User } | null;
    return body?.user?.id ? { id: body.user.id, name: body.user.name, email: body.user.email } : null;
  } catch {
    return "down";
  }
}

/** The Fitly address you are signed in on (the last one used first), with your account. */
async function signedIn(prefer?: string): Promise<{ site: string; user: User } | "signed-out" | "down"> {
  const order = prefer ? [prefer, ...SITES.filter((s) => s !== prefer)] : SITES;
  let down = 0;
  for (const site of order) {
    const u = await session(site);
    if (u === "down") down++;
    else if (u) return { site, user: u };
  }
  return down === order.length ? "down" : "signed-out";
}

async function gzip(text: string): Promise<{ body: BodyInit; headers: Record<string, string> }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (typeof CompressionStream === "undefined") return { body: text, headers };
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return { body: await new Response(stream).blob(), headers: { ...headers, "x-fitly-gzip": "1" } };
}

async function call(site: string, method: "GET" | "PUT", data?: FamilyState): Promise<FamilyState | null | 401> {
  const sent = Date.now();
  const init: RequestInit = { method, credentials: "include", cache: "no-store" };
  if (data) Object.assign(init, await gzip(JSON.stringify({ data })));
  const res = await fetch(`${site}/api/sync`, init);
  if (res.status === 401) return 401;
  if (!res.ok) throw new Error(String(res.status));
  const body = (await res.json()) as { data: FamilyState | null; now?: number };
  if (typeof body.now === "number") setClockOffset(body.now, sent, Date.now());
  return body.data ? parseFamily(JSON.stringify(body.data)) : null;
}

/** Sends any change made while offline, then fetches the family. The server merges, so changes made
 *  here and on phones are all kept. */
export async function refresh(): Promise<Status> {
  if (!(await hasAccess())) return { kind: "no-access" };
  const old = await readCache();
  const who = await signedIn(old?.site);
  if (who === "down") return { kind: "offline", cache: old };
  if (who === "signed-out") {
    await writeCache(null);
    return { kind: "signed-out", site: old?.site ?? SITES[0] };
  }
  // A different account signed in: drop the other family's copy.
  const mine = old && old.user.id === who.user.id ? old : null;
  try {
    const got = mine?.pending && mine.data ? await call(who.site, "PUT", mine.data) : await call(who.site, "GET");
    if (got === 401) {
      await writeCache(null);
      return { kind: "signed-out", site: who.site };
    }
    // Keep a tick made in the popup while this was out: it is sent by its own save, or next time.
    const latest = await readCache();
    if (latest?.pending && latest.user.id === who.user.id && latest.data?.savedAt !== mine?.data?.savedAt) return { kind: "ok", cache: latest };
    const cache: Cache = { site: who.site, user: who.user, data: got, pending: false, syncedAt: Date.now() };
    await writeCache(cache);
    return { kind: "ok", cache };
  } catch {
    return { kind: "offline", cache: mine };
  }
}

/** Applies one change the way the app does (stamped, so merges keep the newest), saves it here at
 *  once, then sends it. Offline, it is sent on the next refresh. */
export async function change(fn: (s: FamilyState) => FamilyState): Promise<Status> {
  const c = await readCache();
  if (!c?.data) return refresh();
  const prev = c.data;
  const next = fn(prev);
  const now = serverNow();
  const stamps = stampChanges(prev, next, Math.floor(now.getTime() / 1000));
  const data: FamilyState = { ...next, savedAt: now.toISOString(), ...(stamps ? { stamps } : {}) };
  const local: Cache = { ...c, data, pending: true };
  await writeCache(local);
  try {
    const got = await call(c.site, "PUT", data);
    if (got === 401) return { kind: "signed-out", site: c.site };
    // Keep a newer local change if one landed while this was out.
    const latest = await readCache();
    if (latest && latest.data !== null && latest.data.savedAt !== data.savedAt) return { kind: "ok", cache: latest };
    const cache: Cache = { ...c, data: got, pending: false, syncedAt: Date.now() };
    await writeCache(cache);
    return { kind: "ok", cache };
  } catch {
    return { kind: "offline", cache: local };
  }
}
