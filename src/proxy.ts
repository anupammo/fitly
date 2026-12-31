// Finishes Google sign-in. Neon Auth sends the user back with ?neon_auth_session_verifier=…;
// this swaps that one-time code for Fitly's own session cookie before the page renders.
// Every other page request passes straight through: no page in Fitly needs a login to open.
// It also blocks API writes that come from another site.
import { NextResponse, type NextRequest } from "next/server";
import { authEnabled, getAuth } from "@/lib/auth/server";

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
  if (crossSite(request)) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
  if (request.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();
  if (!request.nextUrl.searchParams.has(VERIFIER) || !authEnabled()) return NextResponse.next();
  const path = request.nextUrl.pathname;
  // The login check runs before the exchange, so loginUrl must never be a real callback page.
  // Marking this page public means a failed exchange shows the page (signed out) instead of a login redirect.
  return getAuth().middleware({ loginUrl: "/sign-in-unused", publicRoutes: [path] })(request);
}

export const config = {
  matcher: ["/api/:path*", "/((?!api|_next|icons|.*\\.(?:js|css|png|svg|ico|webmanifest|txt|xml)$).*)"],
};
