# 06 · Roadmap: upcoming features, UI/UX and brand

> This is a ranked plan for Fitly. Items marked 🌐 are platform features: build them once and every sister app gets them. Effort: S ≤ 2 days, M ≤ 1 week, L > 1 week.

## Competitive plan: upcoming checklist

Phases, blueprints and system design for each item are in **13**. Tick items here as they ship and move them to Done. Owner and dates are filled in at planning.

**P1 · Weeks 1–6 · Close the logging gap**
- [ ] Photo meal log with portion confirm (13 §3.1) — M
- [x] Voice log in English, Hindi and Bengali, on the phone without AI (13 §3.2) — M ✅ Dec 2026
- [ ] Twilio keys added in Vercel; mobile and WhatsApp verification tested live (12 §3) — S
- [ ] WhatsApp morning plan and weekly report, opt-in (13 §3.3) — M
- [x] Profile completeness meter + "All set" badge (13 §3.4) — S ✅ Dec 2026
- [x] 9:16 story card for Status and Stories (13 §3.5) — S ✅ Dec 2026
- [ ] AI gateway `lib/ai.ts` with caps and cost log (13 §4) — S
- [ ] Analytics events for every metric in 13 §2 (also #2 below) — S

- [x] Checklist cards open details: food, drink and activity choices with vitamins and minerals, personal recommendations (01) — M ✅ Dec 2026
- [x] Firm alerts with tone, vibration, follow-up notifications and per-phone settings (01) — M ✅ Dec 2026
- [ ] Launch checklist blockers cleared (14) — M

**P2 · Weeks 6–14 · Family moat**
- [ ] Caregiver mode with alerts across cities (13 §3.6) — L
- [x] Family challenges inside one family (13 §3.7; was #9) — M ✅ Dec 2026
- [ ] Cross-family challenges with join codes and a leaderboard (13 §3.7) — M
- [x] Kids' growth percentiles on WHO charts (13 §3.8) — M ✅ Dec 2026
- [ ] Vaccine schedule and reminders (with records, 08 §5) — S
- [x] One family shopping list with weekly suggestions (13 §3.9) — M ✅ Dec 2026
- [~] Play Store app (TWA) + Health Connect step and sleep sync (13 §3.14; was #17, #18) — L. Built: app + step sync (see 17-android-app.md); next: Play listing, sleep sync
- [ ] Notify bus and rules engine (13 §4) — M

**P3 · Months 4–6 · Health depth**
- [ ] Medical records phase 1 + lab-report reading (08, 13 §3.11; was M1) — L
- [ ] Emergency card and doctor share PDF (13 §3.12) — M
- [ ] Pregnancy and new-mother track, clinician reviewed (13 §3.10) — M
- [ ] Condition programs: diabetes, BP, PCOS, thyroid, fatty liver (13 §3.13) — L
- [ ] Consent ledger (13 §4) — S

**P4 · Months 6–9 · Coach and context**
- [ ] AI coach in Hindi and Bengali with eval set (13 §3.15; was #19) — L
- [ ] Festival and weather / AQI nudges by district (13 §3.16; was #13) — M
- [ ] Tamil, Telugu, Marathi, Gujarati, Kannada (13 §3.17; was #15) — M each
- [ ] Lite mode and SMS fallback (13 §3.18) — M

**P5 · Months 9–12 · Scale and revenue**
- [ ] Wearables through Health Connect: Mi, Noise, boAt (13 §3.14; was #21) — M
- [ ] Partner dashboards with k-anonymity (13 §3.19) — L
- [ ] Fitly Plus per family with UPI autopay; entitlements (13 §3.20; was #22) — L
- [ ] Lab-test and pharmacy partners, clearly labelled (13 §3.20) — M

## Now (next 4–6 weeks): trust, polish, measurement

| # | Item | Why | Effort | 🌐 |
|---|---|---|---|---|
| 1 | **Own Google OAuth app** (Fitly name and logo on the consent screen) | Trust at sign-in; the shared Neon app shows the wrong brand | S | 🌐 |
| 2 | **Privacy-friendly analytics** (Vercel Web Analytics or Plausible) reading the UTM tags; funnels for install, push opt-in, first tick, D7 | We tag every share but count nothing | S | 🌐 |
| 3 | **Weekly report reminder** (Sunday 19:00) + monthly recap card | Closes the weekly loop; very shareable | S | 🌐 |
| 4 | **Translate public pages and `/s`** (Hindi, Bengali) + `hreflang` | Shared links open in English today; SEO in regional languages | M | 🌐 |
| 5 | **Indic fonts for preview images** (Noto Sans Devanagari and Bengali subsets in `ImageResponse`) | Names in Hindi or Bengali are dropped from previews today | S | 🌐 |
| 6 | **Error and uptime monitoring** (Sentry or Vercel logs plus an alert on `/api/sync` 409 and 5xx) | We found the sync bug from user reports, not alerts | S | 🌐 |
| 7 | **Per-member "+1" from a notification** (the action names the member) | The current +1 goes to the selected member | S | |
| 8 | **Onboarding in 60 seconds** (3 screens: who, goal, reminders) with a skippable tour | Faster first value; higher push opt-in | M | 🌐 |

## Next major feature: family medical records (full spec in 08)

| # | Item | Why | Effort | 🌐 |
|---|---|---|---|---|
| M1 | **Health file per member** (allergies, conditions, medicines, vaccines with child schedule, vitals and trends, visits), emergency card, printable A4 summary, app lock, medicine and vaccine reminders | Families have no single place for medical history; it feeds the daily loop | L (2–3 wks) | |
| M2 | **Documents + doctor links** (encrypted uploads, expiring view-only links with PIN, revoke and access log, PDF with attachments, QR at the clinic) | Safe sharing with doctors and family | L (2–3 wks) | 🌐 Records vault |
| M3 | **ABHA / ABDM connected records**, FHIR import and export, reading lab reports by OCR | Pull records from hospitals and labs automatically | L (4–8 wks) | |
| M4 | **Plain-language lab explanations and a doctor summary** (AI, grounded, not advice) | Understand reports; better consultations | M–L | 🌐 |

## Next, from the Settings release

- **Turn on number verification:** Twilio account and keys (01 §7). Then use verified WhatsApp numbers for opt-in WhatsApp reminders and the weekly report (WhatsApp Business templates, opt-in recorded in `prefs.whatsappTips`).
- **Use the location profile:** district-level weather and heat alerts, local festival dates by state, nearby PHC/hospital list on the emergency card (medical records, 08), and anonymous district dashboards for partners (aggregate only, minimum group size 50).
- **Profile completeness meter** on Settings (photo, language, verified number, location, each member) with XP for each step.
- **More sign-in choices:** Apple and Microsoft through Neon Auth; phone-number sign-in once SMS is live.
- **Preview images in Hindi and Bengali:** bundle Noto Sans Devanagari and Bengali for `next/og` and pick the image by `?lang=`.
- **Story-size card (9:16)** as a second achievement format for WhatsApp Status and Instagram Stories.

## Next (1–3 months): retention and growth

| # | Item | Why | Effort | 🌐 |
|---|---|---|---|---|
| 9 | **Family challenges** (7-day water or steps challenge between members or families, opt-in) | Social accountability drives D30 | M | 🌐 |
| 10 | **Referrals** (personal invite code → both get a streak freeze plus a badge) | Turns sharing into tracked growth | M | 🌐 |
| 11 | **Public profile `/u/handle`** (opt-in: level, badges, streak; never health numbers) and **linked social handles** (Instagram, YouTube, Facebook links only, no tokens) | Next phase from the growth plan | M | 🌐 |
| 12 | **Auto share prompt at milestones** (streak 7 / 30, level up, first kg) with the pre-made card | Shares at peak pride | S | 🌐 |
| 13 | **Festival campaigns by region** (Pujo step challenge, Navratri fasting-safe plan, Ramzan hydration timing) | Regional relevance plus PR moments | M | 🌐 |
| 14 | **Grandparent mode** (fewer tasks, larger text, voice reminders in Hindi and Bengali) | Elders are a big share of Indian families | M | |
| 15 | **More languages**: Tamil, Telugu, Marathi, Gujarati, Kannada | Reach beyond the Hindi and Bengali belts | M each | 🌐 |
| 16 | **Food logging upgrade**: 500+ Indian dishes, photo log, regional thalis | Food is the most-asked feature | L | |
| 17 | **Step sync** (Health Connect on Android through a TWA; Apple Health through an iOS wrapper later) | Steps logged by hand get skipped | L | |

## Later (3–9 months): platform and expansion

| # | Item | Why | Effort | 🌐 |
|---|---|---|---|---|
| 18 | **Play Store app (TWA)** with a home-screen widget (rings + streak) and Health Connect | Discovery, widgets, trust | M | 🌐 |
| 19 | **AI coach (Fitu chat)** that answers in Hindi or Bengali, grounded in the profile and the checked content, with a "not medical advice" guard | Personal help at scale | L | 🌐 |
| 20 | **Doctor and dietitian connect** (share a report PDF with a professional; consent-based) | Value for conditions (diabetes, PCOS) | L | |
| 21 | **Wearables** (Mi Band, Noise and boAt through Health Connect) | Automatic data | L | |
| 22 | **Premium (Fitly Plus)**: plans for conditions, unlimited family, custom challenges, ad-free reports; UPI autopay | Sustainability | L | 🌐 |
| 23 | **White-label kit**: run a sister app from one codebase by setting `BRAND` + `DOMAIN` config (see 07) | Faster launches in other fields | L | 🌐 |
| 24 | **Offline AI tips** (on-device small model for tips without network) | Rural reach | L | 🌐 |

## UI and UX upgrades

- **Motion:**
  - View Transitions between tabs.
  - A spring ring fill on each tick.
  - A streak flame that grows with the streak.
- **Today screen:**
  - A "next best action" card at the top.
  - Swipe to tick.
  - Long-press for details.
- **Empty states with the mascot** for every list (no badges yet, no reminders, no region).
- **Smart defaults:** guess the region from the time zone and language, and confirm with one tap.
- **Settings hub:** one page for language, reminders, units, privacy, data export and delete.
- **Data export** (JSON and PDF report) and **import**.
- **Haptic language:** a light tap on a tick, success on a perfect day, a warning on streak risk.
- **Accessibility audit** (WCAG 2.2 AA): a larger-text option, high-contrast mode, screen-reader pass in Hindi and Bengali.
- **Performance budget:** under 150 KB JS on Today; LCP under 2.0s on 4G; INP under 200ms.
- **Seasonal skins:** Diwali, Pujo and Holi accents applied by date and region (never hiding content).

## Brand identity work

- **Logo system:** primary mark, white badge, monochrome, a festival variant, and a minimum-size rule. Add an app-store feature graphic.
- **Word mark font:** one custom display face for "Fitly" (and later for the sister apps' names) so the brand reads the same in images and UI.
- **Mascot pack:** Fitu in 8 moods plus regional outfits (Pujo, Diwali, cricket season); stickers for WhatsApp.
- **Voice guide:** 50 approved lines per language (greetings, praise, streak risk, errors), plus words never to use.
- **Brand frames:** templates for Status and Reels (9:16) and the feed (1:1, 4:5) with the logo lock-up.
- **Family-of-apps architecture:** "Fitly / Padhly / Paisly / Tarly / Drivly / Tripsly", with one shared shape and a colour per app. See 02 §10 and 05.

## Done (for reference)

- Phase 0 MVP: 16 calculators, Indian food calories, blog, tracker
- Competitive plan, first wave (Dec 2026): setup meter, Google photos on profiles, voice food log, 9:16 story card, family shopping list, family challenges, child growth on WHO charts
- PWA: install everywhere, offline, update banner (fixed), shortcuts
- Family profiles, health score, daily checklist, XP, levels, badges, streak freeze, Fitu, weekly report
- Google sign-in, cloud sync with merge (fixed), shared family across phones by invite
- Web push day plan with smart text, action buttons, Light / Balanced / Coach levels
- Hindi and Bengali; regional tips by state and festival
- Achievement cards, link sharing everywhere, QR codes, UTM tags, rich previews
- Brand on every notification, toast, card and preview
- Returning-family homepage: greeting, continue button, live "Your family today" card with next steps; homepage translated
- Settings: language saved to the account, verified email, mobile and WhatsApp (code verification ready, needs Twilio keys), detailed location with PIN lookup and per-member places, social profiles, data download and removal
- 10 new account icons; an icon on every settings section and field
- Water in ml and litres beside glasses
- One professional preview design for every page (static per tool, food, blog post and app page) and a 4:5 achievement card with QR code
