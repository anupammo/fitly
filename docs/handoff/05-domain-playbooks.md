# 05 · Domain playbooks

> These are ready mappings of the Fitly engine (03) and platform (04) onto other fields. Each playbook fills in the same seven objects (subject, group, profile, actions, log, check-in, content), plus badges, a day plan, a regional layer, share moments and compliance notes.

**How to read a playbook:** copy the table into your new app's `domain.ts` (see 07). Values in **bold** are the core counter or main action, the one that deserves the streak.

---

## A. Education: "Padhly" (students, parents, tutors)

| Object | Mapping |
|---|---|
| Subject | A student (child, teen or adult learner) |
| Group | Family (parents + children), or a tutor's batch |
| Profile | Class or grade, board (CBSE / ICSE / State), subjects, exam dates, school hours, language, goal (marks, entrance exam, skill) |
| Actions | **Study minutes (counter, 15 XP)**, revise yesterday's topic (tick), practice 10 questions (counter), read 10 pages, flashcards (counter), sleep by bedtime, screen-time limit, 1 English or Hindi word of the day |
| Check-in | How did school go? (emoji), homework done?, hardest subject today |
| Content | Calculators (percentage, CGPA, rank predictor, study-time planner), syllabus trackers, past papers, short lessons, blog |
| Insights | "Maths practice dropped this week", "Exam in 12 days: revise 2 chapters a day" |

- **Badges:** First lesson, 7-day study streak, 100 questions, Chapter champion, Revision ninja, Early bird (studied before 8am × 5), Family scholar (whole family logged reading), Exam ready (syllabus 100%).
- **Day plan:**

  | When | Reminder |
  |---|---|
  | After school | Plan for today |
  | 17:00 | Homework |
  | 19:00 | Practice block |
  | 21:00 | Revise + streak at risk |
  | Bedtime | No screens |

  Parents get a separate weekly report.
- **Regional:** the state board syllabus and medium (Hindi, Bengali, Tamil), the exam calendar per state, and festival holidays.
- **Share moments:** a streak card, "Chapter completed", a mock-test score (opt-in, percentage only), and a parent sharing a child's milestone with first name only.
- **Compliance:** children's data needs verifiable parental consent under the DPDP Act. No ads to children, no public leaderboards for minors.

## B. Personal finance: "Paisly" (households, young earners)

> Full app blueprint: [09-finance-app-blueprint.md](09-finance-app-blueprint.md).

| Object | Mapping |
|---|---|
| Subject | A person, or the household budget |
| Group | Household (spouses, earning children, parents) |
| Profile | Income range, monthly fixed costs, goals (emergency fund, home, child education, retirement, wedding), risk comfort, region, language |
| Actions | **Log today's spends (counter, 15 XP)**, stay under the daily budget (tick), save ₹X today (counter), no-spend day, check one bill or subscription, learn one money tip (2 min) |
| Check-in | Any unplanned spend today? (yes/no + amount), mood about money |
| Content | Calculators (SIP, EMI, FD/RD, PPF, income tax old vs new, inflation, goal planner, retirement corpus), glossary, blog |
| Insights | "Food delivery up 40% this week", "Emergency fund at 2.1 months: target 6" |

- **Badges:** First log, 7-day logging streak, Budget keeper (4 weeks under budget), Emergency hero (3 months saved), No-spend weekend, Debt slayer (one loan closed), Family CFO (everyone logged for a week), Tax-smart (filed before 31 July).
- **Day plan:**

  | When | Reminder |
  |---|---|
  | Morning | Today's budget |
  | 14:00 | Log lunch spends |
  | 20:30 | Log the day + streak |
  | Salary day | Pay yourself first |
  | Bill dates | Due reminders |
  | 1st of the month | Monthly report |

- **Regional:** the state's stamp duty and property tax, festival spending peaks (Diwali, Pujo, wedding season), and the local language for the money glossary.
- **Share moments:** a savings streak, "Emergency fund complete" (no amounts by default), and a no-spend challenge card.
- **Compliance:** do not give investment advice unless registered (SEBI RIA or distributor rules). Label everything as education, put RBI and SEBI disclaimers on calculators, never ask for bank passwords or OTPs, and use the RBI Account Aggregator framework if you import transactions. Encrypt at rest.

