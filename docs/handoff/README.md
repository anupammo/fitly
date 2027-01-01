# App family blueprint (Fitly handoff pack)

**This pack is the blueprint for every upcoming app in the family.** Fitly is the reference build. New apps for education, finance, astrology, automobile, travel or any other field start from this pack, not from scratch.

This pack explains how Fitly works and how to reuse its design and systems for other apps.

Fitly is a health and fitness PWA for Indian families. It is live at https://fitly.anupammondal.in (the old https://fitly-virid-phi.vercel.app forwards to it). Its parts were built so the same patterns work in other fields: education, personal finance, astrology, cars and bikes, travel, and more.

Each file stands on its own, so you can share one without the others.

| # | File | Read it if you are… | What it covers |
|---|------|---------------------|----------------|
| 1 | [01-product-fitly.md](01-product-fitly.md) | taking over Fitly | Every screen, feature, data rule, API, setting and known issue in the live app |
| 2 | [02-brand-and-design-system.md](02-brand-and-design-system.md) | a designer, or building any app in this family | Brand identity, tokens, type, components, motion, notification branding, accessibility, and how to re-skin for a new brand |
| 3 | [03-engagement-framework.md](03-engagement-framework.md) | a product owner in any field | The daily loop: tasks, XP, levels, badges, streaks, smart reminders, check-ins, reports, sharing and regional content, written without health terms |
| 4 | [04-platform-architecture.md](04-platform-architecture.md) | an engineer in any field | Local-first data with cloud merge, Google sign-in, shared households, web push, offline PWA, link previews, i18n, privacy, testing and deploy, plus the bugs we hit and how they were fixed |
| 5 | [05-domain-playbooks.md](05-domain-playbooks.md) | starting a new app | Ready mappings for education, finance, astrology, automobile, travel, real estate, retail, agriculture, jobs, events and clinics |
| 6 | [06-roadmap.md](06-roadmap.md) | planning what comes next | Upcoming features, UI/UX upgrades and brand work, ranked by priority |
| 7 | [07-new-app-starter.md](07-new-app-starter.md) | building the next app | Step-by-step checklist, which files to copy and rename, a config template, and a prompt to give an AI coding agent |
| 8 | [08-medical-records-spec.md](08-medical-records-spec.md) | planning Fitly's next major feature | Family medical records: record types, screens, safe sharing (doctor links, print, emergency card), privacy law, phases. Also defines the reusable **Records vault** pattern for every sister app. |
| 9 | [09-finance-app-blueprint.md](09-finance-app-blueprint.md) | building the finance app | "Paisly": awareness course, investment and growth tools (education, not advice), goal and retirement planning, calculators with formulas, compliance, phases |
| 10 | [10-motor-vehicle-app-blueprint.md](10-motor-vehicle-app-blueprint.md) | building the motor vehicle app | "Drivly": papers and compliance, maintenance, running cost and mileage, safety and trips, calculators (IDV, EV vs petrol, road tax), weekly streak, phases |
| 11 | [11-astrology-app-blueprint.md](11-astrology-app-blueprint.md) | building the astrology app | "Tarly": daily guidance, Panchang by city, japa and rituals, kundli and gun milan, calculation engine and licensing, no-fear content rules, regional calendars, phases |
| 12 | [12-account-profile-and-sharing-kit.md](12-account-profile-and-sharing-kit.md) | reusing settings, verification, location, previews or share cards | returning-user home, settings and language, Twilio phone/WhatsApp verification, PIN and GPS location, social handles, link-preview template, 4:5 achievement card, icons as files, real units |
| 13 | [13-competitive-plan-and-feature-blueprints.md](13-competitive-plan-and-feature-blueprints.md) | planning the next year, or scoping a client project | market position and moats, 5-phase plan with exit metrics, system design for 20 features (story, data, API, services, privacy, metrics, done-when), shared building blocks, quality gates, client discovery, mapping matrix and estimates |
| 14 | [14-launch-checklist.md](14-launch-checklist.md) | preparing a launch, a store release or a client handover | blockers and follow-ups for product, health safety, privacy and DPDP, keys and infrastructure, quality gates, Play Store, marketing, support, and a launch-day run-sheet |
| 15 | [15-dashboard-design.md](15-dashboard-design.md) | building analytics or a dashboard over local health data | requirements, data limits (45-day diary), architecture, metric definitions, UI, trade-offs and tests for the signed-in insights dashboard |
| 16 | [16-admin-dashboard-design.md](16-admin-dashboard-design.md) | building an owner/admin area over user data | admin access, audit log, aggregate-only metrics with small-group suppression, app settings (banner, maintenance, feature switches), metric definitions and scaling plan |
| 17 | [17-android-app.md](17-android-app.md) | shipping the Android app or reading phone health data | Trusted Web Activity shell, Health Connect step bridge, the URL-fragment hand-off, step merge rules, Digital Asset Links, signing, CI and the Play Store health declarations |
| 18 | [18-incident-playbook.md](18-incident-playbook.md) | something is broken in production | How alerts reach you, severity levels, instant rollback, switching features off, restoring a family from snapshots, telling users, breach reporting, incident log |
| 19 | [19-play-store-listing.md](19-play-store-listing.md) | publishing the Android app | Store name and descriptions in English, Hindi and Bengali, graphics list, Data safety answers, Health apps declaration, content rating |
| 20 | [20-data-processors.md](20-data-processors.md) | adding a service or answering a privacy question | Every outside service that receives user data, what it gets, region, and the terms to save |
| 21 | [21-launch-copy.md](21-launch-copy.md) | launch day | Announcement and short lines in English, Hindi and Bengali, and a 30-second demo video script |
| 22 | [22-partners.md](22-partners.md) | finding families after the beta | Partner types (societies, schools, clinics, gyms…), what to offer and ask, press list, rules |
| 23 | [23-clinical-review-pack.md](23-clinical-review-pack.md) | the doctor or dietitian review | Every health target, warning, condition tip, formula, schedule and article, with Approve / Change / Remove columns and a sign-off |
| 24 | [24-legal-brief.md](24-legal-brief.md) | the lawyer review | Facts about the data Fitly holds and 16 questions on DPDP, health regulation and liability |
| 25 | [25-browser-extensions.md](25-browser-extensions.md) | publishing the browser extensions | Chrome, Edge and Firefox extension: how it syncs, testing, store text, privacy answers, what to upload |
| 26 | [26-beta-kit.md](26-beta-kit.md) | running the beta | Who to invite, WhatsApp invites in English, Hindi and Bengali, the two-week plan, what to watch in admin, exit questions, pass marks |
| — | [food-check.csv](food-check.csv) | the IFCT 2017 food check | All 184 foods with the app's values; fill the IFCT columns, then `node scripts/food-check.mjs apply` |
| — | [feature-catalog.json](feature-catalog.json) | tools and agents | A machine-readable list of every feature with its status, its reusable module, and whether it is domain-neutral |

