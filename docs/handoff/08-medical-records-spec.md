# 08 · Feature spec: family medical records

> **Status:** phase 1 partly built (Dec 2026): emergency card, history, check-ups, readings and lifestyle risks at `/health` (see 01 §4). Also built: children's vaccine schedule, A4 doctor summary, PIN lock. Still to do: documents and report photos, private doctor links, push reminders for vaccines (T−7, T−1).
> **Owner:** Fitly product.
> **Reusable as:** the **Records vault** pattern (§12), for certificates, policies, vehicle papers, travel documents and birth charts in sister apps.

## 1. Why

Indian families keep medical history in paper files, WhatsApp photos and memory. At a new doctor, in an emergency or during an insurance claim, nobody can find:
- the last HbA1c,
- the allergy to penicillin,
- the child's vaccine dates.

Fitly already knows every family member, so it can become the family's **health file**:
- complete and up to date,
- printable,
- shareable with the right person at the right moment.

## 2. Goals and non-goals

**Goals**
1. A complete medical profile for every member: conditions, medicines, allergies, vaccines, surgeries, family history, vitals, reports and documents.
2. Add or update records in under 30 seconds: photo of a report, a quick form, or a voice note (later).
3. **Share safely**: a private expiring link for a doctor, a WhatsApp or SMS send to a chosen person, a QR code at the clinic, and a printable A4 summary or PDF.
4. An **emergency card** (lock-screen image, wallet card and QR) with only the fields the person picks.
5. Feed the daily loop: medicine times, refills, vaccine due dates, annual check-ups and lab follow-ups become reminders and badges.

**Non-goals**
- Diagnosis or treatment advice. Every screen says "Not medical advice".
- Public posting of medical records. Social cards carry milestones only (§6.5).
- Replacing hospital systems. Linking to ABDM comes in phase 3.

## 3. Who uses it