## C. Astrology and spirituality: "Tarly" (daily guidance, rituals)

> Full app blueprint: [11-astrology-app-blueprint.md](11-astrology-app-blueprint.md).

| Object | Mapping |
|---|---|
| Subject | A person (and their birth chart) |
| Group | Family (matching, family pujas) |
| Profile | Name, date, time and place of birth (stored with clear consent), sun and moon sign, nakshatra, preferred tradition (Vedic / Western), deity, language, region |
| Actions | **Read today's guidance (tick, 15 XP)**, morning prayer or mantra count (counter, e.g. 108), meditate 5 minutes, gratitude note, fast or ritual on the day (tick), good-time (muhurat) check before a big task |
| Check-in | How did today match the forecast? (1–5), mood |
| Content | Panchang (tithi, nakshatra, rahu kaal), horoscope by sign, kundli, compatibility (gun milan), festival and vrat calendar, mantra library with audio |
| Insights | "Ekadashi tomorrow: plan your fast", "Rahu kaal 13:30–15:00 today" |

- **Badges:** First reading, 7-day sadhana, 108 mantras, 1,008 mantras, Full moon devotee (4 purnimas), Festival keeper, Family puja (everyone completed a ritual), Calm mind (meditated 21 days).
- **Day plan:**

  | When | Reminder |
  |---|---|
  | Sunrise (computed per city) | Guidance |
  | Before rahu kaal | Heads-up |
  | Evening | Aarti or mantra |
  | Night | Gratitude + streak |
  | Before festivals and vrats | A 1-day nudge |

- **Regional:** the strongest of all the fields. Regional calendars (Bengali, Tamil, Malayalam, Gujarati new years), local festivals, and sunrise and sunset per city (needs the city, still without exact coordinates stored).
- **Share moments:** today's sign card (very shareable), a festival greeting card with the brand, a mantra streak, and a compatibility result (with consent from both people).
- **Compliance:** present content as cultural and spiritual guidance, not as guaranteed outcomes. No fear-based upsells ("remedy now or else"). Birth details count as personal data, so get consent and offer deletion.

## D. Automobile: "Drivly" (car and bike owners)

> Full app blueprint: [10-motor-vehicle-app-blueprint.md](10-motor-vehicle-app-blueprint.md).

| Object | Mapping |
|---|---|
| Subject | A vehicle (car, bike, scooter, EV) |
| Group | Household garage (several vehicles and drivers) |
| Profile | Make, model, year, fuel or EV, odometer, purchase date, insurance and PUC expiry, service interval, city, daily km |
| Actions | **Log fuel or charge (counter, 15 XP)**, odometer update (weekly), tyre pressure check (weekly tick), drive under the speed limit today (self-report), clean or check fluids (monthly), document check (insurance, PUC, RC) |
| Check-in | Any issue today? (noise, warning light), how many km |
| Content | Calculators (mileage, fuel cost per trip, EMI, EV vs petrol savings, insurance IDV), service checklists, road-trip planner, traffic-rule guide by state |
| Insights | "Mileage fell 12%: check tyre pressure", "Insurance expires in 9 days", "Service due in 400 km" |

- **Badges:** First log, Mileage master (best kmpl beaten), 30-day logging streak, Safe driver (30 self-reported safe days), Paperwork pro (all documents valid), Green rider (EV or high mileage), Road tripper (500 km trip logged), Garage boss (all family vehicles serviced on time).
- **Day plan:** few and date-driven, because vehicles don't need daily nudges.

  | When | Reminder |
  |---|---|
  | Weekly | Tyre pressure |
  | Fuel days | Prompt to log |
  | 7 and 1 days before expiry | Insurance, PUC |
  | By km or date | Service |
  | Monsoon | Pre-season check |

- **Regional:** state road tax, the PUC and odd-even rules per city, fuel price by city, and monsoon or winter care by climate.
- **Share moments:** a mileage record, a road-trip summary card with a map outline (no exact track), and "10,000 km with my EV".
- **Compliance:** never encourage phone use while driving (no reminders while the person is moving, and logging only when stopped). Keep partner offers (insurance, service) clearly marked as ads.

