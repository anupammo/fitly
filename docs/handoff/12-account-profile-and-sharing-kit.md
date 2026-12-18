# 12 · Account, profile and sharing kit

Reusable systems added in the Settings and sharing release. Each section says what it does, where the code is, the rules that matter, and how Paisly (finance), Drivly (motor) and Tarly (astrology) reuse it. Read 02 §4a for the visual spec and 04 §9 and §11 for the platform side.

| Piece | Code | Reuse as is? |
|---|---|---|
| Returning-user home | `components/app/HomeHello.tsx`, head script in `app/layout.tsx`, `.for-new` / `.for-returning` CSS | Pattern; card contents change per app |
| Settings page | `components/app/SettingsApp.tsx`, `app/settings/page.tsx` | Yes |
| Settings API and storage | `app/api/settings/route.ts`, `lib/settings.ts`, `lib/settingsServer.ts`, `lib/userSettings.ts`, table `user_settings` | Yes |
| Phone and WhatsApp verification | `lib/verifyPhone.ts`, `app/api/settings/verify/route.ts` | Yes (needs Twilio keys) |
| Location profile | `components/app/LocationForm.tsx`, `lib/location.ts`, `lib/regions.ts` | Yes |
| Social profiles | `SOCIALS`, `cleanHandle` in `lib/settings.ts`; `SocialGlyph` | Yes |
| Link previews | `lib/og.tsx`, `lib/ogCards.ts`, `app/og/[kind]/[slug]`, `app/og.png`, `assets/fonts` | Template yes; `ogCards.ts` per app |
| Achievement card | `lib/share.ts` (`shareImage`), `lib/shareLook.ts`, `app/s/og` | Template yes; `shareLook.ts` per app |
| Icons as files | `app/i3d/[name]`, `ICON_NAMES` in `Icon3D.tsx` | Yes |
| Count with a real unit | `lib/water.ts` | Pattern |

## 1. Returning-user home

**Problem:** the homepage is static HTML, so a family that already uses the app was greeted with "Create your first profile" and a sign-up pitch.

**Pattern:**
1. A tiny inline `<head>` script reads the local store and sets `<html data-family="1">` **before first paint** (no flash). `<html suppressHydrationWarning>`.
2. CSS hides by attribute: `html:not([data-family]) .for-returning{display:none}` and `html[data-family] .for-new{display:none}`. Mark marketing blocks `for-new` and the dashboard blocks `for-returning`.
3. A small client component (`FamilyFlag`) re-sets the attribute after sync or reset.
4. Returning users see: a greeting with streak, **one** main button whose label follows progress ("Start today's checklist" → "Continue today's plan" → "All done today"), a live "today" card per member, at most **two** next steps (back up, add a member, invite, next badge) and icon shortcuts.

**Other apps:** Paisly shows "This month: spent / budget" per wallet and next bill; Drivly shows each vehicle's next due item; Tarly shows today's tithi, rahu kaal for the saved city and the next ritual.

## 2. Settings, profile and language

Sections, each with an Icon3D header and a jump link: Profile · Language · Contact & verification · Location · Social profiles · Privacy & data.

- **Language** is saved to the account (`user_settings.lang`) and applied after sign-in on any phone (`applySavedLang()` in `sync.ts`).
- **Profile** edits the family members (name, photo, role) without leaving Settings.
- **Privacy & data:** download everything as JSON; remove contact details (clears phone, WhatsApp, socials, verification) in one tap.
- **Split rule:** anything about one person the family shouldn't see goes in `user_settings` keyed by user id, never in the shared family JSON.

### Google photo on the profile

- `member.account` (Google user id) and `member.photo` (the Google picture link) live on the family profile, so every phone in the family sees the photo.
- After sign-in, `linkMe()` in `sync.ts` keeps the photo fresh on the profile already linked to the account. If none is linked, it links the "You" profile, but only when the account **owns** the family, so someone who joined never takes over the owner's profile. Everyone can choose "Which profile is you?" in Settings; one account links to one profile.
- `safePhoto()` keeps only `https://*.googleusercontent.com/` links (the family copy is shared). `Avatar` asks Google for a size twice the display size (`=s<px>-c`) and falls back to the drawn avatar if the image fails to load.
- **Other apps:** use the same for any person card: account holder photo where linked, drawn avatar otherwise.

## 3. Phone and WhatsApp verification

