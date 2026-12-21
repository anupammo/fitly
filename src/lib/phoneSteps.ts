// Steps from the phone's step counter. The Fitly Android app reads daily step totals from
// Health Connect and opens the web app with them in the URL fragment, which the browser does not
// send to the server in the request:
//   /today#hc=ok&d=2026-12-17.5234~2026-12-16.8120
// Other states: hc=denied (permission not given), hc=unavailable (this phone cannot run Health
// Connect), hc=update (Health Connect must be installed or updated), hc=error (Health Connect
// failed; "Try again"). The page stores the last hand-off here and writes each day's total into the
// diary as the "phone" steps for this phone's own person. Like the rest of the diary, that is
// backed up and shared with the family once the person signs in (privacy policy, #health-connect).

export type HealthStatus = "ok" | "denied" | "unavailable" | "update" | "error";
export type PhoneSteps = { status: HealthStatus; at: string; days: Record<string, number> };

const KEY = "fitly:phone-steps";
const APP = "fitly:android-app";
const STATUSES: HealthStatus[] = ["ok", "denied", "unavailable", "update", "error"];
const MAX_DAYS = 31;

const dayMs = 864e5;

/** Read the hand-off from a location hash. Returns null when the hash is not one. */
export function parseHealthHash(hash: string, today: string, now = new Date().toISOString()): PhoneSteps | null {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const status = q.get("hc") as HealthStatus | null;
  if (!status || !STATUSES.includes(status)) return null;
  const days: Record<string, number> = {};
  if (status === "ok") {
    const t = Date.parse(today);
    for (const part of (q.get("d") ?? "").split("~").slice(0, MAX_DAYS)) {
      const m = /^(\d{4}-\d{2}-\d{2})\.(\d{1,6})$/.exec(part);
      if (!m) continue;
      const at = Date.parse(m[1]);
      // Only the last month, and never a day after today on this phone.
      if (!Number.isFinite(at) || at > t || t - at > MAX_DAYS * dayMs) continue;
      days[m[1]] = Math.min(100000, Number(m[2]));
    }
  }
  return { status, at: now, days };
}

/** The hash without the hand-off, so a reload or a shared link does not carry it. */
export function stripHealthHash(hash: string) {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  if (!q.has("hc")) return hash;
  q.delete("hc");
  q.delete("d");
  const rest = q.toString();
  return rest ? `#${rest}` : "";
}

export function loadPhoneSteps(): PhoneSteps | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && STATUSES.includes(v.status) && typeof v.days === "object" ? (v as PhoneSteps) : null;
  } catch {
    return null;
  }
}

export function savePhoneSteps(p: PhoneSteps) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    sessionStorage.setItem(APP, "1");
  } catch {}
}

/**
 * True when this page is running inside the Android app, so "Sync now" has an app to answer it.
 * Kept per tab session: the same site opened later in a normal Chrome tab does not show it.
 */
export function inAndroidApp() {
  try {
    if (sessionStorage.getItem(APP) === "1") return true;
    // A Trusted Web Activity reports the app as the referrer on its first page; the app also adds
    // ?source=android to the first page it opens.
    if (document.referrer.startsWith("android-app://") || new URLSearchParams(location.search).get("source") === "android") {
      sessionStorage.setItem(APP, "1");
      return true;
    }
  } catch {}
  return false;
}

/** Links the Android app answers: read the step counter again, or ask for permission. */
export const SYNC_URL = "fitly-health://sync";
export const CONNECT_URL = "fitly-health://connect";

/** An app link that brings the person back to `path` (this page) afterwards. */
export function appLink(base: string, path: string) {
  return `${base}?to=${encodeURIComponent(path)}`;
}
