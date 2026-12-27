"use client";
// Anonymous page counts (Vercel Web Analytics): no cookies, no IDs, no health data. Before a visit
// is counted, everything after "?" or "#" is dropped (share links carry first names, invites carry
// codes) and private link tokens are blanked. Settings → Privacy can switch it off on this phone.
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

export const ANALYTICS_OFF = "fitly:analytics:off";

export function cleanUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  const path = u.pathname.replace(/^\/d\/[^/]+.*/, "/d/[link]").replace(/^\/api\/.*/, "/api");
  return `${u.origin}${path}`;
}

function beforeSend(e: BeforeSendEvent): BeforeSendEvent | null {
  try {
    if (localStorage.getItem(ANALYTICS_OFF) === "1") return null;
  } catch {}
  const url = cleanUrl(e.url);
  return url ? { ...e, url } : null;
}

export default function SiteAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}
