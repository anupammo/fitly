# 01 · Fitly product handoff

> This is the complete record of what Fitly does today, how it is built, and how to run it. It is written for whoever owns Fitly next.

## 1. Snapshot

| Item | Value |
|---|---|
| Product | Fitly: "Your family's daily health game" |
| Audience | Indian families (parents, kids, grandparents) on Android phones first, then iPhone and desktop |
| Live URL | https://fitly.anupammondal.in (main address since 1 Jan 2027; https://fitly-virid-phi.vercel.app forwards to it) |
| Repository | `anupammo/fitly` (work happens on branch `claude/beautiful-goodall-l2upu5`) |
| Hosting | Vercel (team "Anupam's projects", project `fitly`), with production deploys from the branch |
| Database and sign-in | Neon Postgres plus Neon Auth (Google), project `mute-lab-04308972` |
| Languages | English, Hindi (हिंदी), Bengali (বাংলা) |
| Price | Free, no sign-up needed (sign-in is optional, for backup and sync) |
| Stack | Next.js 16 (App Router, Turbopack, `proxy.ts`), React 19, TypeScript 7, Vitest, web-push, qrcode |
| Tests | 116 unit tests (`npm test`); type check (`npm run typecheck`); build (`npm run build`) |

## 2. Product principles

These rules hold across Fitly and its sister apps.

1. **Useful before sign-up.** Every tool and the daily checklist work with no account. Data stays on the phone until the person chooses to back it up.
2. **One family, many people.** One phone holds up to 8 profiles. Several phones can share one family.
3. **Small daily wins.** A few actions each day, each worth XP, with streaks that forgive one missed day.
4. **Reminders that know you.** The text reflects live numbers ("3 of 12 glasses") and the person picks how often they come.
5. **Local by default.** Region, language, food and festival tips match the person's state.
6. **Proud to share.** Every win can become a branded image or a link with a rich preview.
7. **Private by design.** Health details never leave in a shared link. Only the first name and the achievement go.
8. **Not medical advice.** Every health page carries that disclaimer, and blog content stays unindexed until an expert reviews it.

## 3. Screens and routes

### Public, indexable pages

| Route | Purpose | Main files |
|---|---|---|
| `/` | Homepage. **New visitors:** hero, features, "Create your first profile", "Healthier together" share section with QR, tools, foods, blog. **Returning families:** greeting with streak, "Continue today's plan", and a live **Your family today** card (see §4). All text follows the language switch. | `app/page.tsx`, `components/app/HomeHello.tsx`, `LinkShare.tsx` |
| `/tools`, `/tools/[slug]` | 16 calculators: BMI, calorie, BMR, ideal weight, body fat, waist-to-hip, water, protein, macro, calories burned, steps-to-km, heart-rate zones, period, pregnancy due date, pregnancy weight gain, sleep | `lib/tools.ts`, `lib/toolDefs.ts`, `lib/calculators.ts`, `components/ToolRunner.tsx` |
| `/calories`, `/calories/[slug]` | Calories and macros in 77+ Indian foods, searchable in English and Hindi | `data/foods.ts`, `components/FoodSearch.tsx` |
| `/blog`, `/blog/[slug]` | Markdown articles in `content/blog`; unreviewed posts are `noindex` | `lib/blog.ts` |
| `/about`, `/install` | Disclaimer and install help (per browser and phone) | `components/InstallHelp.tsx` |
| `/s` | Landing page for a shared achievement, with a rich preview image | `app/s/*` |
| `/og.png`, `/og/[kind]/[slug]`, `/s/og` | Link-preview images: default, one per page / tool / food / blog post (static), and per achievement | `lib/og.tsx`, `lib/ogCards.ts`, `app/og/[kind]/[slug]/route.tsx`, `app/s/og/route.tsx` |
| `/i3d/[name]` | Each 3D icon as a static SVG file (used by share cards; reusable by other apps) | `app/i3d/[name]/route.tsx`, `components/Icon3D.tsx` |

### App pages (personal, not indexed)

| Route | Purpose | Main files |
|---|---|---|
| `/today` | Daily checklist for the chosen member: progress rings, tasks, XP, streak, Fitu coach tip, reminders card, location card, share | `components/app/TodayApp.tsx`, `EngageCards.tsx`, `Rings.tsx`, `Mascot.tsx` |
| `/family` | Profiles: add or edit members, health score (0–100), focus areas, "Where you live" region card | `FamilyApp.tsx`, `MemberForm.tsx`, `RegionCard.tsx` |
| `/rewards` | Level, XP, badges, milestones and family leaderboard; share level and badges | `RewardsApp.tsx` |
| `/reminders` | Nudge level (Light / Balanced / Coach), turn on push, edit reminder times, test, add to Google Calendar or ICS | `RemindersApp.tsx` |
| `/report` | Weekly family report with share by WhatsApp or as an image | `ReportApp.tsx` |
| `/checkin` | Daily habit check-in: sleep, wake, workout, sport | `CheckinApp.tsx`, `lib/habits.ts` |
| `/tracker` | Food, water, steps, sleep and mood log for any date | `components/Tracker.tsx`, `lib/tracker.ts` |
| `/account` | Google sign-in, backup status, invite to the family, people who share it, sign out, delete cloud copy | `AccountApp.tsx`, `lib/sync.ts` |
| `/join` | Join a family from a link or backup code (offline family link) | `JoinApp.tsx` |
| `/settings` | Profile, language (saved to the account), email status, mobile and WhatsApp numbers with code verification, family home and per-member location (state, district, block, town, PIN), social profiles, notifications, data download and removal | `SettingsApp.tsx`, `LocationForm.tsx`, `lib/settings.ts`, `lib/location.ts`, `app/api/settings/*` |
| `/shopping` | One family shopping list: weekly suggestions from everyone's diet and conditions, sections, tick off, send on WhatsApp | `ShoppingApp.tsx`, `lib/shopping.ts` |
| `/challenges` | Family challenges: pick a 7-day goal, per-member day dots, family bar with an 80% goal, share when won | `ChallengeApp.tsx`, `lib/challenges.ts` |
| `/growth` | Child growth: height, weight and BMI for age on WHO percentile curves, plain-language notes, measurement log | `GrowthApp.tsx`, `lib/growth.ts`, `data/whoGrowth.ts` |
| `/offline` | Fallback page when there is no network | — |

