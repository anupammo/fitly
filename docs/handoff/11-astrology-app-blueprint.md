# 11 · Astrology and spirituality app blueprint: "Tarly" (working name)

> **Positioning:** "Your family's daily guidance and rituals." Daily guidance, Panchang, rituals and self-understanding for Indian families, in their own regional calendar and language.
> **Built from:** the Fitly blueprint (02 brand, 03 engagement, 04 platform, 07 starter). This file only describes what is new or different.
> **Status:** planned. The name, colour and repository are still to be confirmed.

## 1. The promise

| Pillar | What the person gets | Daily habit |
|---|---|---|
| **1 · Daily guidance** | A short, positive reading for their sign (moon sign by default for Vedic) with a focus, lucky colour and number, and one helpful action | Read today's guidance (core) |
| **2 · Panchang and rituals** | Accurate Panchang for *their city*: tithi, nakshatra, yoga, karana, sunrise and sunset, rahu kaal, auspicious windows; festivals and vrats in their regional calendar | Japa counter, sandhya or aarti, vrat days |
| **3 · Self and relationships** | Birth chart (kundli), dasha periods, compatibility (gun milan), family charts | Reflection and gratitude note |
| **4 · Inner calm** | Meditation timer, breathing, mantra library with audio, gratitude journal | 5-minute calm |

## 2. Compliance and responsibility (shapes every screen)

| Rule | What it means in the app |
|---|---|
| **Guidance, not guarantees** | All readings are framed as cultural and spiritual guidance ("Today favours…"). No guaranteed outcomes, no "you will". The disclaimer is on every reading. |
| **No fear selling** | No warnings of doom, no "do this remedy or else", no paid remedies tied to negative predictions. Manglik and dosha topics are explained calmly as traditional beliefs, with no pressure. |
| **Health, legal and money topics** | Never predict illness, cures, court cases, or investment outcomes. For those topics, readings point to a doctor, lawyer or registered adviser. Advertising cures through magic remedies is prohibited under the **Drugs and Magic Remedies (Objectionable Advertisements) Act, 1954**. |
| Consumer protection and ASCI | No misleading claims in ads or share cards; paid consultations (phase 4) need clear pricing, refunds and astrologer credentials |
| **Birth details are personal data** (DPDP Act 2023) | Date, time and place of birth only with consent; a person's chart can be added by family **with that person's consent**; matching needs both people's consent; export and delete available; place stored as a city, not coordinates beyond city level |
| Minors | Charts for children only by a parent or guardian; no predictive "life" readings for minors, only Panchang and naming suggestions (nakshatra syllables) |
| AI-written content | Daily texts written with AI help are **reviewed by an editor** and labelled; tone rules (§6) are enforced by a checklist and tests |
| Respect | Multiple traditions (Vedic sidereal, Western tropical), regional calendars treated equally; no content mocking any faith |

**Disclaimer:** "For spiritual and cultural guidance only. Not a substitute for medical, legal or financial advice."

## 3. Calculation engine (the one big new technical piece)

| Need | Approach |
|---|---|
| Sun, Moon and planet positions | **astronomy-engine** (MIT licence, runs in the browser and on the server, accurate to arcseconds over centuries) |
| Sidereal zodiac (Vedic) | Tropical longitude − **Lahiri ayanamsa** (the Indian government standard), computed per date; other ayanamsas optional |
| Sunrise and sunset per city | astronomy-engine with city latitude and longitude from a bundled India city list (≈ 4,000 cities) and the city's time zone |
| Panchang | tithi = (Moon − Sun) ÷ 12°, nakshatra = Moon ÷ 13°20′, yoga = (Sun + Moon) ÷ 13°20′, karana = half-tithi; with start and end times found by root-finding |
| Rahu kaal, yamaganda, gulika | Daytime split into 8 parts; the part index by weekday (table in config) |
| Abhijit muhurat, choghadiya | From sunrise, sunset and weekday tables |
| Kundli (D1) and navamsa (D9) | Ascendant from local sidereal time and latitude; houses by whole-sign (default) or equal |
| Vimshottari dasha | From the Moon's nakshatra at birth: a 120-year cycle with sub-periods |
| Gun milan (Ashtakoota) | 8 kootas, 36 points, tables in config |
| Regional calendars | Amanta vs Purnimanta month naming; Bengali (Bangabda), Tamil, Malayalam (Kollam), Gujarati and Marathi (Vikram or Shaka Samvat), Odia; new-year and month starts by solar or lunar rules per region |

**Licensing note:** avoid **Swiss Ephemeris** unless the app is AGPL or a commercial licence is bought. astronomy-engine plus our own Panchang code keeps everything permissively licensed.

**Accuracy gate:** check against published Panchangs for 5 cities × 24 months before launch (tithi and nakshatra end times within ±2 minutes, sunrise within ±1 minute).

## 4. Data model (additions to the blueprint state)

