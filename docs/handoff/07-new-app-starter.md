# 07 · New-app starter kit

> This kit takes you from "I want a ___ app" to a launched PWA with Fitly's engine, brand system and platform. It suits a small team or one engineer with an AI coding agent, in about 2–3 weeks.

## Step 0: Decide (half a day)

Fill these in using 03 and your playbook in 05:

```yaml
app:
  name: "Paisly"                 # brand name
  tagline: "Your family's daily money game"
  domain_noun: "household"       # subject group, as people say it
  subject: "person"              # who or what improves
  languages: [en, hi, bn]
  brand_color: "#2f6fed"         # passes 4.5:1 on white
  highlight_color: "#ffd166"     # keep gold for rewards
  mascot: { name: "Paisu", moods: [wave, cheer, think, worry, sleep] }
core_counter: { id: spends, label: "Log today's spends", unit: "entries", target: 3, xp: 15 }
actions:            # 4–8, each {id, label, target, xp, rule}
  - { id: budget, label: "Stay under today's budget", target: 1, xp: 10 }
  - { id: save, label: "Save today", target: 1, xp: 10 }
  - { id: tip, label: "Read a 2-minute money tip", target: 1, xp: 10 }
badges: [first-step, profile, squad, streak-3, streak-7, streak-30, core-7, perfect, perfect-10, group-day, century, outcome, level-5, share]
day_plan:           # id, time or rule, tier (1 essential, 2 helpful, 3 extra), deep link
  - { id: morning, time: "08:30", tier: 1, url: "/today" }
  - { id: log-lunch, time: "14:00", tier: 2, url: "/today?add=spends" }
  - { id: evening, time: "20:30", tier: 1, url: "/today" }
region_attributes: [festival_spend_peaks, stamp_duty, language]
compliance: ["Education only, not investment advice", "No bank passwords or OTPs"]
```

## Step 1: Fork and rename (day 1)

1. Copy the Fitly repository into a new repository. Keep `AGENTS.md` and read the Next.js docs it points to.
2. Search and replace: `Fitly` → new name, `fitly:` storage prefixes → `<app>:`, and the `fitly-` cache prefix in `sw.js` → `<app>-`.
3. Rename the domain types (optional but clearer):
   - `FamilyState` → `GroupState`
   - `Member` → `Subject`
   - `dailyTasks` → `dailyActions`
   - `family_data` → `group_data` (the table)

## Step 2: Keep, adapt or replace (the reuse map)

