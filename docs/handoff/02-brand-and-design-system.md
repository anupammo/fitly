# 02 · Brand and design system

> This is Fitly's visual language, and how to re-skin it for any other app in the family. Everything here is in `src/app/globals.css`, `src/lib/brand.ts`, `src/components/Icon3D.tsx`, `src/components/app/Mascot.tsx` and `public/icons/`.

## 1. Brand identity

| Element | Fitly | Rule for a sister app |
|---|---|---|
| Name | **Fitly**: short, two syllables, ends in "-ly" | One or two words, easy to say in Hindi, Bengali and English, and a free domain and Play Store name |
| Word mark | "Fit" in text colour + "ly" in brand colour (on dark: white + `#ffd166`) | Split the name into a root plus an accent part. The accent part takes the brand or highlight colour. |
| Logo mark | Rounded square (radius 112/512), green gradient `#13b47c → #0a7c54`, white "F", and a pale pulse line `#c9f7e3` under it | Rounded square, a two-stop gradient of the brand colour, the initial letter in white, and one domain symbol (pulse, book, rupee, star, wheel, plane) |
| Status-bar badge | The same "F + pulse" in white on transparent (`notify-badge-96.png`) | Always make a one-colour white-on-transparent version of the mark. Android ignores colour there. |
| Mascot | **Fitu**, a friendly coach. Moods: wave, cheer, think and others. | One mascot per app with 4–6 moods. It speaks the daily tip and celebrates wins. |
| Voice | Warm, short, family-first, Indian context ("roti", "Pujo", "Papa's phone"), never preachy or medical | Same voice. Use local words, address the family, and celebrate effort. |
| Tagline | "Your family's daily health game" | "Your family's daily ___ game" or "___, a little every day" |
| Highlight colour | Saffron-gold `#ffd166`, for streaks, "ly" on dark and stars | Keep one warm highlight for rewards across all apps. Gold works in every field. |

### Logo files (`public/icons/`)

| File | Size | Use |
|---|---|---|
| `icon.svg` | vector | Favicon (SVG), in-app toast, QR centre, share sheets |
| `favicon-32.png` | 32 | Browser tab |
| `icon-192.png`, `icon-512.png` | 192, 512 | Manifest "any", the large notification icon, share card |
| `maskable-192.png`, `maskable-512.png` | 192, 512 | Android adaptive icon (safe zone: the centre 80%) |
| `apple-touch-icon.png` | 180 | iPhone home screen and iPhone notifications |
| `notify-badge-96.png`, `notify-badge-72.png` | 96, 72 | Android status-bar badge: **white on transparent only** |
| `/og.png` (generated) | 1200×630 | Default link preview for every page |

### Where the brand must appear (checklist)

- [x] Browser tab, install prompt, home-screen icon, splash (manifest colours)
- [x] Every system notification: large icon plus white badge, with "Fitly reminder" as the fallback title
- [x] In-app toasts (logo instead of a bell)
- [x] Update and install banners
- [x] Share image (logo plus word mark in the footer bar)
- [x] Link previews: `/og.png` for pages, `/s/og` for achievements
- [x] QR codes (logo in the centre with high error correction, still scannable)
- [x] Share sheet preview row (icon, title, domain)
- [ ] Emails and SMS (when added): logo in the header, brand colour on buttons
- [ ] Play Store listing (TWA): feature graphic, screenshots in brand frames

## 2. Design tokens

