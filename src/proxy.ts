// Finishes Google sign-in. Neon Auth sends the user back with ?neon_auth_session_verifier=…;
// this swaps that one-time code for Fitly's own session cookie before the page renders.
// Every other page request passes straight through: no page in Fitly needs a login to open.
// It also blocks API writes that come from another site.
import { NextResponse, type NextRequest } from "next/server";
import { authEnabled, getAuth } from "@/lib/auth/server";
import { movePage, OLD_HOSTS, STAY_COOKIE } from "@/lib/moveSite";
import { SITE } from "@/lib/site";

const VERIFIER = "neon_auth_session_verifier";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);
/** Chrome and Edge (chrome-extension://<id>), Firefox (moz-extension://<uuid>). */
const EXTENSION_ORIGIN = /^(chrome|moz)-extension:\/\/[a-z0-9-]+$/i;

/** API writes must come from Fitly's own pages (defence against cross-site requests). */
function crossSite(request: NextRequest): boolean {
  const path = request.nextUrl.pathname;
  if (!path.startsWith("/api/") || SAFE.has(request.method)) return false;
  // Sign-in has its own checks; the push tick is called by the scheduler with a secret.
  if (path.startsWith("/api/auth/") || path === "/api/push/tick") return false;
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "cross-site";
  // The Fitly browser extension syncs from its own origin. A website cannot send this origin, and
  // an extension allowed onto Fitly's address could read the same data anyway, so this opens nothing
  // to other sites. Only the family sync accepts it.
  if (path === "/api/sync" && EXTENSION_ORIGIN.test(origin)) return false;
  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const moved = moveOldHost(request);
  if (moved) return moved;
  if (crossSite(request)) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
  if (request.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();
  if (!request.nextUrl.searchParams.has(VERIFIER) || !authEnabled()) return NextResponse.next();
  const path = request.nextUrl.pathname;
  // The login check runs before the exchange, so loginUrl must never be a real callback page.
  // Marking this page public means a failed exchange shows the page (signed out) instead of a login redirect.
  return getAuth().middleware({ loginUrl: "/sign-in-unused", publicRoutes: [path] })(request);
}

/** The old address forwards to the main one. API calls keep working there (older app versions and
 *  the browser extension sync through it); pages carry the browser's saved data across. */
function moveOldHost(request: NextRequest): NextResponse | null {
  const host = (request.headers.get("host") ?? "").toLowerCase();
  const target = SITE.url;
  if (!OLD_HOSTS.includes(host) || !target.startsWith("http") || new URL(target).host === host) return null;
  const path = request.nextUrl.pathname;
  if (path.startsWith("/api/") || path.startsWith("/.well-known/")) return null;
  if (request.cookies.get(STAY_COOKIE)) return null;
  // "Sign in first": the old address works normally for 15 minutes, so photos can reach the cloud.
  if (request.nextUrl.searchParams.get("stay") === "1") {
    const res = NextResponse.next();
    res.cookies.set(STAY_COOKIE, "1", { maxAge: 900, path: "/", secure: true, sameSite: "lax" });
    return res;
  }
  const dest = `${target}${path}${request.nextUrl.search}`;
  // Real page visits (browsers send Sec-Fetch-Mode: navigate) get the moving page; crawlers, shared
  // images and downloads get a permanent redirect.
  if (request.method === "GET" && request.headers.get("sec-fetch-mode") === "navigate")
    return new NextResponse(movePage(target), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  return new NextResponse(null, { status: 308, headers: { Location: dest } });
}

// Runs only where it has something to do. On the main address an ordinary page visit needs none of
// it, and running it anyway used hosting CPU on every view (crawlers open hundreds of food pages).
// Next.js reads this list as literal text at build time, so nothing here can come from a variable;
// src/proxy.test.ts checks it. If the main address ever changes, change it below too.
export const config = {
  matcher: [
    // API writes from other sites are blocked.
    "/api/:path*",
    // Coming back from Google sign-in.
    {
      source: "/((?!api|_next|icons|.*\\.(?:js|css|png|svg|ico|webmanifest|txt|xml)$).*)",
      has: [{ type: "query", key: "neon_auth_session_verifier" }],
    },
    // Any address but the main one: the old address moves people over.
    {
      source: "/((?!api|_next|icons|.*\\.(?:js|css|png|svg|ico|webmanifest|txt|xml)$).*)",
      missing: [{ type: "host", value: "fitly\\.anupammondal\\.in" }],
    },
  ],
};
