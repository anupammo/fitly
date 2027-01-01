# 16 · Owner (super-admin) dashboard — system design

`/admin` lets Fitly's owners see how the app is used across every signed-in family and change
app-wide settings, without ever seeing one family's health data.

## 1. Requirements

### Functional
| # | Requirement |
|---|---|
| F1 | Only listed admins can open `/admin` and `/api/admin/*`. Everyone else gets the normal 404. |
| F2 | Admins add or remove other admins by Google email. Nobody can remove themselves; at least one admin always remains; at most 10. |
| F3 | **Growth**: signed-in users, synced families, members, members per family, shared accounts, open invites, push sign-ups; sign-ups per day (30 days). |
| F4 | **Engagement**: families active today / 7 days / 30 days, stickiness (weekly ÷ monthly), active families per day, day-1/7/30 retention, family streak bands. |
| F5 | **Feature use**: share of families using the checklist, meals, steps, activities, sleep check-ins, naps, medicines, weight, reminders, kitchen, shopping, challenges, multi-member. |
| F6 | **Audience**: age band, sex, goal, diet, health conditions, region, app language, family size. |
| F7 | **Health outcomes** (last 7 days, all members combined): tasks done, water-goal days, sleep, steps, active days. |
| F8 | **Feedback inbox**: messages from Help and error screens, counts by kind, crash reports in the last 7 days. |
| F9 | **App settings**: announcement banner (style, end date, link), maintenance notice, switch features off, reminder level for new families, smallest group shown. |
| F10 | Export the summary as CSV. Every visit, refresh, export and change is written to an audit log shown on the Admins tab. |

### Non-functional
| Concern | Target |
|---|---|
| Privacy (DPDP) | Only combined totals leave the server. No names, foods, medicines or user ids. Breakdown groups under `minGroup` (default 10, floor 3) show as "<10". Health outcomes appear only once `minGroup` members have logged. Privacy page says so. |
| Security | Admin = signed-in Google account whose verified email is in `admins`. Checked on every page render and API call (no client-side trust). 404 rather than 403, so the area is not advertised. Writes are rate limited and same-origin (proxy). |
| Cost | No new services. One read of `family_data` per dashboard load; fine to a few thousand families (see §6). |
| Accessibility | axe clean, tables behind every chart, works at 360 px. Owner UI is English only. |

## 2. Data

Existing tables, read only: `family_data` (each family's synced copy, JSON), `neon_auth.user`
(sign-up time), `user_settings` (language), `family_access`, `family_invites`, `push_subs`, `feedback`.

New tables (additive):

```sql
admins      (email text PK lower-case, added_by text, added_at timestamptz)
admin_audit (id bigserial PK, email text, action text, detail jsonb, at timestamptz)  -- index on at DESC
app_config  (key text PK, value jsonb, updated_by text, updated_at timestamptz)        -- one row, key 'app'
```

The first two admins were added directly in the database; further admins are added from the Admins tab.

## 3. Architecture

```
/admin (server component)            /api/admin/stats   GET (?format=csv)
  connection(); currentAdmin()       /api/admin/config  GET, PUT
  → notFound() if not admin          /api/admin/admins  GET, POST, DELETE
  → loadStats + loadConfig + admins  /api/admin/me      GET (200 admin / 404)
  → <AdminApp/> (client tabs)        /api/config        GET (public settings)

lib/adminServer.ts  currentAdmin, audit, loadConfig/saveConfig, hidden()
lib/adminData.ts    SQL reads → computeStats (India date)
lib/adminStats.ts   pure, tested: computeStats, buckets (suppression), statsCsv
lib/appConfig.ts    pure, tested: AppConfig, cleanConfig, publicConfig, liveAnnouncement
lib/appConfigClient.ts  phones: fetch /api/config (10-min cache), set <html data-off>, default reminder level
components/app/AppNotice.tsx  banner + maintenance notice in the layout; FeatureGate on feature pages
```

* **Switching a feature off** sets `<html data-off="kitchen …">`; CSS hides every link to it, and
  the page shows "turned off for now". Nothing is deleted.
* **Default reminder level** applies when a phone creates its first profile.
* **Retention** uses the latest day a family ticked anything, so "Day 7" = joined ≥7 days ago and
  active on or after day 7.

## 4. Metric definitions

| Metric | Definition |
|---|---|
| Active family (day) | ticked at least one checklist task that day (any member). |
| Stickiness | active in 7 days ÷ active in 30 days. |
| Retention day N | of families created ≥ N days ago, share whose latest active day ≥ created + N. |
| Feature use | family has that entry type in the last 30 days, or the setting is on (meds, reminders, kitchen…). |
| Health outcomes | per member over 7 days with `analytics.summarize`, then averaged across members. |

## 5. Owner workflow

1. Sign in with Google on the Account page → an **Owner dashboard** card appears for admins.
2. Overview → spot drops in active families or retention; Feature use → see what is ignored.
3. Audience → language and region guide content (e.g. more Bengali recipes).
4. Feedback → reply via support; crash counts flag bad releases.
5. App settings → announce, pause a feature, change defaults. Export CSV for spreadsheets.

## 6. Trade-offs and future work

| Choice | Why | Revisit when |
|---|---|---|
| Compute from raw family copies on each load | exact, no pipeline | > ~5,000 families: write a nightly `daily_rollup` table (per day: active, feature counts) from a scheduled job |
| Email allowlist in DB | owners add admins without a deploy | need roles (viewer vs editor) |
| Small-group suppression | DPDP-minded, no re-identification | never lower the floor below 3 |
| No page-view analytics | privacy promise, no cookies | if wanted, Vercel Web Analytics is cookieless; update the privacy page first |