All colours are CSS variables on `:root`, redefined for dark mode with `prefers-color-scheme: dark`. To re-skin an app, change only these.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f3f6f5` | `#0e1513` | Page background |
| `--surface` | `#ffffff` | `#16201d` | Cards, sheets, header |
| `--text` | `#13201b` | `#e6eeea` | Body text |
| `--muted` | `#5b6b64` | `#9db0a8` | Secondary text |
| `--border` | `#dde5e1` | `#2a3833` | Hairlines |
| `--brand` | `#0f9d6b` | `#34c38f` | Primary buttons, links, active states |
| `--brand-ink` | `#ffffff` | `#062118` | Text on brand |
| `--brand-soft` | `#e3f5ee` | `#173329` | Tints, chips, hovers |
| `--good` / `--warn` / `--bad` | `#0f9d6b` / `#b7791f` / `#c53030` | `#34c38f` / `#e0a84a` / `#f07171` | Score tones, form errors |
| `--radius` | `18px` | — | Cards (buttons 12–16px; pills 999px; sheets 24px top) |
| `--shadow` / `--shadow-lg` | soft two-layer | deeper | Cards / sheets and toasts |
| `--glass` | `rgb(255 255 255 / .72)` | `rgb(22 32 29 / .72)` | Frosted header (with `backdrop-filter`) |
| `--ease-spring` | `cubic-bezier(.34,1.56,.64,1)` | — | Every pop, press and rise |
| `--max` | `1080px` | — | Content width |

**Theme colour (manifest and meta):** `#0f9d6b` in light, `#0e1513` in dark.

**Gradients:**
- Brand: `135deg, #0f9d6b → #0b5f73`, used on share cards and preview images.
- Logo: `#13b47c → #0a7c54`.
- Heading accent: `.grad`, on text.

## 3. Typography

- **Family:** the system stack: `-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", sans-serif`. Share images add `"Noto Sans Bengali"`. There are no web-font downloads, which keeps the app fast on 4G.
- **Scale:**
  - h1: `clamp(1.75rem, 4vw, 2.5rem)`, weight 800, `-0.025em` tracking.
  - Lead text: 1.1rem, muted.
  - Body: 1rem.
  - Small: 0.875rem.
  - Chips: 0.72–0.8rem.
- **Indic scripts:** `:lang(hi) body { line-height: 1.6 }`. Keep the same for Bengali, Tamil and others. Never set a fixed height on text containers, because Hindi and Bengali run 10–25% longer.
- **Numbers** are big and bold on rings, cards and badges (800 weight), because numbers carry the progress.
- **Images (previews and share cards):** **Inter** 400 / 600 / 800, bundled in `assets/fonts` (SIL Open Font License) and loaded only by the image renderer, so the app itself still downloads no web fonts.
- **Units next to counts:** show the real-world unit beside any tap-count ("3 of 8 glasses · 750 ml / 2 L"), never the count alone.

## 4. Iconography

- **Icon3D** (`components/Icon3D.tsx`): 42 glossy vector icons. Health: water, steps, flame, moon, apple, dumbbell, heart, leaf, pill, sun, eye, scale, yoga, salt, nosugar, drop, gauge, play, bowl, baby. Rewards: trophy, medal, medalplain, star, coin, shield, crown, sparkle, target, calendar, bell, family. **Account and settings (new, domain-neutral):** globe (language), phone (mobile), chat (WhatsApp), mail (email), pin (location), lock (privacy), share, user (profile), gear (settings), download (data export).
  - Each is also served as a plain SVG file at `/i3d/<name>` (static, cached for a year), so canvases, previews and other apps can use it. `ICON_NAMES` lists them all.
  - Each is a gradient body, a soft shadow and a top highlight, about 1 KB, and sharp at any size.
  - For a new field, add 10–20 icons in the same recipe (two-stop gradient + white detail stroke).
  - Domain-neutral icons to keep: trophy, medal, star, coin, shield, crown, bell, sparkle, calendar, target, flame, family.
- **Line icons** (tab bar, header share, buttons): 24px grid, 1.8–2px stroke, round caps and joins, `currentColor`.
- **Share target icons** (`LinkShare.tsx` → `TargetIcon`): a brand-coloured circle with a white glyph for WhatsApp, Telegram, Facebook, X, LinkedIn, Email, SMS and Copy.
- **Social profile marks** (`SettingsApp.tsx` → `SocialGlyph`): Instagram, Facebook, X, YouTube and LinkedIn in their own colours, only next to the field for that network.
- **Rule: an icon with every section and field.** Settings sections, contact fields, location rows, shortcut chips and list links each start with an Icon3D, so people find things by picture before reading (most users skim, many read Hindi or Bengali more slowly than icons).

