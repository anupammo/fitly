// Serves the service worker at /sw.js. Generated at build time so the cache version
// changes with every deploy and old caches are cleaned up automatically.
import { TOOLS } from "@/lib/tools";
import { nudgeActions, pickNudge, SNAP_LOCATION } from "@/lib/nudges";
import { notifyIcon } from "@/lib/notifyIcon";
import { BRAND } from "@/lib/brand";

export const dynamic = "force-static";

const VERSION = (process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now())).slice(0, 12);

// Pages available offline from the first visit. Food and blog pages are cached as people open them.
const PRECACHE_PAGES = ["/", "/offline", "/today", "/family", "/rewards", "/reminders", "/report", "/join", "/account", "/checkin", "/tracker", "/tools", "/calories", "/blog", "/about", "/install", ...TOOLS.map((t) => `/tools/${t.slug}`)];
const NOTIFY_ICONS = ["water", "sleep", "meals", "meds", "move", "fruit", "tip", "checklist", "work", "family", "bell"].map((k) => `/icons/notify/${k}.png`);
const PRECACHE_FILES = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/favicon-32.png", "/icons/icon.svg", "/icons/notify-badge-96.png", ...NOTIFY_ICONS];

type Pick = typeof pickNudge;
type Actions = typeof nudgeActions;

