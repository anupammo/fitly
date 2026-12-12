# 13 · Competitive plan and feature blueprints

What to build next to lead the Indian family-health market, and **how to build each feature**: user story, data model, APIs, outside services, privacy, metrics and an acceptance checklist. The designs are domain-neutral where possible, so the same blueprint serves sister apps (05, 09–11) and **client projects** (§6).

Read with: 06 (ranked roadmap and checklist), 04 (platform), 08 (medical records), 12 (account and sharing kit).

---

## 1. Where Fitly stands

| | Typical market apps (calorie counters, gym and coaching apps, phone health hubs) | Fitly |
|---|---|---|
| Unit | One person | **The family** (up to 8 profiles, shared across phones) |
| Language | English first | **Hindi and Bengali now**, more Indian languages next |
| Price | Best features behind a monthly plan | **Free core**, paid extras per family |
| Start | Sign-up first | **Useful before sign-up**, local-first |
| Content | Global foods and workouts | Indian thali, festivals, regions, heat |
| Elders and kids | Rarely served | Planned first-class (caregiver, growth, grandparent mode) |

**Gaps to close** (what people pay competitors for): photo and voice meal logging, automatic steps and sleep, a personal coach, condition programs (diabetes, BP, PCOS, thyroid), lab-report understanding.