```ts
SpiritState extends GroupState {
  people: { [personId]: { birth?: { date, time?, timeKnown: boolean, city, tz }, consent: { at, by }, tradition: "vedic" | "western",
                          moonSign?, sunSign?, nakshatra?, lagna?, calendar: "north" | "bengali" | "tamil" | "malayalam" | "gujarati" | "marathi" | "odia" } }
  city: { name, lat, lon, tz }                 // for Panchang; city level only
  japa:    { [date]: { [personId]: { mantraId, count } } }
  rituals: { [date]: { [personId]: { [ritualId]: 1 } } }   // sandhya, aarti, vrat, diya…
  journal: { [date]: { [personId]: { gratitude?: string, mood?: 1..5, matched?: 1..5 } } }  // "how did today match?"
  saved:   { readings: string[], mantras: string[] }
  vrats:   { personId, kind: "ekadashi" | "purnima" | "pradosh" | "sankashti" | "custom", on: boolean }[]
}
```

Merge rules follow 04 §4. Japa counts: max per day. Journal: the latest `at` wins.

## 5. Pillar details

### Daily guidance
- **Today card:** sign, theme of the day (work, family, health habits, learning, rest), one helpful action ("Call someone you haven't spoken to in a while"), lucky colour and number, and the Panchang summary.
- **Week and month** readings; **transit highlights** in plain language ("Moon in your 10th: focus on work tasks today").
- **"How did today match?"** a 1–5 rating at night. It builds engagement and gives honest feedback on content quality.