## E. Tours and travel: "Tripsly" (families and groups)

| Object | Mapping |
|---|---|
| Subject | A trip (and its travellers) |
| Group | The travel group (family, friends) |
| Profile | Home city, budget band, travel style (pilgrimage, beach, hills, heritage, adventure), food preference, kids or seniors, languages, passport and visa (optional) |
| Actions | Before the trip: **packing checklist (counter)**, documents ready, booking confirmations, budget set. During the trip: **day itinerary items (counter, 15 XP)**, log expenses, drink water, a photo of the day, safety check-in with the group. After: write a memory, settle up the split. |
| Check-in | Today's highlight (photo + emoji), are you safe? (group) |
| Content | Destination guides by state, a season and weather planner, a budget calculator, expense split, a currency converter, a pilgrimage calendar, a packing-list generator |
| Insights | "Rain likely in Darjeeling on day 2: swap the tiger hill sunrise to day 3", "You're 18% over the daily budget" |

- **Badges:** First trip, Explorer (5 states), Pilgrim (4 dhams or 12 jyotirlingas progress), Budget traveller, Family voyager (a trip with 3 generations), Monsoon chaser, Early packer (packed 2 days before), Settled up (all splits cleared).
- **Day plan:** only while a trip is active.

  | When | Reminder |
  |---|---|
  | Morning | Today's plan + weather |
  | Midday | Water and sun |
  | Evening | Log expenses + photo |
  | Night | Tomorrow's prep |
  | Before departure | Documents and packing (T−7, T−2, T−0) |

- **Regional:** the home state decides suggested destinations, long weekends and festival travel (Pujo holidays and so on). Destination states drive local tips and phrases.
- **Share moments:** a trip summary card (states visited, km, days), a states-visited map badge, and a group photo collage with the brand frame.
- **Compliance:** clear refund and cancellation terms if you take bookings. Share live location only with the group and only while the trip is on, and turn it off automatically when the trip ends.

---

## More fields (short mappings)

| Field | Subject → core counter | Key badges | Day plan | Regional angle |
|---|---|---|---|---|
| **Real estate / home** | Home → maintenance tasks done | Clean home 30, Bills on time, Tenant rated 5★ | Monthly rent, bills, seasonal maintenance | State rent laws, monsoon proofing |
| **Retail / loyalty** | Shopper → visits or points | First buy, 5 visits, Referrer, Festival shopper | Offers near festivals, restock reminders | City stores, regional festivals |
| **Agriculture** | Farm plot → field tasks done | Sowing done, Water saver, Soil tested, Harvest logged | Weather alerts, sowing and spraying windows, mandi prices | Crop calendar by state, local language, rainfall |
| **Jobs and careers** | Job seeker → applications or skills minutes | 10 applications, Interview ready, Skill streak 30 | Daily application goal, interview prep, follow-ups | City job markets, state exams (PSC) |
| **Events and weddings** | Event → checklist items | Venue booked, Guest list done, Budget kept | Countdown milestones (T−90 … T−1) | Regional rituals and vendors |
| **Clinic / healthcare provider** | Patient → adherence (medicines, follow-ups) | 30-day adherence, Reports uploaded | Medicine times, appointment, refill | Language and regional diet in advice |
| **Pets** | Pet → walks, meals, meds | Walk streak, Vaccines on time | Walk times, vaccine dates | Climate (heat-stroke alerts) |
| **Language learning** | Learner → minutes or words | 7-day streak, 500 words, Conversation 1 | Morning lesson, evening review | Regional language pairs |
| **Fitness studio / gym** | Member → classes attended | 10 classes, Early bird, Bring a friend | Class reminders, renewal | Branch city |
| **Spiritual community (temple, gurdwara, church, mosque)** | Member → practices or seva hours | Seva 10h, Festival volunteer | Prayer times, festival seva | Local calendars and timings |

## Choosing the core counter (rule of thumb)

1. It can happen **every day** (or every active day for date-driven fields).
2. It takes **under 2 minutes** to do or log.
3. It **predicts the outcome** the person cares about (study minutes → marks, spend logs → savings).
4. It can be **acted on from a notification** (+1, Log it).

If no action fits all four, make the streak weekly instead of daily (automobile, real estate).