**Moats to build** (what competitors can't copy fast): caregiver mode across cities, family challenges, kids' growth plus vaccines, one family shopping list, WhatsApp-first in Indian languages, district-aware nudges.

## 2. Phased plan

| Phase | Window | Theme | Features (§ = blueprint below) | Exit metric |
|---|---|---|---|---|
| **P1** | Weeks 1–6 | Close the logging gap | Photo meal log §3.1, voice log §3.2, WhatsApp channel §3.3, profile meter §3.4, story card §3.5 | Meals logged per active family per day ≥ 2 |
| **P2** | Weeks 6–14 | Family moat | Caregiver mode §3.6, family challenges §3.7, kids' growth §3.8, shopping list §3.9, step sync §3.14 | D30 retention ≥ 25%; families with ≥ 2 active members ≥ 40% |
| **P3** | Months 4–6 | Health depth | Records phase 1 + lab OCR §3.11, emergency card + doctor share §3.12, pregnancy track §3.10, condition programs §3.13 | 20% of families store a record; program completion ≥ 30% |
| **P4** | Months 6–9 | Coach and context | AI coach §3.15, festival and weather nudges §3.16, more languages §3.17, lite mode §3.18 | Coach weekly users ≥ 15% of actives |
| **P5** | Months 9–12 | Scale and revenue | Wearables §3.14, partner dashboards §3.19, Fitly Plus + commerce §3.20 | Paid families ≥ 3% of monthly actives |

Each feature ships behind a flag, in English first, then Hindi and Bengali in the same release (the i18n test blocks missing keys).

## 3. Feature blueprints

Format for each: **Story · Data · API · Services · Privacy and safety · Metrics · Done when**. Tables use the existing conventions (04): `family_data` JSON for family state, separate tables for per-user or large data, `sql()` tagged templates, Neon Auth user id.

### 3.1 Photo meal log
- **Story:** "I photograph our thali; Fitly lists roti ×2, dal 1 katori, rice 1 katori, bhindi 1 katori with calories, and I confirm in one tap for me or my child."
- **Data:** family JSON `logs[date][memberId].meals: [{id, at, items:[{foodSlug, qty, unit}], kcal, source:"photo"|"voice"|"manual"}]`. Photos are **not stored** by default (opt-in "keep photo" goes to the records vault).
- **API:** `POST /api/meal/recognise` (image ≤ 1 MB, resized on the phone to 768 px) → `{items:[{foodSlug, name, qty, unit, confidence}]}`.
- **Services:** a vision-capable LLM through one server-side AI gateway module (`lib/ai.ts`: model choice, timeouts, retries, cost log); the answer is constrained to slugs from our Indian food DB (pass the top 300 slugs plus a search tool, reject unknown slugs).
- **Privacy and safety:** image discarded after the call; no faces kept; rate limit 20/day/user; show "estimate, adjust portions".
- **Metrics:** % of recognitions confirmed without edit (target ≥ 60%), meals per family per day.
- **Done when:** works offline-queued; edit sheet with portion steppers (katori, roti, piece, glass); totals update rings; Hindi and Bengali names shown.

### 3.2 Voice log in Indian languages
- **Story:** "Dadi says 'do roti aur dal khayi' and it's logged for her."
- **Data:** same `meals` entry with `source:"voice"`.
- **API:** `POST /api/meal/parse` `{text, lang}` → items. Speech-to-text runs **on the phone** (Web Speech API, `hi-IN`, `bn-IN`), with a server speech fallback later.
- **Services:** LLM text parse constrained to food slugs and units; the same gateway as 3.1.
- **Done when:** mic button on Today and each member card; works with mixed Hindi-English; numbers in words ("dedh", "aadha") parsed.

### 3.3 WhatsApp channel (reminders, weekly report)
- **Story:** "I get the family's weekly report and my morning plan on WhatsApp, in Bengali."
- **Data:** `user_settings.prefs.whatsappTips: {on, slots:["morning","weekly"], since}`; `message_log(id, user_id, template, status, sent_at)` for audit and rate limiting.
- **API:** `POST /api/whatsapp/optin`, webhook `POST /api/whatsapp/status` (delivery, replies "STOP").
- **Services:** WhatsApp Business Platform through Twilio (same account as Verify); pre-approved templates per language.
- **Privacy:** only to verified numbers (12 §3); "STOP" honoured instantly; no health numbers in the message, only a link to the report.
- **Done when:** opt-in in Settings and after the first weekly report; reply STOP tested; ≤ 1 message/day.

### 3.4 Profile completeness meter
- **Data:** derived (no storage): photo, language, verified number, location, each member's routine and region.
- **UI:** ring on Settings and the home "next steps"; +XP per item once (`habits.profileXp[item]=true`).
- **Done when:** reaching 100% awards the "All set" badge.

### 3.5 Story-size achievement card (9:16)
- `shareImage(spec, "story")` at 1080×1920 using the 4:5 layout with more top and bottom space and a "Tap the link" sticker zone; the share sheet offers Post (4:5) or Status (9:16).

### 3.6 Caregiver mode (elders, across cities) — **moat**
- **Story:** "My father in Patna logs BP and medicines; I in Pune see it, get an alert if he missed his morning dose or BP is above 160/100, and can call him from the alert."
- **Data:** `care_links(id, family_id, caregiver_user_id, member_id, scope jsonb, created_at, revoked_at)`; `scope = {vitals:true, meds:true, checklist:true}`. Vitals and medicines come from the records module (08).
- **API:** `POST /api/care/link` (by invite, like family invite), `GET /api/care/feed`, alerts produced by the scheduled job.
- **Services:** existing push + WhatsApp (3.3); the existing scheduled function evaluates rules every 15 minutes.
- **Rules (configurable):** missed medicine by +60 min; BP ≥ 160/100 or ≤ 90/60; sugar ≥ 250 or ≤ 70; no check-in by 11:00.
- **Privacy:** elder approves each caregiver; scope visible to the elder; revocable; access log (08 §9).
- **Done when:** alert to caregiver ≤ 2 min after rule trips; elder sees who watches; "I'm fine" one-tap reply.

### 3.7 Family challenges
- **Data:** family JSON `challenges: [{id, kind:"steps"|"water"|"walk"|"no-sugar", target, start, end, members[], progress{}}]`; cross-family challenges in `challenges(id, code, owner, spec jsonb)` + `challenge_members(challenge_id, family_id, score)`.
- **API:** `POST /api/challenge`, `POST /api/challenge/join` (code), `GET /api/challenge/:id/board`.
- **Done when:** templates (7-day water, Pujo steps); shared progress bar; end card shareable; leaderboard shows first names only.

### 3.8 Kids' growth and vaccines
- **Data:** `weights` extended to `growth[memberId]: [{date, heightCm, weightKg, headCm?}]`; vaccine schedule from records (08 §5).
- **Logic:** WHO (0–5 y) and IAP (5–18 y) percentile tables in `lib/growth.ts` (LMS method); flags < 3rd or > 97th percentile → "talk to your paediatrician".
- **Done when:** chart with percentile bands; reminders 7 days before each due vaccine; school-lunch tip set.

### 3.9 One family shopping list
- **Data:** family JSON `shopping: [{id, item, qty, unit, forMembers[], done, addedBy}]`.
- **Logic:** from the week's meal plan and each member's diet (veg/egg/non-veg, conditions) → grouped list (vegetables, grains, dairy, protein); quantities summed.
- **Done when:** shared and live on every phone; tick off in the shop; share as WhatsApp text.

### 3.10 Pregnancy and new-mother track
- **Data:** member `life: {kind:"pregnancy", lmp, edd}` or `{kind:"postpartum", delivered}`; week content in `content/pregnancy/*.md`.
- **Done when:** weekly card, ANC visit and test reminders, safe exercise list, danger-sign card with "call doctor"; reviewed by a qualified clinician before launch.

### 3.11 Records phase 1 and lab-report reading
- Follows 08 (vault, encryption, links). Add **OCR**: `POST /api/records/extract` → `{tests:[{code, name, value, unit, range, date}]}` using the vision LLM, mapped to a test dictionary (LOINC-like codes) and **confirmed by the user** before saving.
- **Done when:** HbA1c, lipid, TSH, CBC, vitamin D trends charted; out-of-range shown with plain words, never diagnosis.

### 3.12 Emergency card and doctor share
- 08 §6–7: lock-screen image, QR to an expiring PIN link, one-page PDF summary (vitals trend, medicines, allergies, recent labs).

### 3.13 Condition programs
- **Data:** member `programs: [{id:"diabetes"|"bp"|"pcos"|"thyroid"|"fatty-liver", start, targets{}, phase}]`; program definitions as content (`content/programs/*.json`: daily tasks, swaps, check-in questions, weekly goals).
- **Logic:** plugs into the day plan (tasks), check-ins (questions) and reports (targets); 12-week arc.
- **Done when:** a clinician has reviewed each program; red-flag answers point to a doctor; completion badge.

### 3.14 Step, sleep and wearable sync
- **Path:** Android app as a Trusted Web Activity (06 #18) with a small Health Connect bridge → `POST /api/health/ingest` `{memberId, date, steps, sleepMin, restingHr}`; iOS wrapper with HealthKit later. Mi, Noise and boAt watches arrive through Health Connect.
- **Data:** family JSON `auto[date][memberId] = {steps, sleepMin, hr}`; ticks are derived (≥ target → task done, source "auto").
- **Done when:** sync on open and every 2 h; manual entry still allowed; per-member device mapping.

### 3.15 AI coach (Fitu chat)
- **Story:** "Can papa eat mango with sugar 180?" answered in Hindi with his profile in mind.
- **Design:** retrieval over our checked content (blog, food DB, programs) + the member's profile summary (no raw records unless the user attaches them); system rules: no diagnosis or dosing, red-flag → doctor, cite the article used.
- **Data:** `coach_threads(id, user_id, member_id, created_at)`, `coach_messages(thread_id, role, text, sources jsonb, at)`; retention 90 days, delete any time.
- **Cost control:** daily message cap (free 10, Plus 100); cached answers for common questions; cost per message logged in the AI gateway.
- **Done when:** evaluation set of 200 Indian questions with clinician-reviewed answers passes ≥ 90%; safety set 100% refuses dosing.

### 3.16 Festival and weather nudges
- **Data:** `content/festivals.json` (dates by state and year), weather from a forecast API by district centroid (server side, cached per district per 3 h).
- **Logic:** heat index ≥ 41 °C → water target +2 glasses and "walk before 8 am"; AQI ≥ 200 → "walk indoors"; fasting days → fasting-safe plan.
- **Done when:** nudges appear in the day plan with the reason ("Heat alert in Gaya").

### 3.17 More languages
- Order: Tamil, Telugu, Marathi, Gujarati, Kannada, then Odia, Punjabi, Malayalam. Process in 04 §i18n: English key → dictionary file → parity test → native review of the top 200 strings → Noto fonts for previews.

### 3.18 Lite and offline mode
- Main screen JS budget ≤ 100 KB, images off by default on Save-Data, queue every write offline (already local-first), SMS fallback for the weekly report when there's no data connection.

### 3.19 Partner dashboards (ASHA, gyms, societies, employers)
- **Data:** `orgs(id, name, kind)`, `org_members(org_id, family_id, consent_at)`; aggregates only.
- **Rules:** k-anonymity (no cell under 50 families), consent per family, export CSV of aggregates only.
- **Done when:** dashboard shows active families, average score, challenge completion by district and week.

### 3.20 Fitly Plus and commerce
- **Plan:** per family ₹49–99/month: coach, condition programs, unlimited records storage, custom challenges.
- **Data:** `entitlements(family_id, plan, status, renews_at, provider_ref)`; `lib/entitlements.ts` `can(family, feature)` used by UI and API.
- **Services:** UPI autopay through a payment gateway; webhook updates `entitlements`.
- **Commerce:** lab-test booking and pharmacy referrals (labelled "partner"), never ranking by commission.
- **Done when:** free core unchanged; cancel in two taps; receipts in Settings.

## 4. Cross-cutting system design (build once)

| Building block | What | Used by |
|---|---|---|
| **AI gateway** `lib/ai.ts` | One place for model calls: prompts versioned in `prompts/`, JSON schemas, timeouts, retries, per-user caps, cost log table `ai_calls` | 3.1, 3.2, 3.11, 3.15 |
| **Jobs and rules engine** | The existing scheduled function generalised: `rules(id, kind, spec)` evaluated every 15 min, outputs to the notify bus | 3.3, 3.6, 3.16, reminders |
| **Notify bus** `lib/notify.ts` | `send(user, {channel: push|whatsapp|sms, template, data})` with quiet hours, per-day cap, log | everywhere |
| **Consent ledger** | `consents(user_id, kind, scope, granted_at, revoked_at)` — WhatsApp, caregiver, partner org, AI attachments | 3.3, 3.6, 3.15, 3.19 |
| **Entitlements** | `can(family, feature)` | 3.20 |
| **Feature flags** | `flags` in env or Edge Config with % rollout | every new feature |
| **Content as data** | `content/*` JSON/MD reviewed in PRs (programs, festivals, pregnancy weeks) | 3.10, 3.13, 3.16 |
| **Event analytics** | `track(event, props)` → privacy-friendly analytics; funnels per feature metric above | all |

Rule: new personal or sensitive data gets its own table keyed by user id with an access log; shared family state stays in the family JSON.

## 5. Quality gates for every feature

- [ ] English, Hindi and Bengali strings; parity test green
- [ ] Works at 320 px, keyboard and screen reader
- [ ] Offline behaviour defined (queue, cached, or clear message)
- [ ] Privacy note in the UI; data in the right store (family JSON vs per-user table)
- [ ] Rate limits on every write API and AI call
- [ ] Unit tests for logic; Playwright smoke for the main flow
- [ ] Metric event wired and visible in the dashboard
- [ ] Handoff updated: 01 (what shipped), 04 lessons if any bug, `feature-catalog.json` status

## 6. Using this as a blueprint for clients

**Discovery (1–2 days)** — answer with the client:
1. Who is the unit: person, family, household, vehicle, class, team?
2. What is the daily counter (05 "Choosing the core counter")?
3. Which channels do their users actually open (WhatsApp, app, SMS)?
4. Languages and regions; low-end phone share.
5. Sensitive data? (health, money, children) → records vault + consent ledger.
6. How do they make money (subscription per unit, commission, B2B dashboards)?

**Mapping matrix** — Fitly piece → client domain:

| Fitly | Finance (Paisly) | Motor (Drivly) | Astrology (Tarly) | Education | Clinic / hospital client |
|---|---|---|---|---|---|
| Photo meal log | Receipt / bill scan | Fuel and service bill scan | Kundli image read | Homework photo check | Prescription scan |
| Voice log | "Spent 200 on auto" | "Filled 30 litres" | "Did 3 malas" | "Read 10 pages" | Symptom diary |
| Caregiver mode | Parent's bills and pension watch | Teen driver watch | — | Parent watches child | Patient–family link |
| Family challenges | No-spend week | Eco-driving week | 21-day japa | Reading streak | Walking program |
| Condition programs | Debt-free plan | Service plan by vehicle | Vrat calendars | Exam plans | Care pathways |
| Weather / festival nudges | Festival budget | Monsoon car care | Muhurat days | Exam season | Dengue season |
| Partner dashboard | Employer finance wellness | Fleet owners | Temple trusts | Schools | Hospital outreach |

**Estimate template** (one engineer + AI agent, using this codebase as the starter in 07):
- Re-skin and domain swap: 1–2 weeks.
- Each P1 feature: S–M (2–7 days). Each P2–P3 feature: M–L (1–3 weeks).
- Add 20% for a third language, 30% if regulated data (health, finance) needs a compliance review.

**Deliverables per client:** brand sheet (02 re-skin), domain playbook page (05 format), feature list from `feature-catalog.json` with status, this doc's blueprints for the chosen features, and the quality gates as the acceptance checklist.
