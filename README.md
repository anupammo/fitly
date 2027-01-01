# Fitly

Health and fitness website for India: free calculators, an Indian food calorie database, a blog and a daily tracker.
This is the Phase 0 web MVP from the strategy and roadmap.

## What's included

| Area | Route | Notes |
| --- | --- | --- |
| Daily checklist | `/today` | The installed app opens here. Member switcher, progress rings, a checklist built from each profile (water, steps or play, fruit and veg, protein, bedtime, yoga or balance, no sugar, medicines, sugar and salt checks), XP with haptics, confetti on a perfect day, level-up card, family board. |
| Family health | `/family` | Up to 8 profiles via a 3-step wizard (with on-device consent). Each member gets a 0 to 100 health scope that updates from check-ins, daily targets, a step-by-step improvement plan, a care plan for conditions, milestones and a weight log. Children are never scored on adult BMI. |
| Rewards | `/rewards` | Streak freeze forgives one missed day a week. Fitu the mascot coaches on Today with lines that follow progress and time of day. Family level (Beginner to Grandmaster), 13 badges, leaderboard, next milestone per member. XP and badges are derived from the log, so they cannot drift. |
| Weekly report | `/report` | Each member's week vs the last: tasks done, active days, water, XP, best habit and next focus. Shares to WhatsApp with names and percentages only. |
| Join and backup | `/join`, Family screen | "Send to another phone" makes a link with the profiles in the URL fragment (never sent to the server); `/join` previews and adds them. Full JSON backup and restore for changing phones. |
| Account and cloud backup | `/account` | Google sign-in (Neon Auth). The family syncs to a Postgres row per user: the phone sends its copy, the server merges (members by id, highest tick per task, newest profile edits, deleted members stay deleted) and returns the result. Sign out keeps data on the phone; "Delete my cloud data" removes the row. |
| Reminders | `/reminders` | Editable daily reminders. Notifications while the app is open, plus Google Calendar links and an .ics export for alarms that always ring. Server push is planned with accounts. |
| 16 calculators | `/tools`, `/tools/[slug]` | BMI (Indian cut-offs), calorie/TDEE, BMR, ideal weight, body fat, waist-to-hip, water, protein, macros, calories burned, steps to km, heart-rate zones, period/ovulation, due date, pregnancy weight gain, sleep cycle. Height in cm or ft/in. FAQ structured data on every page. |
| Indian food calories | `/calories`, `/calories/[slug]` | 77 foods with English + Hindi names, per serving and per 100 g, veg/egg/non-veg markers, search in English or Hindi. |
| Blog | `/blog`, `/blog/[slug]` | Markdown files in `content/blog`. Posts without `reviewedBy` show a notice, get `noindex` and stay out of the sitemap. |
| Daily tracker | `/tracker` | Water, steps, food (from the database), sleep, weight, mood, streaks, goals from your profile. Stored in the browser only, with data download and delete. |
| SEO | `/sitemap.xml`, `/robots.txt` | Every page is pre-rendered as static HTML. |
| PWA | `/manifest.webmanifest`, `/sw.js`, `/offline` | Installable app with icons, shortcuts (including "Add a glass of water") and install-dialog screenshots. Works offline: the home page, tracker, all tools and the food list are saved on first visit; other pages are saved as they are opened. Install banner (iPhone gets Add to Home Screen steps), update banner on new deploys, offline indicator. |

The original HTML prototypes are kept in `prototypes/`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # formula, food data and tracker tests
npm run build      # static production build
```

Set `NEXT_PUBLIC_SITE_URL` (for example `https://fitly.in`) in production so canonical URLs and the sitemap use the real domain.

## PWA notes

- The service worker is generated at build time by `src/app/sw.js/route.ts`; its cache name changes with every deploy, and old caches are deleted when the new version takes over.
- It only registers in production builds (`npm run build && npm start`), not in `npm run dev`.
- Regenerate icons after editing `scripts/icon.svg`: `node scripts/make-icons.js`.
- Regenerate install screenshots against a running build: `node scripts/make-screenshots.js`.

## Code map

- `src/lib/calculators.ts` — every health formula, pure functions with unit tests
- `src/lib/tools.ts` — tool page text (description, how it works, FAQs)
- `src/lib/toolDefs.ts` — each tool's form fields and result layout
- `src/data/foods.ts` — food database seed
- `src/lib/tracker.ts` — tracker state, goals and streak logic
- `src/lib/family.ts` — profiles, targets, daily tasks, health scope, XP, levels, streaks, milestones, badges, reminder exports (all tested)
- `src/lib/useFamily.ts` — the shared localStorage store and the confetti/XP/toast event bus
- `src/components/Icon3D.tsx` — the 3D-style vector icon set; `src/components/app/*` — app screens, avatars, rings, tab bar
- `content/blog/*.md` — articles (front matter: title, description, date, author, reviewedBy, tags, relatedTool)

## Before launch

- [ ] Dietitian panel verifies every food value against IFCT 2017, then sets `verified: true`
- [ ] Medical reviewer signs off the three starter articles (`reviewedBy` in front matter)
- [ ] Hindi versions of tool and food pages
- [ ] Accounts and cloud sync for the tracker (needs DPDP consent flow)
- [ ] Push notification reminders (water, sleep) — needs a small backend for Web Push
- [ ] Publish the PWA to Google Play as a Trusted Web Activity (Bubblewrap), then decide whether a native app is still needed


## Environment (production)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon Postgres (project `fitly`), table `family_data(user_id, data jsonb, updated_at, created_at)` |
| `NEON_AUTH_BASE_URL` | Neon Auth URL for the branch; production origin is a trusted domain |
| `NEON_AUTH_COOKIE_SECRET` | 32+ characters, signs session cookies |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Web push keys |
| `PUSH_TICK_SECRET` | Shared with the Neon function `pushtick`, which POSTs to `/api/push/tick` every 15 minutes |

Without these the app still works fully offline; `/account` shows that sign-in is being set up.
Google sign-in currently uses Neon's shared Google keys (consent screen shows Neon). Before a public launch,
create a Google OAuth client and add it in Neon Console → Auth → OAuth providers, with redirect URI
`{NEON_AUTH_BASE_URL}/callback/google`.

### Push reminders

The Reminders screen subscribes the phone for web push and sends its reminder times, converted to UTC
quarter hours, to `/api/push/subscribe` (table `push_subs`). A Neon Function `pushtick` with a schedule
trigger (`*/15 0-18 * * *` UTC, about 05:30 to 00:15 in India) calls `/api/push/tick`, which sends what is due in that quarter hour
and removes subscriptions the push service reports as gone. The service worker skips a push while
Fitly is open on screen, because the app shows the reminder itself. On iPhone, push needs Fitly added to the Home Screen.
