// A fixed-window rate limit kept in Postgres, so it holds across serverless instances.
// Keyed by the signed-in user when known, else by the caller's IP address.
import { sql } from "./db";

export function callerKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip") || "unknown";
}

/** True when this caller has used up `max` requests in the current `windowSec` for `bucket`. */
export async function limited(req: Request, bucket: string, max: number, windowSec: number, userId?: string | null): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  const key = `${bucket}:${userId || callerKey(req)}`;
  try {
    const rows = (await sql()`
      INSERT INTO rate_limits (key, window_start, hits) VALUES (${key}, now(), 1)
      ON CONFLICT (key) DO UPDATE SET
        hits = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSec}) THEN 1 ELSE rate_limits.hits + 1 END,
        window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSec}) THEN now() ELSE rate_limits.window_start END
      RETURNING hits`) as { hits: number }[];
    return (rows[0]?.hits ?? 0) > max;
  } catch {
    // Never lock people out because the limiter itself failed.
    return false;
  }
}

export const tooMany = () => Response.json({ error: "Too many requests. Please wait a minute and try again." }, { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
