# 04 · Platform architecture (reusable system design)

> This is how the platform under Fitly is built, so another app can reuse the design or copy the code. It also lists every production bug we hit and how it was fixed.

## 1. Architecture at a glance

```
            ┌──────────────────────── Phone / browser ─────────────────────────┐
            │  Next.js pages (React 19)                                         │
            │   ├─ useFamily(): localStorage store (useSyncExternalStore)       │
            │   ├─ Engines (pure TS): actions, XP, streaks, badges, insights    │
            │   ├─ SyncAgent ── PUT /api/sync (merge) ───────────────┐          │
            │   ├─ ReminderAgent ─ POST /api/push/subscribe ──────┐  │          │
            │   │    └─ saves "snapshot" to Cache Storage         │  │          │
            │   └─ Service worker (/sw.js, generated per deploy)  │  │          │
            │        ├─ offline cache (precache + runtime)        │  │          │
            │        └─ push → reads snapshot → smart text        │  │          │
            └─────────────────────────────────────────────────────┼──┼──────────┘
                                                                  │  │
            ┌──────────── Vercel (Next.js server, proxy.ts) ──────┼──┼──────────┐
            │  /api/auth/* ─▶ Neon Auth (Google OAuth)            │  │          │
            │  /api/sync, /api/family/* ─▶ Neon Postgres ◀────────┼──┘          │
            │  /api/push/subscribe ─▶ push_subs ◀─────────────────┘             │
            │  /api/push/tick ─▶ web-push (VAPID) ─▶ browser push services      │
            │  /og.png, /s/og ─▶ ImageResponse (link previews)                  │
            └────────────────────────────▲──────────────────────────────────────┘
                                         │ every 15 min
                          Neon scheduled function (cron) with secret
```

## 2. Technology choices

| Layer | Choice | Why | Swap-in options |
|---|---|---|---|
| Framework | Next.js 16 App Router (Turbopack, `proxy.ts` instead of `middleware.ts`) | SEO pages and app pages in one codebase; route handlers for the API | Remix, SvelteKit |
| UI | React 19, plain CSS with tokens, no UI library | Small bundle, full control of the brand | Tailwind with the same tokens |
| Language | TypeScript (strict) | Engines are shared by phone, server and service worker | — |
| Data on the phone | `localStorage` JSON + `useSyncExternalStore` | Works offline, instant, no account needed | IndexedDB for >1 MB |
| Cloud data | Neon Postgres (serverless HTTP driver), one JSONB document per group | Simple, merges in code, cheap | Supabase, Turso, Firestore |
| Sign-in | Neon Auth (Better Auth) with Google | Zero-password, managed sessions | Clerk, Auth.js, Firebase Auth |
| Push | Web Push with VAPID through `web-push`, plus a 15-minute scheduled tick | No app-store app needed; works on Android, desktop and iPhone (installed) | FCM, OneSignal |
| Scheduler | Neon scheduled function that calls `/api/push/tick` | Close to the data, free tier | Vercel Cron, GitHub Actions |
| Images | `next/og` `ImageResponse` (server), Canvas (phone share cards) | Branded previews with no design tool | — |
| QR | `qrcode` (loaded on demand) | Small, SVG output | — |
| Tests | Vitest (116 tests) plus Playwright scripts for real-browser checks | Fast unit tests for the engines | — |
| Hosting | Vercel | Git deploys, edge cache, previews | Netlify, Cloudflare |

## 3. Code layout

```
src/
  app/                      routes (pages + route handlers)
    api/                    sync, family, push, auth
    sw.js/route.ts          service worker, generated per deploy (version = commit)
    manifest.ts, sitemap.ts, robots.ts, og.png/, s/
  components/               shared UI (Icon3D, PwaManager, ToolRunner…)
    app/                    app screens + agents (SyncAgent, ReminderAgent, Celebrations)
  lib/
    family.ts               ★ domain engine: types, actions, XP, streaks, badges, merge, parse
    habits.ts, tip.ts       check-ins, insights, daily tip
    nudges.ts               ★ smart reminder text (self-contained; runs inside the service worker)
    push.ts, pushClient.ts, webpush.ts   push scheduling (shared phone/server), client, server
    sync.ts, familyAccess.ts             cloud sync client; who can access which group
    share.ts, brand.ts      ★ sharing (image cards, links, utm), brand constants
    regions.ts              ★ countries, states, climate, festivals, regional tips
    i18n.ts, i18n-hi.ts, i18n-bn.ts      ★ translation runtime + dictionaries
    calculators.ts, tools.ts, toolDefs.ts  domain content (calculators)
    useFamily.ts            store + fx() event bus (xp, confetti, toast, levelup)
    pwaInstall.ts           install state machine for every browser
  data/foods.ts             domain reference data
content/blog/*.md           articles (gray-matter + marked)
```