| Person | Job to be done |
|---|---|
| Family organiser (often a parent) | Keep everyone's file complete; find it in 10 seconds at the clinic |
| Elder with conditions (diabetes, BP, thyroid) | Track readings and medicines; show the doctor the trend |
| Parent of a young child | Vaccination schedule (India's Universal Immunisation Programme, UIP, plus IAP-recommended vaccines), growth chart, illness log |
| Pregnant member | Antenatal visits, scans, reports, due date |
| Doctor (receiver, no account) | Open a link, see a clean summary and the reports, print or save it |

## 4. Record types (per member)

| Section | Fields | FHIR resource (for later interoperability) |
|---|---|---|
| **Basics** | Blood group, height, weight, organ donor (optional), emergency contacts (2), preferred hospital, primary doctor | Patient, RelatedPerson |
| **Allergies** | Substance (drug, food, other), reaction, severity, since | AllergyIntolerance |
| **Conditions** | Name (pick list + free text), since, status (active / resolved), treating doctor | Condition |
| **Medicines** | Name, strength, dose, times, with food?, start and end, prescriber, refill date, stock count | MedicationStatement |
| **Vaccinations** | Vaccine, dose number, date, batch (optional), next due. Child schedule (UIP + IAP), adult (Td, flu, HPV, hepatitis B, COVID) | Immunization |
| **Vitals and labs** | BP, sugar (fasting, PP, random), HbA1c, weight, SpO2, pulse, TSH, cholesterol panel, haemoglobin, creatinine, vitamin D and B12, plus custom. Each with value, unit, date and reference range. | Observation |
| **Visits** | Date, doctor, hospital, reason, diagnosis notes, next visit | Encounter |
| **Procedures and surgeries** | Name, date, hospital, notes | Procedure |
| **Family history** | Relative, condition (diabetes, heart, cancer, thyroid, BP) | FamilyMemberHistory |
| **Pregnancy** (if relevant) | LMP, EDD, visits, scans, supplements | Observation, Encounter |
| **Child growth** | Height, weight, head circumference with WHO percentiles | Observation |
| **Documents** | Photo or PDF of prescriptions, lab reports, scans, discharge summaries, insurance cards. Each has a type, date and a link to a visit. | DocumentReference |
| **Insurance** | Insurer, policy number (masked), validity, TPA helpline, card image | Coverage |

## 5. Screens

1. **Health file (per member):** a summary card at the top (blood group, allergies, active conditions, current medicines), then sections, then a timeline of everything by date.
2. **Add:**
   - a big "+" with quick choices: Report photo, Medicine, Reading, Vaccine, Visit, Document;
   - a 3-field minimum for each;
   - camera-first for documents.
3. **Trends:** charts of BP, sugar, HbA1c and weight with reference bands and the date of each medicine change.
4. **Medicines:** today's doses (tick → XP), refill alerts, and a "pill box" view.
5. **Vaccines:** a schedule with due, overdue and done states. Child schedules are generated from the birth date.
6. **Emergency card:** choose the fields → preview → save as lock-screen wallpaper, print a wallet card, or get a QR.
7. **Share:** pick the member and sections → choose how (§6) → active shares list with **Revoke**.
8. **Print / PDF:** an A4 summary (1–2 pages) plus attached reports, with a QR to the live link (if shared).
9. **Privacy:**
   - app lock (fingerprint or face via passkey, or a PIN) for the records section;
   - consent per member;
   - access log;
   - export everything;
   - delete everything.

## 6. Sharing model (safe by default)

| Tier | What is shared | How | Protection |
|---|---|---|---|
| **6.1 Doctor link** | The chosen member, chosen sections, chosen documents | A link `/r/<token>` sent by WhatsApp, SMS or email, copied, or shown as a QR at the clinic | Random 128-bit token; expires in 24 hours, 7 days or 30 days; optional 4-digit PIN; view-only; revoke at any time; access log (time, approximate device); `noindex`; no preview image with health data |
| **6.2 Family** | The whole file | Already shared through the family group (invite) | Same as the family sync; the owner controls who's in the group |
| **6.3 Printable** | A4 summary and reports | Browser print (print CSS) or a PDF download | Generated on the device; nothing uploaded unless the person shares it |
| **6.4 Emergency card** | Only the fields the person picks (blood group, allergies, conditions, medicines, 2 contacts) | Lock-screen image, wallet card, QR | Minimal by design; no documents |
| **6.5 Social media** | **Milestones only**: "Vaccines up to date ✅", "30 days of BP tracking", "Annual check-up done" | The existing share cards and sheet | **Never** values, diagnoses, documents or medicine names |

**Doctor-link page (`/r/<token>`):**
- Branded header, the member's name and age, then the summary.
- Each section collapsible, documents shown inline.
- "Print" and "Download PDF" buttons.
- The expiry time and the line "Shared by the family through Fitly. Not medical advice."

## 7. Data and storage

- **Structured records:** inside the family document, under `records[memberId]`. They are typed, synced and merged like the rest of the data:
  - entries union by id;
  - the latest `updatedAt` wins per entry;
  - tombstones for deletions.
- **Documents:**
  - Kept in object storage (Vercel Blob or Neon storage bucket), outside the family JSON.
  - **Encrypted on the device** (AES-GCM; key per family, wrapped per account) before upload, so the server stores ciphertext only.
  - Thumbnails are generated on the device.
  - Limit: 10 MB per file, 500 MB per family (free tier).
- **Signed-out users:** documents stay in IndexedDB on the phone. The UI clearly says "only on this phone" and suggests backup.
- **Doctor links:**
  - A `record_shares` table: `token_hash`, `family_id`, `member_id`, `sections jsonb`, `doc_ids`, `pin_hash`, `expires_at`, `revoked_at`, `created_by`, `created_at`.
  - An `record_share_views` table: `token_hash`, `viewed_at`, `ua_class`.
  - The shared snapshot is encrypted with a key carried in the link's `#fragment`, so the server never sees it in plain text (the fragment isn't sent to servers).
- **Retention:** expired shares are purged daily, and views are kept for 90 days.

## 8. Privacy, consent and law (India)

- **DPDP Act 2023:**
  - Explicit consent per purpose ("keep my family's records", "share with doctor").
  - A verifiable guardian for children.
  - Rights to access, correct and erase.
  - Collect the minimum.
  - Report breaches.
- **Consent per member:** an adult member's records should be added by that member, or with their recorded consent, when the family has several accounts.
- **Not medical advice** on every screen. Reference ranges are labelled "typical; your lab's range may differ".
- No ads, no selling of data, and no use of records for AI training.
- App lock on by default for records. Records are hidden from screenshots on Android (TWA, later).
- Insurance numbers and IDs are masked in the UI and in prints unless the person reveals them.
- No health data goes into analytics, URLs (apart from the share token), push payloads or logs.

