# 25 · Browser extensions (Chrome, Edge, Firefox)

The Fitly extension puts the family's daily checklist in the browser toolbar. You can tick tasks and count water and fruit for anyone in the family. The badge shows how many tasks you have left today. Every change syncs with the Fitly app on phones.

## How it works

- **Sign-in:** it uses the browser's own Fitly sign-in (the website's session cookie). There is no separate login, password or token. If you are signed out of Fitly in that browser, it asks you to sign in on the website.
- **Sync:** it reads and writes the same cloud copy as the phones (`/api/sync`). Each change carries the app's change stamps, so the server's merge keeps the newest tick from any device. A change made offline is kept and sent first next time.
- **Shared code:** the checklist, targets (including the interim baby and pregnancy rules), merge stamps and Hindi/Bengali text are bundled from `src/lib`, so it always matches the app.
- **Badge:** refreshed every 30 minutes (every 5 with reminders on), at browser start, and after every change.
- **Reminders (optional):** "Reminders on this computer" in the popup, off by default. It shows the family's reminder list as desktop notifications, with the same texts as the app, checked once a minute from the saved copy. While it is on, that copy is fetched again every 5 minutes, so a reminder added on the website or a phone can be up to about 6 minutes late if it is due almost at once. Clicking one opens that Fitly page. Tell people to switch off web reminders for this browser on the website if they turn it on, or they get both.
- **Server change:** writes from extension origins (`chrome-extension://`, `moz-extension://`) are now accepted on `/api/sync` only (`src/proxy.ts`). Every other write still refuses them, and websites stay blocked.
- **Addresses:** fitly.anupammondal.in and fitly-virid-phi.vercel.app. If the domain changes, update `SITES` in `extension/src/api.ts` and `extension/build.mjs`, bump `VERSION`, rebuild and upload again.

| | |
|---|---|
| Source | `extension/src/` (popup, background, sync), `extension/static/` (HTML, CSS, icons) |
| Build | `npm run ext` (also part of `npm run check`) |
| Packages | `extension/packages/fitly-chrome-edge-1.0.0.zip` (Chrome and Edge), `fitly-firefox-1.0.0.zip` |
| Store images | `docs/extension-assets/`: `store-1-en.png`, `store-2-hi.png` (1280×800), `promo-440x280.png` |
| Permissions | `storage` (offline copy, chosen person, language), `alarms` (badge refresh and the reminder check), `notifications` (optional reminders), the two Fitly addresses |

**Tested here:**
- `extension/e2e.mjs`: the packaged extension against this website code, with a made-up family (sign-in and database replaced). Ticks both ways, water +, reminders, Hindi. Setup is at the top of the file.
- Chromium with the real extension loaded and Fitly's answers faked: signed out, signed in, tick and untick, water +, offline tick sent later, badge, Hindi, switching person.
- Firefox package: Mozilla's `web-ext lint` gives 0 errors and 0 warnings.
- Accessibility: the axe check (WCAG 2.1 A/AA plus best practice) finds no problems on the sign-in and checklist screens, in light and dark mode. Every control can be reached with the keyboard; buttons name their task for screen readers.
- Server: extension origins reach sync; a website origin and other endpoints are refused.

**Not tested yet:**
- A real signed-in session. Please load it once and check the first sync before submitting (steps below).
- Firefox itself, which isn't installed here.

## Try it before submitting (5 minutes)

1. Sign in to Fitly at fitly.anupammondal.in in Chrome or Edge.
2. Unzip `fitly-chrome-edge-1.0.0.zip`.
3. Open `chrome://extensions` (Edge: `edge://extensions`), turn on Developer mode, choose **Load unpacked** and pick the unzipped folder.
4. Click the puzzle icon, pin Fitly, and open it. Your family should appear.
5. Tick a task, then open the app on your phone and tap Sync now: the tick should be there.
6. Firefox: open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and pick `manifest.json` inside the unzipped Firefox package. Firefox 140 or later is needed.

