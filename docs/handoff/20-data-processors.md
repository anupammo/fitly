# 20 · Third parties that handle Fitly data

Who receives what, why, and which terms to save. Under the DPDP Act Fitly is the **data fiduciary** and each service below is a **data processor**: keep a copy of each one's data processing terms (download the PDF, date it, keep it with the company papers) and re-check once a year or when a service is added.

Links were correct in December 2026. Open each one, confirm it is the current version, and save it.

| Service | What it does for Fitly | Data it receives | Where | Terms to save | Saved? |
|---|---|---|---|---|---|
| **Vercel** | Hosting, server code, anonymous page counts (Web Analytics) | Every request: IP address, browser, page address. Server code handles the family copy during sync. Analytics: page path without query strings, country, device type, no cookies | Edge worldwide; functions in Singapore (sin1) | Data Processing Addendum: vercel.com/legal/dpa · Privacy: vercel.com/legal/privacy-policy | ☐ |
| **Neon** | Postgres database and sign-in (Neon Auth) | Family health copy (JSON), daily snapshots, report photos, sign-in account (name, email, Google profile picture), settings, push subscriptions, feedback | Singapore (aws-ap-southeast-1) | DPA: neon.com/dpa · Privacy: neon.com/privacy-policy | ☐ |
| **Google** (sign-in) | "Continue with Google" | Google shares name, email and profile picture with Fitly when the user agrees | Global | Google API Services User Data Policy; Google Cloud Data Processing Addendum: cloud.google.com/terms/data-processing-addendum (once the own OAuth app is set up) | ☐ |
| **Push services**: Google FCM (Chrome, Android), Apple (Safari, iPhone), Mozilla (Firefox) | Deliver reminders to phones | Encrypted notification text and a device address. Reminder text says things like "Time for water", never a diagnosis | Global | Covered by each browser maker's terms; no separate contract possible. Mention in privacy policy (done) | n/a |
| **Twilio Verify** (when keys are added) | One-time codes for mobile and WhatsApp verification | Phone number, code delivery logs | USA / global | Data Protection Addendum: twilio.com/en-us/legal/data-protection-addendum | ☐ |
| **India Post PIN API** (api.postalpincode.in) | Fill city and state from a PIN code | The PIN code typed, from the user's browser | India | Public government API, no contract. Listed in privacy policy | n/a |
| **BigDataCloud** (api.bigdatacloud.net) | Turn "use my location" into city and state | Rough coordinates, from the user's browser, only when tapped | Global | Terms: bigdatacloud.com/terms-and-conditions; free client-side API, no DPA | ☐ read |
| **GitHub** | Source code | No user data | USA | None needed | n/a |
| **Google Play** (when published) | App distribution | Play's own install and crash data under Google's terms | Global | Play Developer Distribution Agreement (accepted at sign-up) | ☐ |

## Rules to keep

1. No new service that receives user data goes live until it is in this table, the privacy page lists it, and its terms are saved.
2. Prefer services that let us pick an Indian or Singapore region.
3. Never send health data to analytics, crash or marketing tools. Analytics (Vercel) gets page paths only; crash reports go to our own database.
4. If a processor reports a breach that touches Fitly data, follow `18-incident-playbook.md` (notify the Data Protection Board and affected users).