## 9. Engagement tie-in

- **Reminders (day plan, tier 1):** medicine times, refills (stock ≤ 5 days), vaccine due (T−7, T−1), annual check-up, lab follow-up, next visit.
- **Daily actions:** "Take medicines" becomes per-dose ticks; "Log BP or sugar" appears for people with those conditions.
- **Badges:**
  - Record keeper: a complete basic file.
  - All vaccinated: up to date.
  - Steady readings: 30 days logged.
  - Check-up champion: annual check-up done.
  - Family file complete: everyone's basics filled in.
- **Insights:**
  - "BP average rose 8 points since the medicine change: show your doctor."
  - "HbA1c due: the last test was 4 months ago."

## 10. Phases

| Phase | Scope | Effort |
|---|---|---|
| **1 · Health file (MVP)** | Basics, allergies, conditions, medicines, vaccines (with child UIP schedule), vitals log with trends, visits; emergency card; print-ready A4 summary; milestone share cards; app lock (PIN); medicine and vaccine reminders | 2–3 weeks |
| **2 · Documents and doctor links** | Camera upload with on-device encryption, document gallery, doctor link with expiry, PIN, revoke and access log, PDF with attachments, QR at the clinic | 2–3 weeks |
| **3 · Connected records** | ABHA (Ayushman Bharat Health Account) linking and the ABDM PHR flow (consent-based fetch of hospital and lab records); FHIR export and import; lab-report text reading (OCR) to pre-fill values | 4–8 weeks (needs ABDM sandbox approval) |
| **4 · Smart help** | Plain-language explanation of lab values and a one-page doctor summary, with an AI coach grounded in the file, a strict "not medical advice" guard, and review prompts | 3–4 weeks |

## 11. Acceptance criteria (phase 1)

- [ ] Add a medicine with two daily times in ≤ 30 seconds; reminders arrive with the brand icon; ticking a dose gives XP.
- [ ] A child's vaccine schedule is generated from the birth date, with due and overdue states and reminders 7 days and 1 day before.
- [ ] The BP and sugar trend chart works with 1–365 readings, in light and dark mode, without layout overflow at 360px.
- [ ] The emergency card shows only the selected fields and saves as an image with the logo.
- [ ] The A4 print has no cut-off content in Chrome, Safari and Samsung Internet, in English, Hindi and Bengali.
- [ ] App lock is required to open records after 5 minutes away.
- [ ] Two phones in the same family see the same records after sync; deletions don't come back.
- [ ] No health values appear in URLs, push payloads, analytics or logs (automated test).
- [ ] Unit tests cover the schedule generation, merge rules, reference ranges and share-token expiry.

## 12. Reusable pattern: Records vault (for sister apps)

The same design (structured entries, documents encrypted on the device, expiring view-only links, a printable summary, an emergency or quick card, and milestone-only social cards) fits every field:

| App | Vault contents | Quick card | Who gets an expiring link |
|---|---|---|---|
| Padhly (education) | Mark sheets, certificates, ID cards, fee receipts | Student ID and blood group | School, tutor, admissions |
| Paisly (finance) | Insurance policies, PAN and Aadhaar (masked), tax returns, loan papers, nominee details | Nominee and insurer helplines | CA, family member, bank |
| Drivly (automobile) | RC, insurance, PUC, service history, warranty | Vehicle papers card (for traffic checks) | Buyer (resale), mechanic, insurer |
| Tripsly (travel) | Passport and visa scans, tickets, hotel bookings, travel insurance | Trip card (bookings, emergency numbers) | Co-travellers, embassy, insurer |
| Tarly (astrology) | Birth details, kundli PDFs, past consultations | Birth details card | Astrologer (consent of the person) |
| Real estate | Sale deed, tax receipts, society papers | Property card | Buyer, lawyer, bank |

The platform pieces to build once (🌐) are: encrypted document storage, the share-token service with expiry, PIN, revoke and access log, the print-summary engine, the quick-card generator, and the app-lock (passkey or PIN) wrapper.