### Panchang and rituals
- **Today's Panchang** for the person's city, with a sunrise countdown and a rahu kaal "avoid starting new work" chip.
- **Festival and vrat calendar** in the regional calendar, with what to do, simple rituals (from family-friendly sources) and fasting-friendly food tips (linking to Fitly's nutrition if both apps are used).
- **Japa counter:** 108-bead mala with a haptic tick per bead, a round counter, mantra text and audio, and a daily target.
- **Sandhya or aarti reminder** at sunrise and sunset for the city.
- **Muhurat finder (educational):** good windows for griha pravesh, vehicle purchase or starting work, by Panchang rules, with "Consult your family priest for important events."

### Self and relationships
- **Kundli:** D1 and D9 charts in North and South Indian styles, planets table, current dasha and antardasha with plain-language meaning, and a PDF export.
- **Gun milan:** the 36-point score with each koota explained; Manglik status explained neutrally; requires both people's consent; a "Compatibility is one view: talk, values and family matter most" note.
- **Family charts:** everyone's sign and nakshatra; **name suggestions** for a newborn by nakshatra syllables.

### Inner calm
- Meditation timer (5, 10 or 20 minutes) with a bell; breathing (anulom-vilom guide); mantra library (Gayatri, Mahamrityunjaya, Hanuman Chalisa, regional prayers) with audio; gratitude note.

## 6. Content and tone rules

1. Positive and practical: every reading ends with one doable action.
2. No fear, no doom, no medical, legal or financial predictions.
3. Short: 60–90 words a day per sign, in English, Hindi and Bengali (more languages later).
4. Culturally rooted: refer to the day's tithi or festival when relevant.
5. Reviewed: AI drafts → editor review → scheduled; a banned-phrase list is checked automatically ("will die", "disease", "guaranteed", "loss of money", "divorce" and so on).

## 7. Engagement mapping (03 applied)

- **Core counter:** read today's guidance (daily). The second core habit is japa (counter, target 108).
- **Daily actions:**

  | Action | Target | XP |
  |---|---|---|
  | Read guidance | 1 | 15 |
  | Japa | 108 | 15 |
  | 5-minute calm | 5 min | 10 |
  | Gratitude note | 1 | 10 |
  | Sandhya or aarti | 1 | 10 |
  | Vrat kept (on vrat days) | 1 | 15 |

- **Perfect day** +20 XP; **family sadhana day** (everyone did one ritual) +30 XP.
- **Level titles:**

  | Level | Title |
  |---|---|
  | 1 | Seeker |
  | 2 | Sadhak |
  | 3 | Devotee |
  | 4 | Steady Mind |
  | 5 | Tapasvi |
  | 6 | Gyani |
  | 7 | Yogi |
  | 8 | Acharya |
  | 9 | Rishi |
  | 10 | Maharishi |

- **Badges:**

  | Badge | Earned by |
  |---|---|
  | First reading | First guidance read |
  | Know your stars | Chart created |
  | Family satsang | 3 people added |
  | Sadhana 7 / 21 / 108 days | Daily streaks |
  | 108 japa | One full mala |
  | 1,008 japa | Ten full malas |
  | 1 lakh japa | Lifetime count |
  | Full moon devotee | 4 purnimas |
  | Ekadashi keeper | 12 ekadashis |
  | Festival keeper | Every festival in a season |
  | Calm mind | 21 days of meditation |
  | Inspiration | First share |

- **Reminders (city-aware times):**

  | When | Reminder | Tier |
  |---|---|---|
  | Sunrise | Today's guidance + Panchang | 1 |
  | 15 minutes before rahu kaal | Heads-up | 2 |
  | Sunset | Sandhya or aarti | 1 |
  | Japa time (person's choice) | Japa | 2 |
  | 21:30 | Gratitude + streak at risk | 1 |
  | Evening before a vrat or festival | Tomorrow's vrat or festival | 1 |
  | Monday | Weekly reading | 3 |

- **Smart text examples:**
  - "Shubh prabhat, Anupam 🌅 Today is Ekadashi, a good day for a light meal and japa."
  - "Rahu kaal starts at 13:30 in Kolkata: start new work before then."
  - "Your 21-day sadhana streak ends tonight 🪔."

## 8. Regional layer (the strongest of all the apps)

- **Calendar by region:**
  - Bengali month and date (Boishakh…) for West Bengal, Tripura and Assam (Bengali speakers);
  - Tamil for Tamil Nadu;
  - Malayalam for Kerala;
  - Vikram Samvat Gujarati for Gujarat;
  - Shaka or Marathi for Maharashtra;
  - Purnimanta for most of north India.
- **Festivals by region:**
  - East: Durga Puja, Kali Puja, Lakshmi Puja, Poila Boishakh, Rath Yatra, Chhath.
  - South: Onam, Pongal, Ugadi, Vishu, Karthigai Deepam.
  - West: Ganesh Chaturthi, Navratri garba, Gudi Padwa.
  - North: Karva Chauth, Holi, Lohri, Teej.
- **Sunrise per city** makes every time correct locally; regional language for mantras and readings; local deities and temple-festival content.

## 9. Sharing (the most shareable app in the family)

| Moment | Card |
|---|---|
| Today's sign card | "♌ Leo · Today: lead with kindness · Lucky colour: saffron". The most-shared format; branded, with no birth data. |
| Festival greeting | "Shubho Bijoya 🙏 from the Roy family". Family name optional; regional greetings by festival; a "Good morning" daily card |
| Panchang card | Today's tithi, nakshatra, sunrise and rahu kaal for the city |
| Japa milestone | "1,008 japa of the Gayatri mantra 📿" |
| Streak | "21-day sadhana streak 🪔" |
| Compatibility | Shared only if **both** people opt in; score only, no charts |

**Never shared:** birth date, time or place; full charts (only through an expiring private link, 08 §6.1, for a family priest or astrologer).

**Public growth pages:** daily horoscope per sign (12 pages a day in 3 languages), Panchang per major city per day, festival date pages ("Durga Puja 2027 dates"), and a free kundli and gun milan tool. These are huge search-traffic surfaces.

## 10. Screens

1. **Today:** guidance card, Panchang strip, rahu kaal chip, japa ring, ritual ticks, streak, mascot (a gentle guide, perhaps a diya or owl).
2. **Panchang:** day, month and regional calendar views; festival details.
3. **Japa:** full-screen mala counter with haptics and audio.
4. **Charts:** my kundli, family charts, dasha timeline, gun milan.
5. **Calm:** meditation, breathing, mantras, gratitude journal.
6. **Learn:** basics of signs, nakshatras, Panchang terms and festivals (short lessons).
7. **Family:** people, consent status, shared vrats, leaderboard (streaks only).

## 11. Phases

| Phase | Scope | Estimate |
|---|---|---|
| **1 · Daily guidance + Panchang** | Fork and re-skin, calculation engine (Sun, Moon, Panchang, sunrise, rahu kaal) with the accuracy gate, sign pick or birth details, daily guidance pipeline (EN/HI/BN), japa counter, rituals, festival calendar (north + Bengali), reminders, share cards, public horoscope and Panchang pages | 4–5 weeks |
| **2 · Charts** | Kundli D1 and D9, Vimshottari dasha, gun milan, family charts, newborn name suggestions, chart PDF | 3 weeks |
| **3 · Calm + regional depth** | Meditation, breathing, mantra audio library, gratitude journal; Tamil, Malayalam, Gujarati, Marathi and Odia calendars and languages | 3–4 weeks |
| **4 · Consultations** (needs partners) | Verified astrologer marketplace (chat or call) with clear pricing, refunds, credentials and session recording consent; a strict no-fear code of conduct | 6–10 weeks |

## 12. Success metrics

- D1 / D7 retention ≥ 50% / 30% (daily guidance is a strong habit).
- Sign card shares ≥ 15 per 100 weekly users.
- Japa or ritual done by ≥ 35% of daily users.
- "How did today match?" average ≥ 3.5 (content quality).
- Accuracy issues reported ≤ 1 per 10,000 Panchang views.

## 13. Reuse map from Fitly

Unchanged: the store, sync, groups (family), push, service worker, install, share, i18n runtime, regions (extended with calendars), the XP, streak and badge engine, and the records vault (for charts and consultation notes). Re-skinned: brand (deep saffron or indigo with gold), icons (12 sign glyphs, sun, moon, diya, mala, lotus, om, conch, temple, calendar, star, hourglass) and the mascot. Replaced: `dailyTasks` → spiritual actions; `analyze` → none (no "scores" of people; show streaks and consistency only); calculators → Panchang, kundli and gun milan; content pipeline; nudge templates; badge names.