## Publishing

| Store | Account | Cost | Upload | Review |
|---|---|---|---|---|
| Chrome Web Store | chrome.google.com/webstore/devconsole, Google account | US$5 once | `fitly-chrome-edge-1.0.0.zip` | Usually 1–3 days; health data can take longer |
| Microsoft Edge Add-ons | partner.microsoft.com/dashboard/microsoftedge, Microsoft account | Free | the same zip | Up to 7 working days |
| Firefox Add-ons (AMO) | addons.mozilla.org/developers, Firefox account | Free | `fitly-firefox-1.0.0.zip`, plus the source zip `npm run ext` makes (the code is minified) | Usually 1–5 days |

### Store text (all three)

- **Name:** Fitly – family health checklist
- **Short description (132 characters max):** Tick your family's daily Fitly checklist from the toolbar: water, steps, meals, sleep and medicines. Syncs with your Fitly account.
- **Description:**

  > Fitly helps Indian families build healthy daily habits together. This extension puts your family's Fitly checklist one click away.
  >
  > • See today's tasks for everyone in the family: water, steps or play, fruit and vegetables, protein, sleep, medicines and more
  > • Tick a task or add a glass of water in one click
  > • The toolbar badge shows how many tasks you have left today
  > • Optional desktop reminders for water, meals and medicines
  > • Syncs with the Fitly app on your phone; works offline and catches up later
  > • English, हिन्दी and বাংলা
  >
  > You need a free Fitly account: sign in at fitly.anupammondal.in with Google, then open the extension. It uses that sign-in, so there is no separate password.
  >
  > Fitly gives general guidance, not medical advice. Always follow your doctor.

- **Category:** Chrome: Lifestyle → Well-being. Edge and Firefox: the closest health or lifestyle category offered.
- **Language:** English (add Hindi and Bengali listings later if wanted).
- **Website:** https://fitly.anupammondal.in
- **Support:** https://fitly.anupammondal.in/help
- **Privacy policy:** https://fitly.anupammondal.in/privacy#extension

### Privacy answers (Chrome "Privacy practices" tab; Edge asks the same)

- **Single purpose:** Show and update the user's Fitly family checklist from the toolbar, synced with their Fitly account.
- **Why each permission is needed:**
  - `storage`: keeps a copy of the family checklist so the popup opens fast and works offline, plus the chosen person and language.
  - `alarms`: refreshes the toolbar badge (tasks left today) every 30 minutes, and checks once a minute whether a reminder is due.
  - `notifications`: shows the family's own reminders (for example medicine times) on the desktop, only if the user switches this on in the popup.
  - Host permissions for the two Fitly addresses: the only servers it talks to, for sign-in status and sync.
- **Remote code:** No. All code is in the package.
- **Data collected:** Health information (the daily checklist and targets), and personally identifiable information (the account's name and email, and family members' names). It is sent only to Fitly's own servers, to provide the feature.
- **Certifications:** tick all three. The data is not sold or transferred to third parties; it is not used for anything unrelated to the single purpose; it is not used to decide creditworthiness or for lending.
- **Firefox:** the manifest already declares `healthInfo` and `personallyIdentifyingInfo` as required data collection, so Firefox shows this at install.

### Firefox reviewer notes (paste in "Notes to reviewer")

> Built with esbuild from TypeScript. To rebuild: Node 22, `npm ci`, `npm run ext`; the output is in `extension/dist/firefox`. The extension needs a Fitly account (sign in with Google at fitly.anupammondal.in). Without one, the popup shows the sign-in screen. It talks only to fitly.anupammondal.in and fitly-virid-phi.vercel.app.

## What you need to do

1. Load the extension once with your own sign-in and check the first sync (steps above).
2. Create the three developer accounts (Chrome has a US$5 fee).
3. Upload the packages with the text, images and privacy answers above.
4. When the stores approve, tell me the store links. I'll add an "Get the browser extension" section to the Install page.
