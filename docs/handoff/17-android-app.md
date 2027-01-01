# 17 · Android app with Health Connect step sync

The Fitly Android app is a thin native shell around the website. It opens Fitly full screen as a
**Trusted Web Activity** (TWA) and adds one native ability the web cannot have: reading the day's
step totals from **Health Connect**. The code is in `android/`.

## Why this shape

| Option | Verdict |
|---|---|
| Google Fit REST API | Closed to new apps and being shut down; not an option. |
| Native rewrite | Two codebases for every feature. Rejected. |
| Capacitor / WebView app | Works, but a WebView loses Chrome's web push, passkeys and sign-in cookies. |
| **TWA + small Health Connect bridge** | One codebase (the website), real Chrome, web push works, and Health Connect covers the phone's own counter plus Mi, Noise, boAt, Samsung and Fitbit watches. **Chosen.** |

## How steps get from Health Connect into Fitly

```
Launcher icon / "Sync now" link (fitly-health://sync?to=/current/page)
        │
MainActivity (invisible)
  0. Icon tapped while Fitly is already open (not task root, no link) → just finish: the page
     shows as it was, nothing half typed is lost. Steps are read on a fresh open or Sync now.
  1. Health Connect available?        no  → #hc=unavailable / #hc=update
  2. READ_STEPS granted?               no  → ask once (first open, or "Allow steps"), else #hc=denied
  3. aggregateGroupByPeriod(steps, last 7 days, 1-day slices); every day sent, 0 when empty
     Health Connect failure → #hc=error ("Try again"); SecurityException → #hc=denied
        │
WebLauncherActivity (TWA)  →  https://<host><to or /today?source=android>#hc=ok&d=2026-12-16.8120~2026-12-17.6234
        │
HealthBridge (src/components/app/HealthBridge.tsx, in the root layout)
  parse + validate (src/lib/phoneSteps.ts) → save last hand-off (localStorage fitly:phone-steps)
  → setPhoneSteps() for each day on this phone's own person (useMe) → tick the steps task
  → remove the fragment from the URL, toast "Steps updated from Health Connect"
```

* The data travels in the **URL fragment**, which browsers do not send in the request, so step
  counts do not appear in any server log on the way in. They are then part of the family diary:
  stored on the phone, and backed up and shared with the family through `/api/sync` once the person
  signs in, as the privacy policy says (`/privacy#health-connect`). Validation drops malformed parts, future days, days older than
  31 days and values over 100,000.
* **No background reads.** Steps are read when the app is opened or Sync now is tapped. Health
  Connect needs an extra permission for background reads, and a web page cannot receive data while
  closed anyway.
* Signed-in families then sync the steps through the normal cloud merge (`/api/sync`).

## Data rules

* A phone reading is a `StepEntry` with `src: "phone"`. `setPhoneSteps` marks the previous phone
  entry for that day `gone` and adds the new one, so the newest reading wins across phones, and the
  same total twice is a no-op.
* `daySteps` → `total = max(phone, byHand)` where `byHand` = typed/quick-add/commute entries +
  steps from logged walks and runs. Phone counters already include walks, so adding would double
  count; the larger figure covers days the phone was left at home.
* "Set total" now sets the by-hand part (`x − byHand`), leaving the phone figure alone.
* Undo never removes a phone reading.

## Steps card states (StepsCard → PhoneRow)

Shown only for this phone's own person, and only inside the app or when a phone reading exists.

| State | Shows |
|---|---|
| ok | "6,234 steps from your phone (Health Connect) · synced 2:00 PM · 🔄 Sync now" |
| denied | "Let Fitly read your steps…" + **Allow steps** (`fitly-health://connect`) |
| update | "Get Health Connect from the Play Store…" + **Get Health Connect**. On Android 9–13 the SDK reports "update required" also when it is not installed yet. |
| unavailable | "This phone can't share steps with Fitly (needs Android 9 or newer)…", no button (Android 8, or a profile that cannot run Health Connect) |
| error | "Couldn't read steps from Health Connect just now." + **Try again** (in the app) |

After two refusals Android stops showing the permission dialog, so the second "Allow steps" opens
Health Connect's own settings screen instead; coming back from it re-checks the permission and
reads the steps. The app links carry `?to=<path>` (same-site paths only) so the person lands on
the page they tapped from. "In the app" is remembered per tab session (`sessionStorage`), so the
site opened later in a normal Chrome tab does not show Sync now.

### App behaviour notes

* **Release builds must keep androidbrowserhelper's class names** (`proguard-rules.pro`) and the
  manifest must declare `ManageDataLauncherActivity` and `WebViewFallbackActivity`. LauncherActivity
  enables ManageDataLauncherActivity by name on every launch; v1.1.0 shipped with it renamed by R8
  and crashed on start ("Component class j2.e does not exist"). Found on an emulator; v1.1.1 fixes it.

