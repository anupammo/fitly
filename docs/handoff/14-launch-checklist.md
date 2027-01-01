# 14 · Launch checklist (Fitly, and any app in this family)

> Use this before a public launch, a Play Store release, or a client handover. Each item has an owner type: **Dev** (engineering), **Prod** (product owner), **Med** (clinical reviewer), **Legal**, **Mkt** (marketing) or **Ops**. Items marked ✅ are already done in Fitly (last updated 14 Dec 2026). Items marked 🔑 need a decision, an account or a key from the owner.
>
> Rule: launch only when every **Blocker** is ticked. **Should** items can follow in the first two weeks. **Nice** items can wait.

## 1. Product readiness

| ✓ | Item | Owner | Level |
|---|---|---|---|
| ✅ | Core loop works end to end: create profile → daily checklist → tick → XP, streak and badges → weekly report | Dev | Blocker |
| ✅ | Every checklist card opens its details: food and drink choices, nutrition, activity log, why it matters (01 "Checklist details") | Dev | Blocker |
| ✅ | Firm alerts: in-app warnings with tone and vibration, follow-up notifications, settings for level, tone, vibration and quiet hours | Dev | Should |
| ✅ | Family sharing across phones (invite link, Google sign-in, sync merge) and each member's Google photo | Dev | Blocker |
| ✅ | English, Hindi and Bengali for every app screen; the i18n test passes | Dev | Blocker |
| ✅ | Public pages in Hindi and Bengali (06 #4): share pages (link carries `l=hi/bn`), all calculators with their results, FAQs and how-it-works, the food calorie chart and food pages (Bengali dish names added), and the blog with full article translations in `content/blog/hi|bn`. English stays in the HTML for search engines; the chosen language shows after load. Native-speaker review still pending | Dev | Should |
| ✅ | Onboarding in 60 seconds with a skippable tour (06 #8) | Dev | Should |
| ✅ | Offline page, app error page and global error page; sync shows "Not synced yet" on failure | Dev | Blocker |
| ✅ | Empty states and error messages checked on every screen with no data, no network and a slow 3G connection (29 routes, Dec 27; fixed the bare Kitchen empty state and a first-visit reload that wiped the new-profile form) | Dev | Blocker |
| ✅ | Accessibility pass: axe (WCAG 2.2 AA) clean on 23 pages in light and dark; every sheet moves focus in, keeps Tab inside, closes on Escape and returns focus (`lib/useDialog.ts`); no sideways scroll at 200% text; reduced motion honoured | Dev | Blocker |
| ◐ | Spot-check with TalkBack on Android and VoiceOver on iPhone. Automated axe check (WCAG 2 A/AA) on 13 screens: 0 violations. Manual screen-reader pass still to do on a real phone | Dev | Should |
| ☐ | Tested on real low-end Android (2 GB RAM, Android 10), a mid-range Android, an iPhone (Safari, installed PWA) and desktop Chrome | Dev | Blocker |

## 2. Health and content safety

| ✓ | Item | Owner | Level |
|---|---|---|---|
| ☐ 🔑 | Named clinical reviewer (doctor or registered dietitian) signs off the targets, task wording, warnings and condition advice. **Review pack ready:** `23-clinical-review-pack.md` | Med | Blocker |
| ☐ | Food values verified against IFCT 2017 (NIN); fill `docs/handoff/food-check.csv` and run `node scripts/food-check.mjs apply` (updates values and lists checked foods in `src/data/verified.ts`); vitamins and minerals in `src/data/micros.ts` stay "about". Until then the app says "approximate" | Med | Should |
| ☐ | Daily-needs table (`dailyNeeds` in `src/lib/diary.ts`, ICMR-NIN 2020) reviewed | Med | Should |
| ✅ | Disclaimers: medical-advice notice in the site footer, tool pages and blog posts; pregnancy and medicine tasks say "as your doctor advised". Check the health score and food pages carry it too | Prod | Blocker |
| ✅ | No weight-loss target for children or pregnant women; children get growth percentiles (WHO), not BMI goals | Med | Blocker |
| ☐ | Warning wording reviewed so it motivates without shaming; quiet hours on by default (22:30–07:00) ✅ | Med | Should |
| ✅ | Emergency guidance: a "Call 108 / 112" line wherever chest pain, fainting or very high sugar could come up | Med | Should |

## 3. Privacy, legal and compliance (India first)

| ✓ | Item | Owner | Level |
|---|---|---|---|
| ✅ | Data stays on the phone until the person signs in; sign-in backs up and shares the family | Dev | Blocker |
| ✅ | "Download my data" and "Remove my contact details" in Settings | Dev | Blocker |
| ✅ | Account deletion that removes the family copy, push subscriptions and settings from the database (Play Store requires an in-app path **and** a web link) | Dev | Blocker |
| ◐ 🔑 | Privacy policy with DPDP rights, consent, breach notice and grievance officer, plus `/terms`, are live as drafts. **A lawyer must review** them (brief with 16 questions: `24-legal-brief.md`), and a grievance email must be added | Legal | Blocker |
| ✅ | Consent screen for children's profiles (a parent adds them; no child signs in) | Legal | Blocker |
| ✅ | Analytics notice: `/privacy#analytics` (no cookies, so no cookie banner needed) | Legal | Should |
| ✅ | Third-party list (Vercel, Neon, Google, Twilio when enabled, push services) on the privacy page | Legal | Should |
| ◐ | Data processing terms of each third party: listed with links in `20-data-processors.md`; owner to download and save each one | Legal | Should |
| ✅ | Security review: run `/security-review`, dependency audit (`npm audit`), headers (CSP, HSTS), rate limits on `/api/*`, secrets only in Vercel env | Dev | Blocker |

## 4. Accounts, keys and infrastructure

| ✓ | Item | Owner | Level |
|---|---|---|---|
| ☐ 🔑 | Own Google OAuth app with the Fitly name and logo on the consent screen (06 #1) | Ops | Blocker |
| ✅ | Custom domain: **fitly.anupammondal.in** is the main address (1 Jan 2027), with HTTPS. `NEXT_PUBLIC_SITE_URL`, canonical links, sitemap, Neon Auth trusted domains, Digital Asset Links and the Android app (v1.2.0) all use it. The old vercel.app address now forwards: page visits carry the browser's saved data to the new address (`src/lib/moveSite.ts`, `/move`), crawlers and links get a 308, and its API keeps working for older app versions. A shorter domain such as fitly.in can come later | Ops | Blocker |
| ✅ | Web push keys (VAPID) and the 15-minute scheduled sender (Neon function → `/api/push/tick`) | Dev | Blocker |
| ☐ 🔑 | Twilio keys for mobile and WhatsApp verification (12 §3) | Ops | Should |
| ✅ | Database: point-in-time restore on and a daily snapshot schedule | Ops | Blocker |
| ✅ | Database restore drill done once (2026-12-28: point-in-time branch matched main; snapshot restore verified; steps in `18-incident-playbook.md`) | Ops | Blocker |
| ✅ | `/api/health` route that pings the database (06 #6) | Dev | Blocker |
| ✅ | Monitoring and alerts: sync errors, push failures and crashes go to `ops_events`; admins get a phone alert (max 1/hour); Admin → System health shows the 15-minute heartbeat. Optional: an outside uptime monitor on `/api/health` for email alerts | Ops | Blocker |
| ◐ | Analytics: Vercel Web Analytics on (Dec 27), cookieless, query strings and doctor-link tokens stripped, opt-out in Settings. Funnel events (custom events) need Vercel Pro; the admin dashboard already shows active families and activation | Prod | Should |
| ✅ | Load test (Dec 27, local 4 cores): pages 880–1,470 req/s, share page 335 req/s, preview image 48/s (now edge-cached a week). Worst-case family (8 people, 2 years) is 1.24 MB, 26 KB gzipped, 44 ms server work per sync. Push sends capped at 50 at a time | Dev | Should |
| ✅ | Production deploys from the release branch via Vercel; previews per commit | Dev | Blocker |

## 5. Quality gates (run for every release)

| ✓ | Item | Owner | Level |
|---|---|---|---|
| ✅ | `npx tsc --noEmit` clean | Dev | Blocker |
| ✅ | `npx vitest run` all green (232 tests at the time of writing) | Dev | Blocker |
| ✅ | `npx next build` passes | Dev | Blocker |
| ◐ | End-to-end smoke test: `npm run smoke` (new profile → tour → tick → reload → Hindi share page and image → language switch → offline → health). Run `npm run check` before each release (types, unit tests, build, then this smoke test against the build). Two-phone offline sync is covered by `src/lib/twoPhones.test.ts`; Google sign-in still needs a manual test; no CI while GitHub Actions is unavailable. Sign-in and second phone are not covered (needs real Google sign-in) | Dev | Should |
| ✅ | Lighthouse on `/` and `/today` (mobile): Performance ≥ 85, Accessibility ≥ 95. Dec 27: `/` 99/100, `/today` 99/100 (was 84; welcome now rendered on the server), BMI tool 100/100 | Dev | Should |
| ✅ | No horizontal overflow at 360 px on every app screen (checked with Playwright per feature) | Dev | Blocker |

## 6. Store and distribution

| ✓ | Item | Owner | Level |
|---|---|---|---|
| ✅ | Installable PWA: manifest, maskable icons, screenshots, shortcuts, offline page, update banner | Dev | Blocker |
| ☐ 🔑 | Play Store developer account; app built as a Trusted Web Activity (Bubblewrap) with Digital Asset Links on the domain | Ops | Should |
| ◐ | Play listing in English, Hindi and Bengali: text, 8 screenshots and the feature graphic per language ready (`19-play-store-listing.md`, `docs/play-assets/`); upload once the Play account exists | Mkt | Should |
| ◐ 🔑 | Browser extensions for Chrome, Edge and Firefox built and tested (`25-browser-extensions.md`, `extension/packages/`); load once with a real sign-in, then create the store accounts (Chrome US$5) and upload | Mkt | Nice |
| ◐ | Play Data safety form and Health apps declaration: answers drafted in `19-play-store-listing.md`; enter them in the Play Console | Legal | Should |
| ◐ | Content rating questionnaire; target audience includes children only through parents (answers in `19-play-store-listing.md`) | Legal | Should |

## 7. Marketing and launch

| ✓ | Item | Owner | Level |
|---|---|---|---|
| ✅ | Share cards (4:5 post and 9:16 story), link previews per page, UTM tags on every shared link | Dev | Should |
| ◐ | Launch page copy and a 30-second demo video (Hindi and Bengali voice-over): copy and script ready in `21-launch-copy.md`; recording still to do | Mkt | Should |
| ☐ | 20–50 beta families for two weeks; collect bugs and quotes; fix blockers. **Kit ready:** `26-beta-kit.md` (invites, plan, exit questions, pass marks) | Prod | Blocker |
| ☐ | WhatsApp community or channel for early users (the feedback form is already in Help) | Mkt | Nice |
| ◐ | Blog: 10 posts on Indian food and family health, each in English, Hindi and Bengali. All stay out of search until a doctor reviews them | Mkt | Nice |
| ◐ | Press and partner list (schools, housing societies, clinics, gyms): `22-partners.md`; contacts to fill in | Mkt | Nice |

## 8. Support and operations after launch

| ✓ | Item | Owner | Level |
|---|---|---|---|
| ✅ | In-app "Help and feedback" page with a feedback form | Dev | Blocker |
| ☐ 🔑 | Support email shown in Help, with replies within 24 hours | Ops | Blocker |
| ✅ | FAQ: sync across phones, notifications not arriving (battery saver), changing language, deleting data | Ops | Should |
| ✅ | Incident playbook: `18-incident-playbook.md` (alerts, severity, rollback, feature switches, restoring a family, telling users, breach reporting) | Ops | Blocker |
| ◐ | Weekly metrics review: admin Overview → **This week** compares new families, first-week activation, active families, reminder sign-ups, feedback and crashes with last week, plus D7 return and push opt-in, with plain-language tips. Page visits in Vercel Analytics; share rate needs Vercel Pro custom events. Owner still to review it every Monday | Prod | Should |
| ◐ | Monthly review of warnings: admin Overview → **Warnings, last 30 days** (anonymous daily totals of warnings shown, snoozed, acted on, level changes and reminder switch-offs, with tips). Owner to review monthly | Prod | Should |

## 9. Launch day run-sheet

1. Freeze the release branch; run the quality gates (section 5).
2. Deploy to production; confirm the deploy is READY and the domain alias has no error.
3. Smoke test on a real phone: install, create a family, tick, receive a test notification, share a card.
4. Turn on monitoring alerts and watch errors for 2 hours.
5. Post the launch message to beta families and channels with UTM-tagged links.
6. Day 1, 3 and 7: review metrics and the support inbox; fix the top 3 issues.

## 10. Reusing this checklist for a sister app or a client

Copy this file, keep sections 3–9 as they are (they are domain-neutral), and rewrite sections 1–2 for the field: for finance, swap the clinical reviewer for a SEBI-registered adviser and the food data for rate tables; for astrology, swap for a panchang data licence and content rules (11); for motor, swap for the road-tax and insurance tables (10).
