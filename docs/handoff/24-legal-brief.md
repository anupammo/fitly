# 24 · Brief for the lawyer

For a lawyer reviewing Fitly's privacy policy (`/privacy`) and terms (`/terms`) before public launch. It states the facts about the product and lists the questions we need answered. Please answer the questions and mark up the two pages; we will make the changes.

## 1. The product in brief

- **Fitly** is a free health and fitness app for Indian families: a daily checklist (water, meals, steps, sleep, medicines), reminders, trends, a health file with an emergency card, children's vaccine dates and growth charts, period tracking, a blood donation board, and private links to show a doctor a summary.
- It runs as a website and an Android app (a wrapper around the same website). Languages: English, Hindi, Bengali.
- **No ads, no payments, no selling of data.** The operator is an individual (Anupam Mondal), not a company yet.
- Live at fitly.anupammondal.in. Planned launch: early 2027, after a beta with 20–50 families.

## 2. Whose data, and how it is entered

- **One person sets up the family on their phone** and enters profiles for themselves and others: spouse, parents, children. Each profile can hold age, sex, height, weight, diet, health conditions (diabetes, BP, thyroid, PCOS, heart, pregnancy), medicines, blood group, allergies, emergency contacts, check-up and diagnosis history, report photos, periods, sleep, steps and meals.
- When a profile is created the user ticks "I agree to store this health data" (recorded with a timestamp). For a child or teen they also confirm they are the parent or guardian.
- **Other adults in the family are not asked themselves.** They can join with an invite link and sign in, and then see and edit the same family.
- Data stays only on the phone unless someone signs in with Google. Then a copy of the whole family is kept on our servers and synced between family members' phones.

## 3. What is stored where

| Data | Where | Kept for |
|---|---|---|
| The whole family's health data (one JSON copy per family), plus a daily backup copy | Neon Postgres, Singapore | While the account exists. Meal and activity details are trimmed after 45 days. Deleted at once on account deletion; database backups roll off within 7 days |
| Sign-in account: name, email, Google profile picture | Neon Auth, Singapore | While the account exists |
| Report photos | Same database | Until deleted by the user or with the account |
| Optional contact details: mobile, WhatsApp, social profiles (for the donation board) | Same database | Until removed (Settings has a one-tap remove) |
| Blood donation board: city, blood group and a way to contact the donor (only if the user opts in) | Same database | Until the user leaves the board |
| Private doctor links: a read-only summary for 1, 7 or 30 days | Same database | Link expires; rows deleted 30 days later |
| Problem reports and crash notes (no health data) | Same database | 30 days |
| Anonymous page counts and warning totals (no user identity) | Vercel Analytics; our database | Aggregate only |

Full list of outside services and what each receives: `20-data-processors.md` (Vercel, USA company, servers in Singapore; Neon, Singapore; Google sign-in; browser push services; later Twilio for phone verification).

## 4. Questions

### Digital Personal Data Protection Act 2023 and Rules
1. **Consent for other family members.** One adult enters health data about other adults (spouse, elderly parents). Is the entering user's consent enough, or must each adult consent themselves? If the latter, what is a workable way in a family app (for example, a confirmation the first time that person opens the app, or a statement by the user that they have the person's permission)?
2. **Children.** Profiles for children are added by a parent with a "I am the parent or guardian" checkbox. Is this "verifiable consent" of a parent under the Act and Rules, or is more needed? Children never sign in. Are any of our features restricted for children (we have no ads, tracking or profiling)?
3. **Notice.** Does the privacy page meet the notice requirements (itemised data, purpose, how to withdraw consent, how to complain to the Board)? Must the notice also be offered in Hindi and Bengali, given the app is used in those languages?
4. **Cross-border.** Data is stored in Singapore and processed by US companies. Any restriction or extra step needed?
5. **Breach notice.** Our playbook (`18-incident-playbook.md`) says we tell affected users and the Data Protection Board. Please confirm the required timeline and content.
6. **Grievance officer.** We name the operator, reachable through the in-app Help form, reply within 7 days and resolve within 30. Is that compliant, and do we need a published email address and postal address?
7. **Retention and erasure.** Are the periods in the table above acceptable? Is deleting at once with backups expiring within 7 days enough?
8. Are we likely to be a **Significant Data Fiduciary** at some scale (health data of many people)? What would that require (DPO, audits, impact assessments)?

### Health-related regulation
9. **Medical device.** Fitly shows calculator results (BMI, calories), warnings when someone falls behind on water or medicines, and "lifestyle risk signals" (for example "your BMI is in the overweight range for Indians"), always labelled as not a diagnosis. Could any feature be treated as software that is a medical device under CDSCO rules? Where is the line we must not cross?
10. **Doctor links.** A family can send a read-only summary to a doctor. Does this touch the Telemedicine Practice Guidelines or any record-keeping duty for us or the doctor?
11. **Blood and organ donation.** The board connects voluntary blood donors with people who need blood; no money changes hands and we say so. For organs we only link to the official NOTTO pledge site. Any rules on facilitating donor contact, or wording we must include?
12. **Health claims.** Our store text and site say the app "helps you keep track". Any limits on wording under advertising rules (ASCI) or the Drugs and Magic Remedies Act that we should follow?

### Platform and liability
13. **Intermediary.** The donation board shows user-entered contact details to other users. Does this make Fitly an intermediary under the IT Act with due-diligence duties (grievance timelines, takedown)? What should the terms say?
14. **Terms.** Are the disclaimer of medical advice, the limitation of liability and the 18+ rule (children only through a parent) enforceable as written? Anything missing for an individual operator, such as a liability cap or a jurisdiction clause?
15. **Operating as an individual.** Should Fitly be run through a company (LLP or private limited) before launch to limit personal liability? Anything in the documents that changes if it is?
16. **Google Play.** Play requires a Health apps declaration and a data safety form (drafts in `19-play-store-listing.md`). Please check they match the privacy policy.

## 5. What we need back

- Answers to the 16 questions, with any must-do items marked.
- Marked-up text of `/privacy` and `/terms` (copy from the live pages, or the source files `src/app/privacy/page.tsx` and `src/app/terms/page.tsx`).
- Any extra in-app consent or notice wording, in English. We will translate it into Hindi and Bengali and can send the translations for a check.