* **v1.2.0 (1 Jan 2027, versionCode 4) opens fitly.anupammondal.in** instead of fitly-virid-phi.vercel.app.
  The phone keeps app data per web address, so after updating, people sign in with Google again and
  their family comes back from the cloud copy. Older versions still open the old address, which now forwards
  to the new one and carries the saved data with it (with a browser bar, since the old app only trusts
  the old address); updating to v1.2.0 removes the bar.

* The permission dialog and the settings screen survive a rotation or process death: a `waiting`
  flag in the saved state stops the flow starting twice, and the result is delivered as usual.
* The Health Connect "why" screen (RationaleActivity) opens the privacy page in a Custom Tab of a
  named browser (or the app's TWA if none), never a plain https VIEW: the app's verified link
  filter would catch that and lose the `#health-connect` anchor.

## Android project

| Item | Value |
|---|---|
| Package | `app.fitly.android` |
| Site | `fitlyHost` in `android/gradle.properties` (now `fitly.anupammondal.in`, from v1.2.0) |
| SDK | minSdk 26 (Android 8), target/compile 36 |
| Libraries | androidbrowserhelper 2.8.0, health connect-client 1.1.0, AGP 8.13.2, Kotlin 2.3.21, Gradle 8.14.3 |
| Permissions | INTERNET, POST_NOTIFICATIONS, `health.READ_STEPS` only |
| Size | about 0.8 MB release APK, 1.5 MB AAB |

Files: `MainActivity.kt` (bridge), `HealthSteps.kt` (read + hand-off format, unit tested),
`WebLauncherActivity.kt` (TWA), `RationaleActivity.kt` (Health Connect "why" screen → `/privacy#health-connect`).
Web push from the site shows as app notifications through androidbrowserhelper's `DelegationService`.

### Full screen (no URL bar): Digital Asset Links

`/.well-known/assetlinks.json` is served by `src/app/api/assetlinks/route.ts` (rewrite in
`next.config.ts`) from the Vercel environment variable `ANDROID_CERT_SHA256` (comma-separated
SHA-256 fingerprints). With Play App Signing, add the **App signing key** fingerprint from Play
Console → Setup → App integrity as a second value. Without a matching fingerprint the app still
works, but shows a thin URL bar.

### Signing

* Release key: `fitly-release.jks`, alias `fitly`, RSA 4096, valid ~27 years. Never commit it
  (`.gitignore` covers `*.jks` and `keystore.properties`). Losing it means sideloaded installs
  cannot update; on Play, use it as the **upload key** so Google can reset it if lost.
* Key history: the first key (SHA-256 `50:54:CA:…:FA:52`, v1.0.0) was lost with a build machine
  on 21 Dec 2026. v1.1.0 onwards is signed with a new key (`99:1C:61:…:1E:EA`); phones with v1.0.0
  must uninstall it once. `ANDROID_CERT_SHA256` lists both so v1.0.0 keeps working meanwhile; drop
  the old one later. Keep the owner's backup of the new key (zip with the .jks and
  keystore.properties) somewhere safe, plus a second copy.
* Local build: put `keystore.properties` (storeFile, storePassword, keyAlias, keyPassword) in `android/`.
* CI (`.github/workflows/android.yml`): add secrets `FITLY_KEYSTORE_B64`, `FITLY_KEYSTORE_PASSWORD`,
  `FITLY_KEY_ALIAS`, `FITLY_KEY_PASSWORD`. Each run tests, lints and uploads the APK + AAB, and
  prints the signing fingerprint in the run summary. versionCode = run number.

### Build locally

```bash
cd android && ./gradlew testDebugUnitTest assembleRelease bundleRelease
```

Needs JDK 17+ and the Android SDK (platform 36). Outputs: `app/build/outputs/apk/release/app-release.apk`,
`app/build/outputs/bundle/release/app-release.aab`.

## Play Store checklist for Health Connect

1. Privacy policy section on Health Connect: done (`/privacy#health-connect`).
2. Play Console → App content → **Health apps** declaration, and the **Health Connect** permissions
   form: declare READ_STEPS, purpose "show daily steps, distance and step goal".
3. Data safety: Health and fitness → Fitness info, collected (kept on the phone; stored on Fitly's
   server only after sign-in), not shared with third parties, optional, encrypted in transit,
   deletable (Settings → Delete account).
4. Store listing, screenshots and a short video of the permission flow (Google asks for it).

## Tests

* Web: `src/lib/phoneSteps.test.ts` (parse, validate, strip), `src/lib/daylog.test.ts` (phone
  replace, max rule). Browser check: hand-off writes only to "me", URL fragment removed,
  hashchange re-sync, denied state, axe clean.
* Android: `HealthStepsTest` (hand-off format, capping, 7 days with zeros); `lintRelease` 0 errors.
* Not yet done: a run on a real phone with Health Connect (no emulator in the build machine).

## Later

* Sleep sessions from Health Connect (`READ_SLEEP`) into the sleep score.
* A home-screen widget (rings + streak).
* iOS: the same hand-off from a HealthKit wrapper.