function serviceWorker(version: string, pages: string[], files: string[], snapAt: { cache: string; url: string }, pick: Pick, actions: Actions, brand: { name: string; icon: string; badge: string }, iconFor: (tag: string, body?: string) => string | null) {
  const CACHE = `fitly-${version}`;
  const RUNTIME = `fitly-runtime-${version}`;
  const MAX_RUNTIME_ENTRIES = 200;

  const sw = self as unknown as {
    addEventListener: (type: string, fn: (e: any) => void) => void;
    skipWaiting: () => Promise<void>;
    clients: { claim: () => Promise<void> };
    location: Location;
    registration: ServiceWorkerRegistration;
  };

  // Cache each page plus the JS/CSS it references, so precached pages also work (hydrate) offline.
  async function precache() {
    const cache = await caches.open(CACHE);
    await cache.addAll(files);
    const assets = new Set<string>();
    await Promise.all(
      pages.map(async (url) => {
        const res = await fetch(url, { cache: "reload" });
        if (!res.ok) throw new Error(`precache ${url}: ${res.status}`);
        const html = await res.clone().text();
        for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) assets.add(m[0]);
        await cache.put(url, res);
      }),
    );
    await cache.addAll([...assets]);
  }

  async function trim(cacheName: string, max: number) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    for (const k of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(k);
  }

  async function networkFirstPage(request: Request) {
    try {
      const res = await fetch(request);
      if (res.ok) {
        const copy = res.clone();
        caches.open(RUNTIME).then((c) => c.put(request.url.split("?")[0], copy).then(() => trim(RUNTIME, MAX_RUNTIME_ENTRIES)));
      }
      return res;
    } catch {
      const path = new URL(request.url).pathname;
      return (
        (await caches.match(path)) ??
        (await caches.match(request.url.split("?")[0])) ??
        ((await caches.match("/offline")) as Response)
      );
    }
  }

  async function cacheFirst(request: Request) {
    const hit = await caches.match(request);
    if (hit) return hit;
    const res = await fetch(request);
    if (res.ok) {
      const copy = res.clone();
      caches.open(RUNTIME).then((c) => c.put(request, copy));
    }
    return res;
  }

  async function staleWhileRevalidate(request: Request) {
    const hit = await caches.match(request);
    const update = fetch(request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(RUNTIME).then((c) => c.put(request, copy));
        }
        return res;
      })
      .catch(() => hit as Response);
    return hit ?? update;
  }

  sw.addEventListener("install", (event) => {
    event.waitUntil(precache());
  });

  sw.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        const keep = new Set([CACHE, RUNTIME]);
        for (const key of await caches.keys()) if (key.startsWith("fitly-") && !keep.has(key)) await caches.delete(key);
        await sw.clients.claim();
      })(),
    );
  });

  // The page asks the waiting worker to take over when the user taps "Update".
  sw.addEventListener("message", (event) => {
    if (event.data?.type === "SKIP_WAITING") sw.skipWaiting();
  });

  // A reminder pushed from the server. Skipped when Fitly is open on screen: the app shows it itself.
  sw.addEventListener("push", (event) => {
    let data: { title?: string; body?: string; url?: string; tag?: string; icon?: string } = {};
    try {
      data = event.data?.json() ?? {};
    } catch {
      data = { body: event.data?.text() };
    }
    event.waitUntil(
      (async () => {
        const all = await (sw.clients as unknown as { matchAll: (o: object) => Promise<any[]> }).matchAll({ type: "window", includeUncontrolled: true });
        // A reminder from a family member always shows; the app's own ones don't when it's open.
        const fromFamily = (data.tag ?? "").startsWith("fam-");
        if (!fromFamily && all.some((c) => c.visibilityState === "visible" && c.focused)) return;
        // The phone's latest numbers (water so far, ticks, streak) pick the words, so they are never stale.
        let snap = null;
        try {
          const hit = await (await caches.open(snapAt.cache)).match(snapAt.url);
          snap = hit ? await hit.json() : null;
        } catch {}
        const tag = data.tag ?? "";
        let body = data.body ?? "Time for a quick health check-in.";
        try {
          if (!fromFamily) body = pick(tag, snap, new Date()) ?? body;
        } catch {}
        // Always the Fitly logo: large icon in the notification, white mark in the status bar.
        // Follow-ups ("w-" tags) at firm and strict levels: a warning buzzes and, on strict, stays on
        // screen; when the task is already on track the note arrives silently.
        const alert = snap?.alert ?? null;
        const warn = tag.startsWith("w-");
        const ok = warn && body.startsWith("✅");
        await sw.registration.showNotification(data.title || `${brand.name} reminder`, {
          body,
          // Large picture of the topic (water, sleep, meals…); the brand stays as the small badge.
          icon: (data.icon && data.icon.startsWith("/icons/notify/") ? data.icon : null) ?? iconFor(tag, body) ?? brand.icon,
          badge: brand.badge,
          tag: data.tag,
          data: { url: data.url ?? "/today" },
          actions: fromFamily ? [] : actions(tag, snap),
          ...(alert?.vibrate && !ok ? { vibrate: alert.vibrate } : {}),
          silent: ok || alert?.sound === false,
          ...(warn && !ok ? { renotify: true, requireInteraction: alert?.level === "strict" } : {}),
        } as NotificationOptions);
      })(),
    );
  });

  // Tapping a reminder focuses an open Fitly window, or opens one.
  sw.addEventListener("notificationclick", (event) => {
    event.notification.close();
    // A button such as "+1 glass" carries its own page in the action name.
    const page = typeof event.action === "string" && event.action.startsWith("/") ? event.action : event.notification.data?.url ?? "/today";
    const target = new URL(page, sw.location.origin).href;
    event.waitUntil(
      (async () => {
        const all = await (sw.clients as unknown as { matchAll: (o: object) => Promise<any[]> }).matchAll({ type: "window", includeUncontrolled: true });
        const open = all.find((c) => new URL(c.url).origin === sw.location.origin);
        if (open) {
          await open.focus();
          if ("navigate" in open) await open.navigate(target);
          return;
        }
        await (sw.clients as unknown as { openWindow: (u: string) => Promise<unknown> }).openWindow(target);
      })(),
    );
  });

  sw.addEventListener("fetch", (event) => {
    const request: Request = event.request;
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    if (url.origin !== sw.location.origin) return;
    // Next.js client-side navigation payloads: let them go to the network. If offline they fail
    // and Next.js falls back to a full page load, which the navigation handler below serves from cache.
    if (request.headers.get("RSC") || url.searchParams.has("_rsc")) return;
    if (url.pathname === "/sw.js") return;
    // Sign-in, session and sync calls must always reach the server and never be cached.
    if (url.pathname.startsWith("/api/")) return;
    // Returning from Google: the server swaps this one-time code for a cookie, so never answer from cache.
    if (url.searchParams.has("neon_auth_session_verifier")) return;

    if (request.mode === "navigate") return event.respondWith(networkFirstPage(request));
    if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/screenshots/"))
      return event.respondWith(cacheFirst(request));
    event.respondWith(staleWhileRevalidate(request));
  });
}

export function GET() {
  const args = [JSON.stringify(VERSION), JSON.stringify(PRECACHE_PAGES), JSON.stringify(PRECACHE_FILES), JSON.stringify(SNAP_LOCATION), `(${pickNudge.toString()})`, `(${nudgeActions.toString()})`, JSON.stringify({ name: BRAND.name, icon: BRAND.icon, badge: BRAND.badge }), `(${notifyIcon.toString()})`];
  const body = `(${serviceWorker.toString()})(${args.join(", ")});`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