★ = reusable as-is in another field: change the domain words, keep the mechanics.

## 4. Local-first data and cloud merge

1. **Single document per group.** All state is one JSON object (`FamilyState`). It is validated and migrated by `parseFamily()` every time it is read, from storage or from the network.
2. **Store:** `useFamily()` reads `localStorage` through `useSyncExternalStore`. `updateFamily(fn)` diffs the old and new family, **stamps every changed item** (`stampChanges`, `lib/stamps.ts`), then writes and notifies. If storage is full or blocked it warns once instead of failing silently.
3. **Merge per item, newest change wins** (`mergeFamily(local, remote)`, `lib/stamps.ts`):
   - `FamilyState.stamps` records when each item last changed, in whole seconds: `l[date][member][task]` for ticks; `k["m:<id>"]`, `k["r:<id>"]`, `k["w:<member>:<date>"]`, `k["g:<member>:<date>"]`, `k.region`, `k.nudge` for profiles, reminders, weigh-ins, growth entries and settings.
   - For each item the side with the later stamp wins. **A deletion is the newer side not having the item**, so deleted weigh-ins, growth entries and reminders stay deleted, and an untick (or a lower count) is not undone by the other side's higher number.
   - Stamps use the **server's clock**: every sync response carries `now`, and the phone keeps its offset (`setClockOffset`), so a phone with a wrong clock cannot win every conflict.
   - Items neither side has stamped (data from before stamps, or written by an old app version) keep the old rules: ticks `max(a, b)`, everything else from the copy with the newer `savedAt`.
   - Unchanged as before: members are united by id minus `removed`; diary entries, shopping items and challenges carry their own `at` (+ `gone` tombstone); check-in answers are latest `at` per member-day; Google links travel on `linkedAt`.
   - Housekeeping: tick stamps older than 60 days are dropped (those days fall back to `max`); check-in answers older than 400 days are dropped; removed shopping items are remembered for a year.
   - Lesson: "larger number wins" and "whole copy saved last wins" both lose edits. Stamp per item from day one in any local-first app.
4. **Server write:** read the row, merge, then `UPDATE … WHERE updated_at = <read value>`, with up to 3 retries, otherwise 409. Read `updated_at::text` (see lesson 2).
5. **Client sync:** on open, after a 3-second pause following any change, on returning to the app (at most once every 30 seconds), and on reconnect. If the local copy changed during the request, keep it and sync again.
6. **Migrations:** add optional fields, and migrate inside `parseFamily()` (example: `addNudges` adds the new reminders once and removes untouched old ones).

## 5. Sign-in (Neon Auth with Google)

- The client calls `authClient.signIn.social({ provider: "google", callbackURL })`.
- Google returns to `callbackURL?neon_auth_session_verifier=…`. That one-time code must be exchanged for a session cookie.
- `src/proxy.ts` runs only when that parameter is present and lets Neon's middleware exchange it on the server. Its `loginUrl` must never be a real page.
- The client must **not** remove the verifier from the address bar before the exchange (lesson 1). The service worker must not cache that request.
- If the person is still signed out after returning, the page shows a clear message suggesting they open the link in Chrome, not inside the WhatsApp browser.

## 6. Shared groups (households)

- `family_data.user_id` = the owner's id. `family_access(user_id → family_id)` lets other accounts read and write it.
- `familyIdFor(user)` decides which document each request touches.
- Joining merges the joiner's own cloud copy into the group, then deletes theirs. Leaving gives them a copy.
- Invites are random 12-character codes from an unambiguous alphabet, and expire after 7 days.

## 7. Web push pipeline

1. The phone asks for permission and subscribes with the VAPID public key.
2. `POST /api/push/subscribe` stores the endpoint, keys and the **schedule**. The schedule is the reminders, converted from local `HH:MM` to UTC 15-minute **slots** using the phone's time-zone offset, plus titles and labels in the chosen language.
3. The scheduler calls `POST /api/push/tick` every 15 minutes with the secret. The server selects subscriptions whose `slots` contain the current slot and whose `last_sent` is different, sends each due reminder, and marks it sent. A 404 or 410 from the push service deletes the subscription.
4. The service worker receives the push:
   - It skips showing it if a Fitly window is focused.
   - It reads the snapshot from Cache Storage (`snap-fitly` / `/__fitly-snap`).
   - It picks the text with `pickNudge()` and the buttons with `nudgeActions()`.
   - It shows the notification with the brand icon and badge.