## 4a. Social preview and share-card design system

Every link and image that leaves the app uses one design (`lib/og.tsx`, `lib/share.ts`), so a feed full of Fitly links looks professional and still varied.

**Link previews (1200×630, `ogImage(card)`):**
- Background: deep brand gradient `#04140f → #082a22 → #0b3442`, two soft radial glows (accent colour top right, brand green bottom left), and an 8 px accent bar along the top.
- Top left: logo, word mark, and a **chip** in the accent gradient naming the kind of page (FREE CALCULATOR, RICE · VEG, HEALTH STREAK).
- Left column: big title (Inter 800, 54–76 px by length; hyphenated words never break), subtitle (28 px, clipped at a word), up to four **fact pills** ("4 g protein").
- Right: a **glass tile** (white 14% → 4% gradient, 1 px border, 44 px radius, deep shadow) with the 3D icon and the key number in the accent colour ("195 · kcal per katori", "12 · days in a row", "1 min · read").
- Footer: site address in the accent colour · "Free · No sign-up · English, Hindi, Bengali".
- **Accent per page type:** app and home green, tools blue, food orange, blog purple, rewards and levels gold, about rose; achievements by kind (streak orange, level gold, perfect day green, weekly blue, badge gold).
- Latin only (the bundled font). Text in other scripts is dropped from images rather than shown as boxes; keep previews in English and the page itself translated.

**Achievement share card (1080×1350, 4:5, drawn on the phone):**
- Same background, glows and accent bar; logo and word mark top left, kind chip top right.
- Glass card with the 3D icon (from `/i3d/<name>`), the number in an accent gradient (190 px), its unit ("days in a row"), the title (62 px, up to 3 lines) and subtitle.
- Footer: the person's first name, the date in their language, the tagline, the site address, and a **QR code** on a white rounded tile with "Scan to join free".
- 4:5 fits Instagram feed, WhatsApp Status and Facebook without cropping the content. The preview in the share sheet uses the same aspect.

**For a new app:** change the gradient stops, the accent map and the chips; keep the layout, sizes and rules.

## 5. Components

| Component | Class or file | Notes |
|---|---|---|
| Button | `.btn`, `.btn-lg`, `.btn.secondary`, `.btn.ghost`, `.btn-ghost`, `.btn-sm`, `.btn-whatsapp` | Press shrinks to 0.96; disabled at 0.5 opacity. Touch target ≥ 44px. |
| Link button | `.link-button` | Text-style action inside cards |
| Card | `.card`, `.card-icon`, `.feature` | 18px radius, 1px border, soft shadow |
| Pill and chip | `.pill`, `.chip-stat` | Status and counters (streak 🔥, XP coin) |
| Progress rings | `components/app/Rings.tsx` | Three nested rings (Apple-style) for the day |
| Badge tile | `.badge`, `.badge-grid` | Earned in colour, locked faded with a progress bar |
| Bottom sheet | `.sheet`, `.sheet-backdrop`, `.sheet-grip` | **Render through a portal on `<body>`** (see 04). Focus trap, Escape, scroll lock. |
| Toast | `.fx-toast` (+ `.fx-toast-logo`) | Bottom, above the tab bar, springs in |
| Celebration | `Celebrations.tsx` | Confetti, "+15 XP" chips, level-up card with a wobbling medal |
| Banner | `.pwa-banner` | Install, update and offline |
| Engage card | `.engage-card` | "Turn on reminders" and "Add your state" prompts on Today |
| Level picker | `.level-pick` | Radio cards (Light / Balanced / Coach) |
| Tab bar | `components/app/TabBar.tsx` | 5 tabs, safe-area aware |
| Skeleton | `.skeleton` | Shimmer while loading |
| Mascot bubble | `Mascot.tsx` + CoachBubble | Daily tip with a mood |
| QR code | `QrCode` in `LinkShare.tsx` | Loaded on demand, logo in the centre, high error correction |