## The idea in one paragraph

Every app in this family has the same core. A person (or a household) has a profile. The app turns the profile into a short list of daily actions, rewards each action with points, and keeps a streak alive. Through the day it sends a few well-timed reminders whose text reflects the person's live progress. Each week it sends a report, and it makes it easy to share wins. All of it works offline and in the person's language. Only three things change from field to field: the profile, the list of actions, and the content. The engine, the design system and the platform stay the same.

## Using the blueprint in different scenarios

| Scenario | Start with | Then |
|---|---|---|
| **New app in a new field** (for example, a finance app) | 05 (your playbook) → 03 | 02 re-skin, 07 starter kit and agent prompt, 04 for engineering |
| **Upgrading an existing app** (any stack) | `feature-catalog.json` (pick the features with `neutral: true`) | 03 for the mechanics, 04 for the patterns and lessons; copy modules or re-implement them |
| **Adding one capability** (for example, smart reminders, share sheet, records vault) | The matching section in 03, 04 or 08 | The module listed in the catalog |
| **Agency or client white-label** | 07 config template | 02 brand checklist, 06 #23 white-label kit |
| **Designer only** | 02 | 03 §9 share moments, 08 §5 screens |
| **AI coding agent** | 07 prompt plus 02, 03, 04 and the playbook | The quality gate in 07, step 6 |

## Blueprint rules (apply to every app)

1. **Value before sign-up.** The first useful screen comes without an account.
2. **Local-first, merge-safe sync.** No data is lost between phones.
3. **Brand on every surface:** notifications, toasts, cards, previews, QR codes and prints.
4. **Daily loop:** actions, XP, streaks with a freeze, badges, smart reminders the person can tune, and a weekly report.
5. **Regional and multilingual from day one.**
6. **Private by default.** Sensitive records go through expiring private links or print, never public posts. Social cards show milestones only.
7. **Accessible and fast:** 360px with no overflow, keyboard and screen-reader friendly, under 150 KB of JS on the main screen.
8. **Every production bug becomes a lesson** in 04 §13.

## How to use this pack with another app

1. Read **03** (engagement) and **05** (your field) to decide the profile, actions, badges and reminder schedule.
2. Give **02** (brand) to the designer to pick a name, colour, logo and voice using the re-skin steps.
3. Give **04** (platform) and **07** (starter) to the engineer, or paste the prompt in 07 into an AI coding agent.
4. Use **06** to plan improvements after launch, and **13** for the design of each upcoming feature.
5. For a **client project**: run the discovery questions and mapping matrix in 13 §6, pick features from `feature-catalog.json`, and use 13 §5 as the acceptance checklist.

## Keeping this pack current

- Update **01** and `feature-catalog.json` whenever a feature ships or changes in Fitly.
- Add any new pattern that would help another app to **03** or **04**, written in neutral terms.
- Record every new production bug and its fix under "Lessons learned" in **04**.

_Last updated: December 2026, at commit `6f7b286` and later._