### Present on every page

- **Header:** logo, main nav, **Share** button (shares the page you're on; personal pages share an app invite instead), **Settings** (gear), language switch (EN / हि / বা), and an **Install** button until the app is installed (icon-only below 350 px wide so the header stays on one line).
- **Tab bar (mobile):** Today, Family, Rewards, Tools, Learn.
- **Global agents (no UI):**
  - `SyncAgent`: cloud sync.
  - `ReminderAgent`: in-app reminders, the push schedule, and the snapshot it saves for the service worker.
  - `Celebrations`: confetti, +XP chips, toasts and the level-up card.
  - `PwaManager`: service worker, update banner, install banner and offline state.

## 4. Feature inventory

Status: ✅ live, 🟡 partial, ⏳ planned (see 06).

### Profiles and health engine (`lib/family.ts`, `lib/calculators.ts`)
- ✅ **Members:** relation, birth year, sex, height (cm or feet+inches), weight, waist, activity, goal (lose / maintain / gain / fitness), diet (veg / egg / non-veg), conditions (diabetes, BP, thyroid, PCOS, heart, pregnant), usual sleep and water.
- ✅ **Routine:** sport (badminton, cricket, football, yoga, gym, walking and more), work type (desk, on feet, physical, home, student, retired), and usual times. Reminder times follow the routine.
- ✅ **Life stage** (child, teen, adult, senior) sets targets for water, steps, protein, sleep range and bedtime.
- ✅ **Health score** (0–100) from parts (activity, sleep, weight, nutrition and so on), plus up to three focus areas with step-by-step tips.
- ✅ **Indian BMI cut-offs** (23 / 25), not the WHO 25 / 30.

### Daily checklist and rewards
- ✅ **Tasks generated per member:**
  - 15 XP: water, steps or play, workout.
  - 10 XP: fruit and veg, protein, sleep, balance, screen time, stretch, desk breaks, no sugar, medicines, sugar check, salt.
- ✅ **Bonuses:** perfect day +20 XP; whole family finishes the day +30 XP.
- ✅ **Levels:** XP needed for level L is `50 × L × (L − 1)`. Ten titles: Beginner → Starter → Mover → Achiever → Fit Warrior → Champion → Yodha → Legend → Fit Guru → Grandmaster.
- ✅ **Streaks with a streak freeze:** one missed day in any 7 is forgiven if the days on both sides were active.
- ✅ **14 badges:** First step, Know yourself, Family squad, On fire (3), Week warrior (7), Unstoppable (30), Hydration hero, Perfect day, Perfectionist (10), Team Fitly, Century (100 tasks), Lighter (first kg), Fit Warrior (level 5), Inspiration (first share).
- ✅ **Milestones and next badge:** shows the unearned badge with the most progress.
- ✅ **Celebrations:** confetti, +XP chips, level-up card and haptics.
- ✅ **Fitu mascot:** coach bubble with the daily tip (moods: wave, cheer, think and so on).

### Reminders and notifications (`lib/nudges.ts`, `lib/push.ts`, `app/sw.js`, `app/api/push/*`)
- ✅ **Day plan** (each reminder has a tier; the level decides how many are on):

  | Reminder | Time | Tier |
  |---|---|---|
  | Morning tip | from routine | 1 |
  | Water | 10:30 | 2 |
  | Lunch log | 13:00 | 2 |
  | Water | 15:30 | 2 |
  | Snack | 17:00 | 3 |
  | Workout or sport | from routine (default 19:00) | 1 |
  | Dinner log | 20:15 | 3 |
  | Streak check | 21:30 | 1 |
  | Sleep | from routine | 1 |

  Light keeps tier 1 only, Balanced tiers 1–2, Coach tiers 1–3.
- ✅ **Smart text:** on arrival, the service worker reads today's snapshot (water so far, ticks, streak, next badge, sport) and picks the words. Examples: "Water: you're behind, 3 of 12, one glass now?" or "Your 6-day streak ends tonight." Reminders the user rewrote keep their own words.
- ✅ **Action buttons:** "+1 glass 💧" (adds water from the notification) and "Log it ✅".
- ✅ **Web push even when Fitly is closed:** a Neon scheduled function calls `/api/push/tick` every 15 minutes, and the server sends due reminders using VAPID keys.
- ✅ **In-app fallback:** without notification permission, reminders show as in-app toasts carrying the logo.
- ✅ **Brand on every notification:** full-colour icon `icon-192.png` plus a white status-bar badge `notify-badge-96.png`.
- ✅ **Add to calendar:** Google Calendar links and an ICS download.

### Regional layer (`lib/regions.ts`, `lib/tip.ts`)
- ✅ Country (16), Indian state or union territory (36, each with climate, staple food, fish habit and language), optional city.
- ✅ "Use my location" (browser location plus a reverse-geocode lookup). Only the state and city are stored, never coordinates.
- ✅ Seasonal, food, fish and festival tips (Pujo, Diwali season, Sankranti, Holi, Poila Boishakh). A local-language suggestion appears for West Bengal, Assam, Tripura and the Hindi-belt states.

### Languages (`lib/i18n.ts`, `i18n-hi.ts`, `i18n-bn.ts`)
- ✅ The English text is the key. Hindi has about 850 strings and Bengali covers every Hindi key. Placeholders are `{n}` style.
- ✅ The language is detected from the phone and can be switched in the header. Notification text follows the chosen language.
- 🟡 Public SEO pages (homepage, tools text, blog, `/s`) are English only.

### Sync and sharing a family (`lib/sync.ts`, `app/api/sync`, `app/api/family/*`)
- ✅ Optional Google sign-in (Neon Auth). The family is saved locally, then merged into the cloud. Nothing logged on either side is lost.
- ✅ **Invite link** (valid 7 days): a spouse or parent signs in with their own Google account and shares the same family. The owner can remove people, and anyone can leave and keep a copy.
- ✅ **Offline family link and backup code** for people who don't sign in.
- ✅ Sync runs when the app opens, about 3 seconds after each change, when it comes back to the screen, and when the phone comes back online.

### Homepage for returning families (`components/app/HomeHello.tsx`)
- ✅ A `<head>` script sets `<html data-family>` before first paint when this phone has a family, so CSS hides new-visitor blocks (`.for-new`) and shows returning blocks (`.for-returning`) with no flash. `FamilyFlag` keeps it right after a sync.
- ✅ Greeting pill ("Good evening, Anupam · 🔥 4-day streak"), a hero button that adapts ("Start today's checklist" / "Continue today's plan" / "All done today"), and the marketing paragraph, phone mock-up and feature grid are hidden.
- ✅ **Your family today** card: family progress ring, "{a} of {b} habits done", family streak, one row per member (avatar, progress bar, count, personal streak, tap to open), checklist and weekly-report buttons, up to two **next steps** (back up, add a member, invite to the account, next badge with % progress) and icon shortcuts (Reminders, Rewards, Tracker, Check-in, Settings).

### Settings, verification and profiling (`/settings`)
- ✅ **Language** saved to the account; a new phone with no choice takes it at sign-in (`applySavedLang` in `lib/sync.ts`).
- ✅ **Email** shown with its verified state (Google sign-in verifies it).
- ✅ **Mobile and WhatsApp:** country code picker (14 codes), any typing format normalised to E.164 (`normalizePhone`; Indian mobiles must be 10 digits starting 6–9), masked on screen (`+91 ••••• •3210`). "WhatsApp is on this number" or a separate WhatsApp number. Changing a number clears its verification.
- ✅ **Code verification** through Twilio Verify (SMS and WhatsApp channels); Fitly never stores codes. One code a minute, six a day per person. Off until the three Twilio variables are set; numbers are saved meanwhile and the page says so. A WhatsApp code also verifies the mobile number when they are the same; an SMS code does not verify WhatsApp.
- ✅ **Location for profiling:** country, state, district, block/tehsil/taluk, city/town/village and PIN code. Typing a PIN fills state, district and block from India Post data (`api.postalpincode.in`, called from the phone) and offers the post-office areas as chips; "Use my location" fills the same fields (BigDataCloud, admin levels 5 and 6). Only area names are saved, never coordinates or street address.
- ✅ **Per-member location:** anyone can "live elsewhere" (grandparents in the village, a child at college), stored on the member.
- ✅ **Social profiles:** Instagram, Facebook, X, YouTube, LinkedIn. Links or @names are cleaned to a handle (`cleanHandle`); links to other sites are refused.
- ✅ **Privacy:** contact details and social profiles live in a private `user_settings` row, never in the shared family data. Download all my data (JSON). Remove my contact details.

### Competitive-plan features (13 §3)
- ✅ **Setup meter** (`SetupMeter.tsx`, `lib/setup.ts`): 7 steps (family, routines, town, backup, profile photo, language, reminders) as a ring on Settings and the home card; +20 XP each once; "All set" badge. Finished steps are remembered in `setup` and merge as a union.
- ✅ **Google photo on profiles:** a profile linked to a Google account (`member.account`) shows its picture (`member.photo`); the owner's "You" profile links itself, others choose in Settings.
- ✅ **Voice and quick-text food log** (`components/VoiceLog.tsx`, `lib/voiceLog.ts`): Web Speech API on the phone (en-IN, hi-IN, bn-IN), parsed locally against the food list with Hinglish, Hindi and Bengali names, number words, Bengali classifiers and serving words; review with +/− before adding. No server and no AI key.
- ✅ **Story card (9:16)** next to the 4:5 post card in the share sheet.
- ✅ **Family shopping list**, **family challenges** (6 templates, 100 XP and "Team spirit" badge, `challenge` share kind with its own preview) and **child growth** (WHO 2006/2007 LMS, restricted method for weight beyond ±3 SD; `birthDate` asked for children).

### Checklist details, nutrition and alerts (Dec 2026)
- ✅ **Every checklist card opens a sheet** (`components/app/TaskSheet.tsx`): why the task matters and tips, plus
  - **Fruit and vegetables / protein:** recommended choices for this person, then all choices (salad vegetables such as cucumber, onion, tomato, carrot, beetroot, radish; local sabzis such as palak, lauki, karela, sarson saag, shukto, aloo posto; 20 fruits). Each pick adds a serving and is remembered. Tap a choice for fibre, carbs, fat, vitamin C, vitamin A, iron, calcium, potassium and folate with % of the day's need. A bar chart shows the day's vitamins and minerals and suggests foods for the lowest one.
  - **Water:** +1 glass, and other drinks that count (coconut water, nimbu pani, chaas, tea and coffee with a "2–3 cups" caution). Sugary drinks do not count.
  - **No sugar:** what to avoid with calories and carbs, and better swaps.
  - **Walk, play, workout, stretch, balance:** an activity log (20 sports and games, minutes, kcal from METs for their weight, estimated steps). Logged activity ticks the tasks it earns (30 minutes of any sport counts as the walk; 60 minutes of play for children). After 20+ minutes it recommends extra water and refuel foods.
- ✅ **Recommendations** (`lib/diary.ts` `choicesFor`) rank foods by fibre and vitamins and minerals, then adjust for the person: diabetes or PCOS (sweet fruit marked "small portion", low-GI fruit first), BP (potassium), pregnancy (folate, iron), women (iron), children, teens and seniors (calcium), weight loss (low calorie), and sport (refuel foods, more protein). Daily needs follow ICMR-NIN 2020 by age, sex and pregnancy.
- ✅ **Food data** (`data/foods.ts`, `data/micros.ts`): about 120 items with Bengali names and approximate micronutrients per serving. Search and voice log understand Bengali names.
- ✅ **Firm alerts** (`lib/alerts.ts`, `components/app/AlertWatcher.tsx`): while the app is open it checks every minute whether the person on this phone is behind (water for the time of day, fruit and vegetables by 2 pm and 8 pm, protein by 3 pm, movement by 6:30 pm, medicines by 11 am, blood sugar by 7 pm, bedtime in 30 minutes). A warning banner rings a tone (Web Audio: chime, temple bell, beep, alarm) and vibrates (4 patterns); a second missed day raises the severity. "Do it now" opens the task's sheet; "Snooze 30 min". On Strict, serious warnings cover the screen until acted on. When the app is closed, Firm and Strict add follow-up notifications (`w-*` reminders) whose text is chosen on the phone from live numbers: a warning that vibrates (and stays on screen on Strict) when behind, a silent "on track" note otherwise. Settings → Alerts and warnings: level (Gentle, Firm, Strict), sound and tone, vibration and pattern, quiet hours (default 22:30–07:00), test button. Saved per phone.
- ✅ **Cards link to details:** the rings legend opens the water and move sheets, the level bar opens Rewards, family board rows open each member's plan, unearned badges say where to earn them, weekly report cards open the plan.
- ✅ **Google photos for joiners:** a person who joins a family is linked to the profile with their first name automatically, or asked "Which profile is you?" on Today and home. Links carry their own time (`linkedAt`), so an older copy of the family never wipes a newer link during sync.

### Meals, routine and account fixes (Dec 2026)
- ✅ **Meal log on Today** (`components/app/MealLog.tsx`, `lib/meals.ts`): breakfast, tiffin, lunch, evening snacks, dinner and drinks (tea, coffee, juice), each with its time, calories against its share of the day's budget, and every item with an emoji, serving size, calories and protein. Servings go up and down in halves. "Had my usual" logs a whole saved meal in one tap. The day shows calories left, protein against target, carbs, fat and fibre, and an optional bar chart of vitamins and minerals. "To complete today's nutrition" lists the gaps under 70% (protein first when short) with up to four foods each, local foods first. Fruit, vegetables and protein logged here also tick the checklist.
- ✅ **Add food sheet:** search (English, Hindi, Bengali), category tabs with emoji, "Your usual" and "Popular near you" first. Tap a food for calories, protein, carbs, fat, fibre, vitamin C and A, iron, calcium, potassium and folate for the chosen servings.
- ✅ **Daily routine and food questionnaire** (`components/app/DayProfileSheet.tsx`, opened from the meal log and the "Daily routine and food" card on each Family profile): wake and bed, work or study hours, workout time, rest or nap, short-break interval, game or sport days and time, meal times (skip any), diet with which non-veg foods they eat (egg, fish, prawns, chicken, mutton), and usual foods per meal with servings. Breakfast and walk reminders move to these times.
- ✅ **Local suggestions** (`LOCAL` in `lib/meals.ts`): East (rohu, small fish, hilsa, lal shak, sajna, muri, sattu), North-east, South (idli, pesarattu, ragi, sambar, rasam, drumstick), West (poha, dhokla, thepla, methi, pomfret) and North (roti, rajma, chole, sarson saag, paneer, walnuts). Only foods the person eats are suggested.
- ✅ **More food data:** rohu, hilsa, pomfret, fish fry, small fish, prawns, tandoori chicken, chicken stew, keema, egg bhurji, walnuts, cashews, raisins, flax and sesame seeds, sajna, lal shak, methi, pesarattu, mosambi juice, coffee with milk; emoji for every food (`data/emoji.ts`).
- ✅ **Google account per profile** (`components/app/AccountLink.tsx` on each Family profile): shows who is linked, "This is me", Unlink, and for the owner, link any family account. Avatars use the linked person's live Google photo (`lib/people.ts`), never another person's.
- ✅ **Backup file** (`lib/backup.ts`, `components/app/BackupCard.tsx`, Settings → Backup and restore): a `.fitly` file, gzipped and encrypted with AES-GCM. When signed in it is locked to the family's key (`GET /api/backup/key`, table `backup_keys`), so only Fitly with a family member signed in can open it; signed out it is locked with a passphrase (PBKDF2, 250,000 rounds). Restore merges into what is on the phone. "Download my data" stays as a readable copy for the person.
- ✅ **Quick social connect:** "Paste profile link" reads the clipboard and recognises Instagram, Facebook, X, YouTube or LinkedIn; "Open" links go to each app's profile page; the installed app is a share target, so Share → Fitly from those apps fills the handle (`share_target` in the manifest, `detectSocial` in `lib/settings.ts`). True OAuth sign-in for these networks needs developer apps and review (a product decision).

### Logs to fill in: lunch, dinner, sleep and steps (Dec 2026) (`lib/pending.ts`, `lib/mealCheck.ts`, `components/app/PendingLogs.tsx`)

- Every day needs an answer for **lunch and dinner** (time eaten, or skipped), **last night's sleep** (bed and wake
  time, or "don't remember") and **steps** (a total, or "didn't track"). Answers are stored in the day's check-in
  (`habits[date][member]`: `meals.lunch = "13:40" | "skip"`, `bed`, `wake`, `skip: ["sleep" | "steps"]`); steps go
  into the diary as a manual entry.