## 6. Motion and feedback

- Spring easing for pops; 0.2–0.55s durations.
- **Haptics** (`haptic()`) on ticks and level-ups where supported.
- Confetti only for real wins: perfect day, level up, joined a family.
- `prefers-reduced-motion: reduce` turns all animation off.
- Optimistic UI: a tick shows at once, and sync follows quietly.

## 7. Layout and responsiveness

- Mobile first: 16px side padding and a sticky glass header.
- The tab bar shows below 760px; the nav moves into the header above 760px.
- Safe areas: `env(safe-area-inset-*)` on the header, tab bar, sheets and toasts.
- There must be no horizontal scroll at 360px. Every release is checked on a Pixel 7-sized screen in English and Bengali.
- The homepage QR code hides on phones (a phone can't scan itself).

## 8. Accessibility (minimum bar)

- Colour contrast ≥ 4.5:1 for text (the brand green on white passes at 600 weight and above).
- Every icon-only button has an `aria-label` (Share, Close, language buttons).
- Dialogs use `role="dialog"`, `aria-modal`, a labelled title, focus moved in, Tab trapped, focus restored on close, and Escape to close.
- Live regions for toasts, the "Copied!" state and the sync status.
- Visible `:focus-visible` outlines (3px brand).
- `lang` is set on `<html>` and on language buttons, so screen readers pronounce Hindi and Bengali correctly.

## 9. Notification design (all platforms)

| Part | Value |
|---|---|
| Title | Short and branded: "Fitly reminder", translated |
| Body | Live and personal, under ~90 characters, one emoji at most |
| `icon` | Full-colour app icon (192px) |
| `badge` | White mark on transparent (96px) |
| `actions` | Up to 2: "+1 glass 💧", "Log it ✅" |
| `tag` | Reminder id, so a newer one replaces an older one |
| `data.url` | The page to open on tap |

## 10. Re-skin recipe for a new brand (30 minutes)

1. Pick a **name** and a **brand colour** with 4.5:1 contrast on white. Pick a dark-mode partner about 25% lighter.
2. Replace the tokens in `:root` and in the dark block. Leave every component alone.
3. Draw the **logo mark**: rounded square, a gradient of the brand colour, the initial in white, plus one domain symbol. Export the sizes listed in section 1, including the white badge (render the mark white on transparent).
4. Update `src/lib/brand.ts` (name, icon paths, `LOGO_SVG_URI`) and `src/lib/site.ts` (name, tagline).
5. Update the manifest name, short name, theme and background colour, and shortcuts.
6. Make 10–20 domain icons in the Icon3D recipe, and give the mascot a new name and look.
7. Write the tagline and 20 voice samples (reminders, toasts, empty states) in each language.
8. Check every place in the brand checklist in section 1.

## 11. Design upgrades to consider next (also in 06)

- **Brand:** a custom display font for the word mark only (subset, about 15 KB), so the logo text matches everywhere.
- **Brand:** a proper illustrated mascot set (8 moods), Lottie or CSS animated.
- **UI:** a dark-mode share card variant, and seasonal themes (Diwali, Pujo, Holi accents) that turn on automatically by date and region.
- **UI:** a dynamic home-screen widget (Android, through a TWA) showing today's rings and streak.
- **UI:** Material You style colour from the user's wallpaper (Android 12+), kept within the brand range.
- **UX:** native-feeling page transitions with the View Transitions API.
- **Accessibility:** a larger-text mode and simplified "Grandparent mode" (fewer tasks, bigger buttons, voice reminders).