- Email is verified by Google sign-in. Mobile and WhatsApp use **Twilio Verify** (channels `sms` and `whatsapp`): Twilio creates, sends and checks the code; the app stores only `phone_verified_at` / `whatsapp_verified_at`.
- `normalizePhone` turns input into E.164 (Indian mobiles: 10 digits starting 6–9; 14 dial codes). Numbers are shown masked (`+91 ••••• •3210`).
- "WhatsApp is the same number" is the default; one WhatsApp code verifies both when they match.
- Changing a number clears its verification.
- **Rate limit in SQL:** one conditional `UPDATE … WHERE otp_sent_at < now() - 60s AND (otp_day <> today OR otp_count < 6) RETURNING` — 1 code a minute, 6 a day, race-free.
- Without the three `TWILIO_*` env vars the endpoint returns 503 and the UI says "Verification is being set up"; everything else still works.

**Other apps:** Paisly needs a verified number before bill reminders by WhatsApp; Drivly for challan and service alerts; Tarly for daily panchang on WhatsApp. Always opt-in, recorded in `prefs`.

## 4. Location profile

Fields: country, PIN, state, district, block/tehsil, city/town.

- Typing 6 PIN digits looks up India Post (`api.postalpincode.in`) **from the phone** and offers the post-office areas as chips; picking one fills state, district and block.
- "Use my location" reverse-geocodes with BigDataCloud from the phone (admin level 5 = district, 6 = block). Coordinates are never sent to the server or stored.
- Each family member can have their own place (`member.region`), e.g. grandparents in another town.
- `regionLabel` shows "Town, District, State, Country", skipping repeats.

**Other apps:** Paisly uses state for tax and stamp-duty rules; Drivly uses state and district for RTO, road tax and challan sites; Tarly uses the city for sunrise-based panchang and the state for the regional calendar.

## 5. Social profiles

Instagram, Facebook, X, YouTube, LinkedIn. People paste a link or a handle; `cleanHandle` keeps only the handle (`instagram.com/asha.fit/?hl=en` → `asha.fit`). Each field shows its brand mark. Stored in `user_settings.socials`; used for share credits later, never shown to the family by default.

## 6. Link previews (one template, every page)

- `ogImage(card)` draws 1200×630 from `{chip, title, sub, icon, accent, stat, facts}`; design in 02 §4a.
- `ogCards.ts` maps each page to a card: tools (blue, tool icon, key output), foods (orange, kcal per serving, protein/carbs/fat pills), blog posts (purple, read time), app pages (green), rewards (gold), about (rose).
- Built as static files at deploy through `generateStaticParams`; every page's metadata uses `shareMeta()` so `openGraph` and `twitter` always match.
- Icons go into the image through `svgMarkup()` (no `react-dom/server`); fonts are Inter TTFs in `assets/fonts`.

**For a new app:** copy `og.tsx` and the routes, change the gradient and accent names, write a new `ogCards.ts`. Example: Paisly — calculators blue, "₹ 12,450 · EMI / month"; Drivly — vehicle checks orange, "18 km/l"; Tarly — daily panchang gold, "Tithi · Shukla Ekadashi".

## 7. Achievement card (1080×1350, 4:5)

- Drawn on the phone (`shareImage`), shared as a file with `navigator.share({ files })`, link as fallback.
- Look per kind in `shareLook.ts`: icon, two accent colours, chip text, unit ("days in a row", "% of goals").
- Includes the person's first name, the date in their language, and a QR code back to the app ("Scan to join free").
- 4:5 fits Instagram feed, WhatsApp and Facebook. A 9:16 story size is on the roadmap.

**Other apps:** Paisly — "Saved ₹5,000 this month", "No-spend week"; Drivly — "1,000 km without a hard brake", "Service on time"; Tarly — "21-day japa streak".

## 8. Icons for context

- Rule: every section, field, list link and shortcut starts with an Icon3D.
- 10 domain-neutral icons added: globe, phone, chat, mail, pin, lock, share, user, gear, download.
- `/i3d/<name>` serves each icon as an SVG file (static, cached a year) for canvases and other apps.

## 9. Real units beside counts

People count taps (glasses) but think in volume. `lib/water.ts`: 1 glass = 250 ml; show "750 ml" under 1 L, else "1.5 L" (two decimals max, trailing zeros dropped). Everywhere a glass count shows, the volume follows: "6 of 10 glasses · 1.5 L / 2.5 L".

**Other apps:** Paisly — count of transactions plus ₹ total; Drivly — fill-ups plus litres and ₹/km; Tarly — malas plus total japa count (1 mala = 108).

## 10. Checklist for a new app

1. Copy the files in the table above; run the `user_settings` DDL (07 Step 3).
2. Replace the home card contents and next steps.
3. Write `ogCards.ts` and `shareLook.ts` for the app's pages and achievements; change accents.
4. Add the app's own icons to Icon3D; keep the 10 neutral ones.
5. Add `TWILIO_*` env vars when ready; until then verification shows "being set up".
6. Translate the new strings (Hindi and Bengali dictionaries must have the same keys and placeholders; the test checks).