5. On tap, it focuses an open window or opens one at `data.url`. An action button carries its own URL (`/today?add=water`).

`pickNudge` and `nudgeActions` are injected into the service worker as `(${fn.toString()})`. They must therefore be **self-contained**: no imports and no outside variables. A test evaluates them standalone.

## 8. PWA and offline

- The manifest has `id`, `start_url` with `?source=pwa`, `display: standalone`, maskable icons, shortcuts, screenshots and `related_applications`.
- The service worker is generated by a route at build time. Its version is the commit SHA, so every deploy creates new caches and removes old `fitly-*` caches (the snapshot cache is named `snap-fitly` so it survives).
- **Strategies:**
  - Pages: network first, falling back to cache, then `/offline`.
  - `/_next/static`, icons and screenshots: cache first.
  - Other GET requests: stale-while-revalidate.
- **Updates:** the new worker waits and a banner offers **Update**. On tap it messages `registration.waiting`, the newest one (lesson 3). If there's no takeover after 4 seconds it reloads, and a session flag finishes the switch.
- **Install:** a state machine (`pwaInstall.ts`) covers Chrome's prompt, Samsung, iPhone Safari ("Share → Add to Home Screen"), in-app browsers, and failures. There is always a visible way to install.

## 9. Link previews and share cards

- **One template, many images.** `lib/og.tsx` exports `ogImage(card)` (the design in 02 §4a) and `shareMeta({title, description, image})`, which returns both `openGraph` and `twitter` tags. `lib/ogCards.ts` says what each page's card shows.
- **Static per-page images:** `app/og/[kind]/[slug]/route.tsx` with `generateStaticParams` builds one PNG per tool, food, blog post and app page at deploy (`force-static`, `dynamicParams = false`). Every public page's metadata calls `shareMeta(... ogPath(kind, slug))`. A page that sets `openGraph` replaces the parent's whole object, so always go through `shareMeta`.
- **Achievements:** `/s?k=streak&n=7&by=Name` → `generateMetadata` → `/s/og?…` (dynamic, same template). Only a letters-only first name goes in the link.
- **Icons inside images:** the image renderer can't run React components, and `react-dom/server` can't be imported in the app router. `svgMarkup()` serialises Icon3D's elements to an SVG string (data URI). `/i3d/<name>` serves the same SVG as a file for canvases.
- **Fonts:** Inter TTF files read with `fs` from `assets/fonts` (`process.cwd()` path so the deploy includes them).
- **Phone-drawn card:** `shareImage()` draws 1080×1350 on a canvas (icon from `/i3d`, QR from `qrcode`), and shares the file through `navigator.share({ files })` when supported, else the link.

## 10. Internationalisation

- The **English text is the key**: `t("Water goal on 7 days")`. A missing translation falls back to English.
- Placeholders: `{n}`, `{a}`, `{b}` and others match numbers only. Patterns are compiled per language, so sentences built in code are translated too.
- Dictionaries live one per file. A test checks that every Hindi key exists in Bengali with the same placeholders, and that strings generated by the engines are covered.
- The language is detected from `navigator.language`, stored per device, and sent with the push schedule so notifications match.
- For a new language: copy `i18n-bn.ts`, translate in batches aligned by index, and add the language to `LANGS` and the test.

## 11. Security and privacy

- Health or personal data is stored on the phone, and in Postgres only for signed-in users. It is never placed in URLs, push payloads or analytics.
- Push payloads carry only the reminder id, title and label. The personal text is built on the device from the local snapshot.
- Shared links contain a first name made of letters only, plus the achievement.
- Location: only area names are kept (country, state, district, block, town, PIN), never coordinates or a street address. PIN and reverse-geocode lookups run from the phone to India Post and BigDataCloud; the server never sees the position.
- **Personal vs shared data:** anything about one person that the family shouldn't see (phone numbers, verification state, social handles, account language) lives in `user_settings`, keyed by the user id, never in the shared family JSON. Numbers are masked on screen and in exports to other people.
- **Verification:** codes are created, sent and checked by Twilio Verify; the app stores only `*_verified_at`. Changing a number clears it. Rate limits are enforced in one SQL `UPDATE … WHERE` (1 a minute, 6 a day per user), so two quick taps can't both pass.
- Every API route checks the session, responses use `Cache-Control: no-store`, the request size is capped at 4 MB (counted in bytes; above it the phone shows "too large to sync" instead of retrying silently), and SQL uses parameters (tagged templates).
- The scheduler endpoint is protected by a secret header.
- India's DPDP Act 2023: get clear consent at sign-in, offer delete (Account → Delete cloud copy), and collect the minimum.
- Never print secrets in logs or tooling output.