- **When asked:** lunch and dinner from 30 min after the usual time (`day.meals`, else 13:30 and 20:30); today's steps
  from 2 h before bed (not before 7 pm); earlier days in full. A meal the routine says they skip is never asked.
  Lunch or dinner food logged within −90 min…+3 h of its usual time also records the time.
- **Today:** a "To log" card for the selected person (today and the 2 days before; today's sleep stays on the
  morning card). First 3 rows, "Show all n". **Dashboard:** the same list for 7 days, today's sleep included.
- **Nagging until done:** the in-app warning (tone and vibration) for unanswered lunch and dinner, firmer after 3 h.
  Notifications at every alert level: `w-lunch`/`w-dinner` (+45 min; `w-lunch2`/`w-dinner2` later at firm and strict),
  `w-morning` (wake + 75 min: last night's sleep plus open logs from earlier days) and `w-steps`. They arrive
  silently with a ✅ when already answered (snapshot fields `lunch`, `dinner`, `slept`, `steps`, `pending`).
  Buttons: "Ate just now ✅" / "Skipped" (`/today?meal=lunch&ate=now|skip&d=<date>`; an old notification's
  "Ate just now" opens the list instead of stamping today), "Fill in now" (`/today?log=pending`), "Add steps".
- **Sync:** check-in answers merge per member and day by `at`, but meal times, "can't fill in" marks and last
  night's sleep from the other phone are kept.

### Health file, emergency card, check-ups, readings, risks (Dec 2026) (`/health`)

- **Data:** `member.medical` (`lib/medical.ts`): emergency details (blood group, allergies, other conditions, up to 3
  contacts, doctor, hospital, organ-donor pledge, notes, fields hidden from the card), `lifestyle` (tobacco, alcohol,
  family history), `entries` (diagnosis, check-up, test, visit, vaccine, surgery) and `readings` (BP, sugar, pulse,
  SpO2, temperature, waist). Entries and readings carry `at` and `gone` and merge item by item in `mergeFamily`;
  the details take the newer `updatedAt`. Health files are stripped from family copy links (`encodeMembers`).
- **Emergency card** (`EmergencyCard.tsx`, `lib/emergencyImage.ts`): preview with tap-to-call, share as picture,
  1080×1920 lock-screen image (top 600 px clear for the clock), text, copy, print wallet card (print CSS). The QR
  holds the card text, not a URL. Linked from each profile (`HealthLink` in FamilyApp) with what is missing.
- **Check-ups** (`lib/checkups.ts`): intervals by age, sex, conditions and tobacco; states overdue / not recorded /
  soon / ok; "Done" opens a prefilled history entry with `checkup` id, which moves the due date.
- **Readings** (`lib/readings.ts`): verdict and advice per reading (adult ranges; South Asian waist cut-offs).
- **Risks** (`lib/risks.ts`): last 14 days (min 4 days of data per signal) of sleep, bedtimes, steps, sitting, water,
  fruit/veg, protein, iron, calcium, fibre, skipped and late meals, medicine adherence, BMI (Asian cut-offs), waist,
  BP and fasting sugar readings, tobacco, alcohol (and drinks a week), family history, overdue check-ups, mood,
  stress, screen time, daylight and irregular cycles. Each: level, what was seen, linked illnesses, one action,
  when to see a doctor. On `/health`, compact on the dashboard; `HealthNudge` on Today (hide 14 days).
- **"How was today?"** (`WellbeingCard.tsx`, from 4 pm): mood, stress, leisure screen time, daylight, period day,
  tobacco and drinks (only for those who use them), stored on `Habit`. Periods: `lib/periods.ts`, `PeriodCard`.

### Family safety (Dec 2026) (`lib/familyGuard.ts`)

- **Uploads are cleaned** before merging (`cleanUpload`, in `PUT /api/sync` and on join): plain JSON only
  (no prototype keys, finite numbers, strings ≤ 20,000 chars, arrays ≤ 5,000, depth ≤ 12); profiles need a safe
  id, a name and numeric birth year, height and weight; logs, check-ins and diaries keep the date → profile
  shape; at most 8 profiles. A body that is not a family gets 400.
- **Only the owner deletes profiles:** from a phone that joined, deletions of profiles the cloud still has are
  ignored (`keepProfiles`); the phone gets them back with a toast, and the delete button is replaced by a note.
- **Daily copies:** the first save each day stores the previous copy in `family_snapshots` (14 days kept;
  removed with the family or the account). Account → Share with your family → "Recently deleted profiles"
  brings one back with its logs, weigh-ins, check-ins and diary (`/api/family/restore`), under a new id so
  old deletions on other phones never undo it.
- **Invite links work once** (claimed before any data is merged) and for 7 days; at most 8 Google accounts
  share one family.

### Vaccines, doctor summary, PIN lock (Dec 2026)

- **Children's vaccines** (`lib/vaccines.ts`, `VaccineCard.tsx`, up to age 18): India's UIP schedule plus optional
  IAP vaccines, from `member.birthDate` (asked inline if missing). States overdue (2–4 weeks past due) / due /
  soon (30 days) / later / done. "Given" files a history entry of kind `vaccine` with `checkup: "v:<id>"`;
  "Copy from the vaccination card" marks every past dose given on its due date. Due vaccines of any child show
  on the Today health nudge (Later hides 3 days, not 14).
- **Summary for the doctor** (`/health/print`, `HealthSummary.tsx`): A4 print or PDF of basics, allergies,
  conditions, medicines, lifestyle, latest 5 readings per kind, history, vaccines and contacts. Print CSS under
  `body.print-a4` hides the app chrome; the emergency card's print uses `body.print-ice`.
- **PIN lock** (`HealthLock.tsx`): optional, per phone, salted SHA-256 in localStorage; asks again after
  5 minutes away or in a new tab; 5 wrong tries = 5-minute wait. Forgot: a fresh Google sign-in (session under
  5 minutes old, via `?pinreset=1`) removes it.

### Report photos and PDFs (Dec 2026)

- Each history record can hold up to 10 files (`HealthEntry.files: FileRef[]`, `lib/healthFiles.ts`,
  `ReportFiles.tsx`). Photos are shrunk on the phone (long side 1800 px, JPEG ≤ 3.5 MB); PDFs up to 3.5 MB.
- Bytes live in IndexedDB (`fitly-files`) and, when signed in, in Neon `health_files` (bytea, per family) via
  `PUT|GET|DELETE /api/files/[id]`: family members only, type checked by first bytes, 50 MB / 300 files a
  family, rate-limited. `FileRef.cloud` marks uploaded files; `UploadPending` sends the rest after sign-in.
- Other phones download on first view and keep a copy. Deleting a file, its record, the family's cloud copy or
  the account removes it from the server. The doctor summary notes how many files each record has.
- To move to object storage later (Vercel Blob or R2), only the API route changes.

### Private doctor links (Dec 2026)

- On the health page (`DoctorLinks.tsx`), a signed-in member makes a read-only link to one person's summary:
  1, 7 or 30 days, with or without the report files. `POST /api/doctor-links` stores a cleaned copy of the
  profile (`lib/doctorLinks.ts` `doctorCopy`: only the fields the summary shows; no account, photo or routine)
  in `doctor_links`, plus the ids of report files the server really has for this family.
- The link is `/d/<token>` (24 random bytes). Only `sha256(token)` is stored. The making phone keeps the full
  link in localStorage (`fitly:doctorLinks:v1`) so it can be copied again; other phones see the link in the list
  but can only stop it.
- `/d/[token]` renders `SharedSummary` (the A4 summary without app menus): `noindex`, `no-referrer`, no
  preview tags or name in the title, never cached. Each open counts a view, except chat link-preview bots.
  Report files open through `/api/d/[token]/[file]`, only files listed on that link, rate-limited.
- `GET` lists the family's live links (views, last opened); `DELETE {id}` stops one. 20 live links a family.
  Expired or stopped rows are removed 30 days later. Deleting the cloud copy or the account removes them.

### Blood and organ donation (Dec 2026) (`/donate`, `app/api/donate`, `lib/donate.ts`)

- Signed-in only. Tables `blood_donors` (first name, group, city, phone, available, last_donated, gap_days),
  `blood_requests` (patient first name, group, units, city, hospital, phone, note, needed_by, status, reports,
  expires_at = needed_by + 1.5 days) and `blood_responses` (kind `help` or `report`).
- A request is listed only for available donors in the same normalised city whose group suits the patient
  (`CAN_RECEIVE_FROM`); matching donors not in their 90/120-day gap get a push. The requester's phone is shown to
  those donors (consent box); a donor's name, group and phone go to the requester only after "I can donate"
  (the requester gets a push). 3 requests a day per user; links stripped from notes; hidden after 3 reports.
- Eligibility shown from the profile (18–65 years, 45 kg, gap since last donation, not pregnant).
- Organ donation: pledge at NOTTO (link) and mark it on the emergency card; no person-to-person matching.
- Account deletion removes donor rows, requests and responses. Privacy policy sections `#health-file`, `#donation`.

### Units
- ✅ Water is tapped in glasses and shown with millilitres or litres everywhere (`lib/water.ts`, 250 ml glass): checklist, rings legend, member targets, check-in, weekly report, tracker, toasts.

### Sharing and growth (`lib/share.ts`, `components/app/ShareSheet.tsx`, `LinkShare.tsx`)
- ✅ **Achievement cards:** a 1080×1350 (4:5) branded image for streak, level, perfect day, badge and weekly report: chip, 3D icon, gradient number with its unit, title, subtitle, the person's name, date, and a QR code to join. Shared as an image file to Status or Instagram, or to WhatsApp, Facebook, X, copy link or save image.
- ✅ **Link share sheet:** the phone's own share menu first, then WhatsApp, Telegram, Facebook, X, LinkedIn, Email, SMS, Copy link (shows "Copied!"), and a QR code with the logo.
- ✅ **UTM tags** on every shared link: `utm_source=share`, `utm_medium=<channel>`, and `utm_campaign` set to invite, home, page or achievement.
- ✅ **Rich previews:** every public page has its own preview image and Open Graph / X card tags (`shareMeta`): one design, an accent colour per page type (tools blue, food orange, blog purple, app green, rewards gold), the key number in a glass tile ("195 kcal per katori", "12 days in a row"). Static images are built at deploy for every tool, food, blog post and app page.
- ✅ "Inspiration" badge and +10 XP for sharing.

### PWA and offline (`app/manifest.ts`, `app/sw.js/route.ts`, `components/PwaManager.tsx`, `lib/pwaInstall.ts`)
- ✅ Installable. The manifest has maskable icons, shortcuts (Today, Water +1, Family, BMI) and screenshots.
- ✅ The service worker is generated per deploy, precaches the main pages plus their JS and CSS, fetches pages network-first, caches static files first, and falls back to an offline page.
- ✅ **Update banner:** "A new version is ready → Update". It messages the newest waiting worker and reloads if needed.
- ✅ **Install everywhere:** a header button, a banner on every visit until installed, step-by-step help when the browser won't prompt, and install progress and failure help.

### SEO and content
- ✅ `sitemap.ts`, `robots.ts`, JSON-LD (`components/JsonLd.tsx`), canonical URLs, Open Graph and Twitter cards.
- ✅ Blog posts: healthy Indian breakfasts, Indian BMI cut-offs, vegetarian protein guide.

## 5. Data model

### On the phone (`localStorage` key `fitly:family:v1`)

```ts
FamilyState {
  version: 1
  members: Member[]                  // up to 8
  activeId: string | null            // member shown on Today
  logs: { [date]: { [memberId]: { [taskId]: number } } }  // 1 = ticked, or a count (water)
  weights: { [memberId]: { date, kg }[] }
  habits: { [date]: { [memberId]: Habit } }               // check-in answers with timestamp `at`
  reminders: Reminder[]              // id, time "HH:MM", label, url, on, auto?, tier?, memberId?
  nudges?: true; nudgeLevel?: "light" | "balanced" | "coach"
  region?: { country, state?, district?, block?, city?, pin? }   // family home
  // members[i].region? — same shape, for someone who lives away from home
  shares?: number                    // for the Inspiration badge
  setup?: string[]                   // setup steps done once (union on merge)
  shopping?: ShopItem[]              // id, name, qty?, cat, done, at, gone? (newest edit wins; tombstones kept 1 year)
  challenges?: Challenge[]           // id, kind, start, days, at, stopped? (newest edit wins)
  growth?: { [memberId]: { date, cm?, kg? }[] }   // children's measurements (by date)
  diary?: { [date]: { [memberId]: { food?: { id, slug, task, at, gone?, slot?, qty? }[], moves?: { id, sport, minutes, at, gone? }[] } } }
                                     // slot: breakfast|tiffin|lunch|snacks|dinner|drinks; qty: servings 0.5–5
                                     // picks behind the ticks; union by id, newer entry wins; kept 45 days
  // members[i].account? / photo? / linkedAt? — linked Google account, picture, and when the link last changed (newest wins)
  // members[i].birthDate? for children
  // members[i].day? — DayProfile: meals {slot: "HH:MM"}, workoutAt?, restAt?, breakEvery?, sportDays?, sportAt?, eats?, usual? {slot: {slug, qty}[]}, savedAt?
  removed: string[]                  // deleted member ids (so a merge doesn't bring them back)
  savedAt: string                    // last local save (server clock)
  stamps?: { l?: {date: {member: {task: secs}}}, k?: {key: secs} }  // when each item last changed; sync keeps the newest per item (lib/stamps.ts)
  checkins: true
}
```

`parseFamily()` validates and migrates any stored or incoming copy. `mergeFamily(a, b)` merges two copies:
- **Members:** union, minus anything in `removed`.
- **Logs:** the higher value per task wins.
- **Weights:** combined by date.
- **Habits:** the later answer wins.
- **Settings:** taken from the newer copy.
- **Account links and photos:** the side with the later `linkedAt` wins, so a link made on one phone survives a newer save from another.
- **Diary:** entries are unioned by id; a removal is a newer copy of the entry with `gone`.

On this phone only (not synced): alert settings in `fitly:alerts:v1` (level, sound, tone, vibrate, pattern, quietFrom, quietTo) and the warnings already shown today.

### In Postgres (Neon)

| Table | Columns | Purpose |
|---|---|---|
| `family_data` | `user_id text PK`, `data jsonb`, `created_at`, `updated_at timestamptz` | The family's cloud copy, keyed by the owner's user id |
| `family_access` | `user_id text PK`, `family_id text`, `joined_at` | Someone who joined another person's family |
| `family_invites` | `code text PK`, `family_id`, `created_by`, `created_at`, `expires_at` | Invite links |
| `user_settings` | `user_id text PK`, `lang`, `phone`, `phone_verified_at`, `whatsapp`, `whatsapp_verified_at`, `socials jsonb`, `prefs jsonb` (`whatsappSame`, `whatsappTips`), `otp_sent_at`, `otp_day`, `otp_count`, `created_at`, `updated_at` | One person's private settings. Never shared with the family. |
| `backup_keys` | `family_id text PK`, `key text`, `created_at` | A random 32-byte key per family that locks backup files (served only to signed-in members) |
| `doctor_links` | `id text PK`, `token_hash text UNIQUE`, `family_id`, `member_id`, `created_by`, `data jsonb`, `files text[]`, `created_at`, `expires_at`, `revoked bool`, `views int`, `last_view` | Private read-only doctor links (only the token's hash is kept) |
| `push_subs` | `endpoint text PK`, `p256dh`, `auth`, `slots text[]`, `schedule jsonb`, `last_sent text`, `created_at`, `updated_at` | One row per device that allowed notifications |
| `neon_auth.*` | users, sessions, accounts and so on | Managed by Neon Auth; don't write to these |

Writes to `family_data` use an optimistic check on `updated_at`, read back as text (see the timestamp-precision bug in 04).

## 6. API

| Method and path | Who | What it does |
|---|---|---|
| `GET/POST /api/auth/[...path]` | Neon Auth | Sign-in, session and sign-out (proxied) |
| `GET /api/sync` | signed in | Read the family's cloud copy |
| `PUT /api/sync` | signed in | Send this phone's copy; the server merges it and returns the result (409 if busy after 3 tries) |
| `DELETE /api/sync` | signed in | Owner: delete the cloud copy. Member: stop sharing. |
| `POST /api/family/invite` | owner | Create a 7-day invite code |
| `POST /api/family/join` | signed in | Join with `{code}`; your own cloud copy is merged in |
| `GET /api/family` | signed in | People who share this family |
| `DELETE /api/family` | signed in | `{userId}`: the owner removes someone, or you leave |
| `GET /api/settings` | signed in | Your settings (name, email + verified, language, numbers + verified, social handles, `verifyAvailable`) |
| `PUT /api/settings` | signed in | Change language, numbers, WhatsApp preference or social handles; validated on the server |
| `DELETE /api/settings` | signed in | Forget numbers and social profiles |
| `POST /api/settings/verify` | signed in | `{action: "start"|"check", channel: "sms"|"whatsapp", code?}`; rate limited; 503 until Twilio is configured |
| `GET/POST/DELETE /api/doctor-links` | signed in | List, make (`{member, days, files}`) or stop (`{id}`) private doctor links |
| `GET /d/[token]`, `GET /api/d/[token]/[file]` | anyone with the link | The doctor's read-only summary and its report files, until expiry or stop |
| `POST /api/push/subscribe` | anyone | Save the push subscription with its schedule (times converted to UTC slots) |
| `POST /api/push/tick` | scheduler (needs `PUSH_TICK_SECRET`) | Send reminders due in the current 15-minute slot |

## 7. Settings (environment variables)

Set these on Vercel. Never commit their values.

| Name | Used for |
|---|---|
| `DATABASE_URL` | Neon Postgres connection |
| `NEON_AUTH_BASE_URL` | Neon Auth endpoint |
| `NEON_AUTH_COOKIE_SECRET` | Signs the session cookie |
| `NEXT_PUBLIC_SITE_URL` | Full site address, used in links, previews and the sitemap |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web push keys |
| `PUSH_TICK_SECRET` | Protects `/api/push/tick` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SID` | Mobile and WhatsApp code verification (optional; the feature shows "being set up" without them) |

Neon Auth trusted origin: the production domain. The Google provider currently uses Neon's shared keys; switch to Fitly's own Google OAuth keys before a wide launch.

## 8. Run, test and deploy

```bash
npm install
npm run dev          # http://localhost:3000 (sign-in needs the env vars)
npm test             # unit tests
npm run typecheck
npm run build && npm start
```

To deploy:
1. Push to the working branch.
2. Create a Vercel production deployment from that commit (a Git-connected project deploys on push).
3. After deploying, open the site, accept the update banner, and test the reminders page with **Test**.

Read `AGENTS.md` first: this Next.js version differs from older guides. The docs are in `node_modules/next/dist/docs/`.

## 9. Known issues and limits

- Google sign-in uses Neon's shared Google app. The consent screen shows Neon, not Fitly.
- The "+1 glass" notification button adds water to the member selected on that phone.
- `/s` landing pages and the SEO pages are English only. Preview images drop names in non-Latin scripts (the font covers Latin only).
- Push needs the PWA installed on iPhone (iOS 16.4+). On Android in Chrome without installing, the notification header says "Chrome".
- No analytics tool is connected yet, so UTM tags are not being counted anywhere.
- Existing families' workout check-in keeps its old 20:00 time until the profile is saved.

## 10. Related documents

- `docs/growth-and-social-plan.md`: the daily loop, the regional layer, the sharing plan and the next phase (public profiles, linked socials, challenges, referrals).
- `docs/handoff/06-roadmap.md`: the full list of upcoming work.
