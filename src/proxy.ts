// Finishes Google sign-in. Neon Auth sends the user back with ?neon_auth_session_verifier=…;
// this swaps that one-time code for Fitly's own session cookie before the page renders.
// Every other request passes straight through: no page in Fitly needs a login to open.
import { NextResponse, type NextRequest } from "next/server";
import { authEnabled, getAuth } from "@/lib/auth/server";

const VERIFIER = "neon_auth_session_verifier";

export async function proxy(request: NextRequest) {
  if (!request.nextUrl.searchParams.has(VERIFIER) || !authEnabled()) return NextResponse.next();
  const path = request.nextUrl.pathname;
  // The login check runs before the exchange, so loginUrl must never be a real callback page.
  // Marking this page public means a failed exchange shows the page (signed out) instead of a login redirect.
  return getAuth().middleware({ loginUrl: "/sign-in-unused", publicRoutes: [path] })(request);
}

export const config = {
  matcher: ["/((?!api|_next|icons|.*\\.(?:js|css|png|svg|ico|webmanifest|txt|xml)$).*)"],
};
