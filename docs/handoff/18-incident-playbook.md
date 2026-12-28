# 18 · Incident playbook

What to do when Fitly breaks. Keep it short: stop the harm, tell people, fix, write down what happened.

## How you find out

| Signal | Where | Means |
|---|---|---|
| Phone notification "Fitly: something needs a look" | Admin phones (any admin with reminders on) | A sync failed, 5+ pushes failed or 3+ screens crashed in 15 minutes. Max one alert an hour. |
| Admin → **System health** shows "Reminder clock: Stopped" | `/admin` | The 15-minute tick has not run for 35+ minutes: the site, the database or the Neon scheduled function is down. |
| `/api/health` answers 503 | Browser, or an outside monitor (UptimeRobot, free) | The database is unreachable from the server. |
| Crash reports and "Problem" feedback | Admin → Feedback | A screen is broken for some people. |
| Vercel runtime errors | Vercel dashboard → fitly → Logs (Hobby keeps 1 hour) | Server code is throwing. |

## Severity

| Level | Example | Respond within |
|---|---|---|
| **S1** data at risk | Sync overwrites or loses logs; another family's data visible; doctor link shows the wrong person | Immediately: roll back, then fix |
| **S2** core broken | Today won't load, sign-in fails, reminders stop | 2 hours |
| **S3** one feature broken | Kitchen page crashes, a share card is wrong | Next working day |

## First 15 minutes

1. **Look** at Admin → System health and Vercel → Deployments. Did a deploy go out in the last hour?
2. **Roll back** if a recent deploy is the likely cause: Vercel → fitly → Deployments → the last good READY deployment → **⋯ → Instant Rollback**. This takes seconds and changes no data.
3. **Switch off** a broken feature without a deploy: Admin → App settings → turn the feature off (dashboard, challenges, kitchen, shopping, growth), or set a **maintenance notice**.
4. **Data at risk (S1)?** Turn on the maintenance notice so people stop saving, then check `family_snapshots` (one copy per family per day) before anything else.

## Restoring data

* Each family has a daily snapshot in `family_snapshots`. A single family can be restored by copying its snapshot `data` back into `family_data` for that `user_id` (do it in a transaction, and only for that family).
* Neon keeps point-in-time history: Neon console → project → Branches → **Restore**, or create a branch at a time before the incident and copy rows from it.
  **The free plan keeps only 6 hours of history** (checked 2026-12-28). After that, recover from the daily `family_snapshots` copy (one per family, last days kept) or Neon's scheduled snapshots. Act fast on any data incident, and consider a paid Neon plan (longer history) before launch. Never restore the whole main branch while people are using it without a maintenance notice.
* Phones keep their own copy. After a server-side fix, the next sync merges phone and cloud, so most logs come back on their own.

### Restore drill

Done 2026-12-28 (takes about a minute; repeat every 3 months and after schema changes):

1. Note live totals: `SELECT count(*) FROM family_data`, `family_snapshots`, `health_files`, `push_subs`, `neon_auth."user"`.
2. Neon console (or MCP `create_branch`) → new branch from the main branch **at a past time** (`parent_timestamp`), named `restore-drill-YYYY-MM-DD`; set it to expire after a day.
3. On the branch, compare totals and a fingerprint with main: `SELECT md5(string_agg(md5(data::text), '' ORDER BY user_id)) FROM family_data`.
4. On the branch only, restore each family from its latest snapshot: `UPDATE family_data f SET data = s.data, updated_at = now() FROM (SELECT DISTINCT ON (user_id) user_id, data FROM family_snapshots ORDER BY user_id, day DESC) s WHERE f.user_id = s.user_id;` then check member and log counts.

Result on 2026-12-28: branch at 09:00 UTC matched main exactly (1 family, 2 snapshots, 2 users, same fingerprint); snapshot restore gave 3 members and 10 log days, valid. Branch expired automatically.

## Telling people

* **S1/S2:** Admin → App settings → announcement (shows on every screen): "Some features aren't working right now. Your data on this phone is safe. We're fixing it." Clear it when done.
* If personal data may have leaked: tell the affected users in the app and by email without delay, and report to the Data Protection Board of India (DPDP Act 2023, section 8(6)). Write down what leaked, whose, when and what you did.

## Who does what

| Role | Today |
|---|---|
| On call, rollback, fixes | Anupam |
| Second admin (can roll back, switch features off) | The second admin on the Admins tab |
| Accounts needed | Vercel (team "Anupam's projects"), Neon (project mute-lab-04308972), GitHub (anupammo/fitly) |

## After the incident

Within 2 days, add a short note to this file's log: what broke, how it was found, how long it lasted, who was affected, the fix, and one change so it can't happen again (a test, an alert, a guard).

### Log

| Date | What | Duration | Fix |
|---|---|---|---|
| 2026-12-22 | Doctor link page 500 (database dates arrived as Date objects) | ~10 min, found in testing | Convert dates to text; tested live |