## 12. Testing and release checklist

1. `npm run typecheck && npm test && npm run build`
2. Real-browser checks with Playwright, at Pixel 7 size and on desktop:
   - The pages that changed, in English and Bengali.
   - No horizontal scroll and no page errors.
   - Share sheets open on screen.
   - The QR code decodes.
3. Service worker: `node --check` on `/sw.js`; simulate a push in the worker and check the icon, badge and actions.
4. Deploy to production, then check the deployment is READY with no alias error.
5. On a phone: accept **Update**, press **Test** on Reminders, and make sure sync shows "Backed up".

## 13. Lessons learned (production bugs and fixes)

| # | Symptom | Root cause | Fix | Applies to |
|---|---|---|---|---|
| 1 | Google sign-in "did nothing"; accounts existed but no data | The Account page called `history.replaceState` on mount and wiped `neon_auth_session_verifier` before the auth client read it | Remove only your own parameters; exchange the code on the server in `proxy.ts`; skip the plain session probe while the verifier is present; the service worker ignores those URLs | Any OAuth flow that returns with a code in the URL |
| 2 | Shared family never synced; every save after the first returned "busy" | The Postgres driver parses `timestamptz` into a JS `Date` (milliseconds), so the optimistic `updated_at = $1` never matched microseconds | Select `updated_at::text` and compare `= $1::timestamptz` | Any optimistic lock on timestamps with the Neon or pg drivers |
| 3 | "Update" button did nothing | The banner kept the worker from the first of two quick releases. It became redundant, and messages to it are dropped. | Always message `registration.waiting`; show "Updating…"; reload after 4 seconds; a session flag finishes the switch | Every PWA update prompt |
| 4 | Notifications showed a grey square or bell, not the logo | The badge was a full-colour PNG; Android keeps only the alpha shape | A white-on-transparent badge plus a full-colour icon on every notification | Every web or Android notification |
| 5 | Share sheet from the header opened off-screen | `backdrop-filter` on the header creates a containing block for `position: fixed` children | Render sheets with `createPortal(…, document.body)` | Any modal opened from a frosted or transformed parent |
| 6 | Installed pages reloaded once on first visit (test noise) | `controllerchange` fires when the first service worker claims the page | Expected; tests wait for load after the first claim | Playwright tests of PWAs |
| 8 | Returning users saw "Create your first profile" and a sign-up hero | The homepage is static HTML; it can't know about the family stored on the phone | A tiny `<head>` script sets `data-family` from `localStorage` before paint; CSS swaps `.for-new` / `.for-returning`; a client flag component keeps it right after sync | Any static page with logged-in or returning-user variants |
| 9 | Build failed: "You're importing a component that imports react-dom/server" | Used `renderToStaticMarkup` to turn icons into SVG for preview images | A 20-line element-to-SVG serialiser (`svgMarkup`) | Server-rendered images that reuse React SVG components |
| 10 | Preview titles looked thin and broke "12-" / "day" across lines | The image renderer's built-in font has one weight; it breaks at hyphens | Bundle Inter 400/600/800; replace hyphens between letters with U+2011 | Every `next/og` image |
| 11 | A "Verified" chip stretched and squeezed the email onto two lines | A `flex: 1` rule on `> span` also matched the chip | `> span:not(.verify-pill)` | Generic child selectors in flex rows |
| 12 | Header overflowed on 320 px phones after adding a button | Five controls plus the word mark | Below 380 px: smaller gaps and 34 px buttons; below 350 px the Install button shows only its icon | Every header that grows |
| 7 | Hindi keys hard to parse with regex | Mixed quoted and unquoted keys | Import dictionaries with Node's TS support (`--experimental-strip-types`) for tooling | i18n tooling |

## 14. Cost profile (at small scale)

Vercel Hobby, the Neon free tier (Postgres + Auth + scheduled function) and web push (free) cost ₹0 a month up to a few thousand daily users. The first paid steps are Vercel Pro (for logs and analytics retention) and Neon Launch (for more compute hours).