| File | Keep as-is | Adapt (rename words, values) | Replace with domain content |
|---|---|---|---|
| `lib/useFamily.ts` (store + `fx`) | ✅ | | |
| `lib/sync.ts`, `api/sync`, `api/family/*`, `lib/familyAccess.ts` | ✅ | table names | |
| `lib/push.ts`, `lib/pushClient.ts`, `lib/webpush.ts`, `api/push/*` | ✅ | | |
| `app/sw.js/route.ts`, `components/PwaManager.tsx`, `lib/pwaInstall.ts`, `HeaderInstall.tsx`, `InstallHelp.tsx` | ✅ | precache page list | |
| `lib/share.ts`, `ShareSheet.tsx`, `LinkShare.tsx`, `app/s/*`, `app/og.png` | ✅ | share kinds, texts | |
| `lib/og.tsx`, `app/og/[kind]/[slug]`, `app/i3d/[name]`, `assets/fonts` | ✅ template, fonts | accent map, chips, footer line | ✅ `lib/ogCards.ts` (what each page's card says) |
| `lib/shareLook.ts` | | ✅ achievement kinds, icons, colours | |
| `SettingsApp.tsx`, `LocationForm.tsx`, `lib/settings.ts`, `lib/location.ts`, `lib/verifyPhone.ts`, `lib/settingsServer.ts`, `lib/userSettings.ts`, `api/settings/*` | ✅ | dial codes, social networks | |
| `HomeHello.tsx` (returning-user home) + the `data-family` head script | ✅ pattern | ✅ card contents, next steps | |
| `lib/water.ts` (count → real unit) | ✅ pattern | ✅ unit (litres, km, ₹, minutes…) | |
| `lib/brand.ts`, `lib/site.ts`, `app/manifest.ts`, `public/icons/*` | | ✅ new brand | |
| `app/globals.css` | ✅ components | ✅ tokens only | |
| `components/Icon3D.tsx`, `Mascot.tsx` | ✅ recipe | | ✅ new icons, mascot |
| `lib/i18n.ts` | ✅ | `LANGS` | |
| `lib/i18n-hi.ts`, `i18n-bn.ts` | | | ✅ new strings |
| `lib/regions.ts` | ✅ countries and states | | ✅ domain attributes and tips |
| `lib/family.ts` | ✅ XP, levels, streak and freeze, badges, merge, parse | ✅ profile fields | ✅ `dailyTasks`, `analyze`, `targets` |
| `lib/nudges.ts` | ✅ `pickNudge` mechanics | | ✅ message templates |
| `lib/habits.ts`, `lib/tip.ts`, `CheckinApp.tsx` | ✅ structure | | ✅ questions, insights |
| `lib/calculators.ts`, `tools.ts`, `toolDefs.ts`, `ToolRunner.tsx` | ✅ runner | | ✅ calculators |
| `data/foods.ts`, `FoodSearch.tsx`, `content/blog` | | | ✅ domain data and articles |
| Screens (`TodayApp`, `FamilyApp`, `RewardsApp`, `RemindersApp`, `ReportApp`, `AccountApp`) | ✅ layout | ✅ labels | |

## Step 3: Infrastructure (day 2)

1. Create a **Neon** project. Turn on **Neon Auth** with Google (use your own OAuth client from day one) and add the production domain as a trusted origin.
2. Create the tables:

```sql
CREATE TABLE group_data   (user_id text PRIMARY KEY, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE group_access (user_id text PRIMARY KEY, family_id text NOT NULL, joined_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE group_invites(code text PRIMARY KEY, family_id text NOT NULL, created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL);
CREATE TABLE push_subs    (endpoint text PRIMARY KEY, p256dh text NOT NULL, auth text NOT NULL, slots text[] NOT NULL DEFAULT '{}', schedule jsonb NOT NULL DEFAULT '[]', last_sent text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX push_subs_slots ON push_subs USING gin (slots);
CREATE TABLE user_settings(user_id text PRIMARY KEY, lang text, phone text, phone_verified_at timestamptz, whatsapp text, whatsapp_verified_at timestamptz,
  socials jsonb NOT NULL DEFAULT '{}', prefs jsonb NOT NULL DEFAULT '{}', otp_sent_at timestamptz, otp_day date, otp_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
```

3. Generate VAPID keys (`npx web-push generate-vapid-keys`) and a random `PUSH_TICK_SECRET`.
4. Create a **Vercel** project from the repository and set the environment variables listed in 01 §7.
5. Optional: a **Twilio** account with a Verify Service (SMS + WhatsApp channels) for number verification; set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SID`.
6. Create a **scheduled function** (Neon) or a cron job that calls `POST https://<domain>/api/push/tick` with `Authorization: Bearer <PUSH_TICK_SECRET>` every 15 minutes.

## Step 4: Build the domain (days 3–10)

1. **Profile form:** the fields from your playbook, with units and validation.
2. **`dailyActions(subject, date)`:** 4–8 actions plus the tailoring rules. Write tests first (see `family.test.ts`).
3. **`analyze()` and `insights()`:** score parts and the top 3 focus areas.
4. **Badges:** fill the 14-slot template from 03 §3.
5. **Day plan and templates** in `nudges.ts`. Keep `pickNudge` self-contained (no imports).
6. **Content:** 6–16 calculators, the reference data, and 3 cornerstone articles.
7. **Regional attributes** and the festival calendar for your field.
8. **Translations:** extract strings, translate in batches, and run the parity test.

## Step 5: Brand pass (days 8–12, in parallel)

Follow 02 §10: tokens, logo set (including the white badge), Icon3D additions, the mascot, the voice lines, and the default `/og.png` text.

## Step 6: Quality gate (days 11–14)

- [ ] `npm run typecheck && npm test && npm run build` are clean
- [ ] Playwright at Pixel 7 size and desktop, in every language: no overflow, no page errors
- [ ] Sign in, sign out, invite a second account, both phones sync (check the database row changes)
- [ ] Push: allow, **Test**, a scheduled reminder arrives with the app closed, and the logo and badge are right
- [ ] Offline: the airplane-mode open works; the update banner works after a second deploy
- [ ] Share: the image card, every link target, the QR code decodes, and previews show in WhatsApp
- [ ] Privacy: no personal data in URLs, logs, push payloads or analytics; delete works
- [ ] Compliance notes from the playbook are on the relevant screens

## Step 7: Launch and learn (week 3 onward)

- Install the analytics funnel (06 #2). Watch D1/D7, push opt-in and shares per 100 users.
- Ship one engagement improvement per week from 06.
- Record lessons in 04 §13 so every app benefits.

---

## Prompt for an AI coding agent

Paste this into an agent session that has the new repository open, together with files 02, 03, 04 and your playbook from 05.

```text
You are upgrading a fork of the Fitly codebase (Next.js 16 App Router, React 19, TypeScript)
into a new app. Read AGENTS.md and the Next.js docs it points to before writing code.

App brief:
- Name: <NAME>. Tagline: <TAGLINE>. Brand colour: <HEX>. Languages: <LIST>.
- Field: <FIELD>. Subject: <SUBJECT>. Group: <GROUP>.
- Profile fields: <LIST>.
- Daily actions (id, label, target, xp, tailoring rule): <LIST>. Core counter: <ID>.
- Badges: use the 14-slot template in 03 §3 with these names: <LIST>.
- Day plan (id, time or rule, tier, deep link): <LIST>. Templates: <LIST>.
- Regional attributes and festivals: <LIST>.
- Compliance notes to show: <LIST>.

Rules:
1. Keep the platform modules unchanged (sync, push, service worker, PWA install, share,
   i18n runtime, store). Only rename storage and cache prefixes and table names.
2. Re-skin only through the CSS tokens, brand.ts, site.ts, manifest and icons (02 §10).
   Make the white-on-transparent notification badge.
3. Replace the domain engine parts: dailyTasks → dailyActions, analyze, targets,
   insights, check-in questions, calculators, reference data, nudge templates.
   Keep XP, levels, streak freeze, badges, merge and parse logic.
4. pickNudge and nudgeActions must stay self-contained (no imports): they are injected
   into the service worker as text.
5. Write unit tests for every engine function. Keep the i18n parity test passing.
6. No personal data in URLs, push payloads or logs. First name only in shared links.
7. Verify in a real browser (Playwright, Pixel 7 + desktop, all languages): no overflow,
   no page errors, share sheets open on screen, QR decodes, notification options carry
   the icon and badge.
8. Commit in small steps with clear messages. Never commit secrets.
```

## Config template (`src/lib/domain.ts`, for the white-label kit in 06 #23)

```ts
// One file that describes an app in the family. The engine and screens read from it.
export const DOMAIN = {
  app: { name: "Fitly", tagline: "Your family's daily health game", languages: ["en", "hi", "bn"] as const },
  words: { group: "family", subject: "member", action: "task", coach: "Fitu" },
  limits: { maxSubjects: 8, inviteDays: 7 },
  xp: { perfectDayBonus: 20, groupDayBonus: 30, levelCurve: (l: number) => 50 * l * (l - 1),
        levelTitles: ["Beginner", "Starter", "Mover", "Achiever", "Fit Warrior", "Champion", "Yodha", "Legend", "Fit Guru", "Grandmaster"] },
  streak: { freezeOnePerDays: 7 },
  nudgeLevels: { light: 1, balanced: 2, coach: 3 },
  share: { kinds: ["streak", "badge", "level", "perfect", "week"], campaigns: ["achievement", "invite", "home", "page"] },
} as const;
```
