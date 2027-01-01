# 10 · Motor vehicle app blueprint: "Drivly" (working name)

> **Positioning:** "Your family garage, always road-ready." Vehicle health, paperwork, running costs, safe driving and road trips for Indian car, bike, scooter and EV owners.
> **Built from:** the Fitly blueprint (02 brand, 03 engagement, 04 platform, 07 starter). This file only describes what is new or different.
> **Status:** planned. The name, colour and repository are still to be confirmed.

## 1. The promise

| Pillar | What the owner gets | Rhythm |
|---|---|---|
| **1 · Paperwork and compliance** | Never miss insurance, PUC, RC, driving licence (DL), FASTag or permit dates; all papers in one place for a traffic check | Date-driven |
| **2 · Health and maintenance** | Service on time, tyre and battery care, issue log, full service history (raises resale value) | Weekly + by km |
| **3 · Running cost and smart driving** | True cost per km, mileage trend, fuel vs EV maths, EMI and insurance savings, driving habits | Per fill-up + monthly |
| **4 · Safety and road trips** | Pre-trip checklist, monsoon and winter readiness, emergency card, trip summaries | Seasonal + per trip |

**Rule:** vehicles don't need daily nudges. The streak here is **weekly** (03, choosing the core counter): "a road-ready week" means logging the odometer or a fuel fill, plus a 30-second check.

## 2. Compliance and safety (shapes every screen)

| Rule | What it means in the app |
|---|---|
| **No phone use while driving** | No reminders while the phone shows the person is driving fast (where the browser allows it); logging screens say "Log when parked"; no ongoing tracking in the background |
| **Digital documents** | The app stores copies for the owner's convenience, but tells them clearly that **official digital proof is DigiLocker or mParivahan**, which traffic police accept. Deep links point to both. |
| Vehicle registration data | The owner types it in. No scraping of the government registration database (VAHAN). A licensed registration lookup comes only in phase 4, through an authorised API with consent. |
| Challans | Show how to check and pay on the official e-challan portal (deep link). The app never takes payment for challans. |
| Insurance | Education and reminders only. Selling or comparing policies needs IRDAI registration (a broker or web aggregator), so any partner offer is labelled "Ad" and handled by a registered partner (phase 4). |
| Rules that change by state or year | PUC validity, road tax, green tax and odd-even rules live in a **dated config file**, shown with "as of <date>" and a link to the official source |
| DPDP Act 2023 | Registration and licence numbers are masked in the UI and prints unless revealed; there's no live location; trip routes are stored as summaries (distance, cities), not GPS tracks |

**Disclaimer on calculators:** "Estimates for planning. Check official sources and your insurer, dealer or RTO for exact figures."

## 3. Garage (data model, additions to the blueprint state)

```ts
GarageState extends GroupState {
  vehicles: Vehicle[]   // { id, kind: car | bike | scooter | ev-car | ev-2w | commercial, make, model, variant, year,
                        //   fuel: petrol | diesel | cng | ev | hybrid, regNo (masked), purchaseDate, purchasePrice?,
                        //   exShowroom?, tank_l | battery_kwh, serviceEveryKm, serviceEveryMonths, drivers: personId[] }
  odometer: { [vehicleId]: { date, km }[] }
  fills:    { [vehicleId]: { id, date, km, litres | kwh, amount, full: boolean, station? }[] }
  services: { [vehicleId]: { id, date, km, kind: service | repair | tyres | battery | wash | accessory, cost, garage?, notes?, docIds? }[] }
  papers:   { [vehicleId]: { kind: insurance | puc | rc | fitness | permit | fastag | warranty | loan, number?, validTill?, provider?, docId? }[] }
  licences: { [personId]: { dlNo (masked), validTill, classes } }
  issues:   { [vehicleId]: { id, date, text, severity, resolvedOn? }[] }
  trips:    { id, vehicleId, from, to, startKm, endKm, days, cost, people: personId[] }[]
}
```

Merge rules follow 04 §4. Logs are unioned by id. Papers: the latest `updatedAt` wins per kind. Several drivers in a household share one garage.

## 4. Pillar 1: Paperwork and compliance

- **Papers wallet** per vehicle: insurance (own-damage and third-party dates separately for bikes), PUC, RC, fitness (commercial), permit, FASTag, warranty, loan NOC. Each can have a photo in the records vault (08 §12), encrypted on the device.
- **Traffic-check card:** a quick card showing registration (masked), insurance validity, PUC validity and the owner's licence validity, plus buttons to open DigiLocker or mParivahan. Works offline.
- **Countdown chips:** for example "PUC: 12 days", in green, amber or red.
- **Driving licence renewal** and learner-to-permanent reminders per person; vehicle registration renewal at 15 years for private vehicles (rules in config).
- **Resale pack:** service history, papers checklist and a PDF export (raises the buyer's trust).

## 5. Pillar 2: Health and maintenance

- **Service due by km or months**, whichever comes first, computed from the odometer trend (km per day).
- **Weekly "road-ready" check** (30 seconds, five taps): tyre pressure, lights, wipers and washer fluid, brake feel, any warning light → +XP, keeps the weekly streak.
- **Monthly check:** coolant, engine oil level, battery terminals (internal combustion); for EVs: charging port, tyre wear, 12V battery.
- **Issue log:** "noise from front left at speed" with date and severity → shown at the next service ("Tell your mechanic about 2 open issues").
- **Seasonal kits:**
  - pre-monsoon: wipers, tyres, brakes, drain holes, underbody;
  - winter: battery, fog lamps;
  - summer: coolant, AC, tyre pressure when hot;
  - pre-festival long drive.
- **EV care:** charge log, kWh per 100 km trend, an estimate of battery health from range drop (labelled as an estimate), and charging habits (20–80% tips).

## 6. Pillar 3: Running cost and smart driving

- **Fill-up log** (litres or kWh, amount, odometer, full tank?) → **mileage** (only between full fills, the correct method), cost per km, and a monthly fuel bill.
- **True cost of ownership per month:** fuel + service + insurance (spread over the year) + EMI + tolls + parking + depreciation → cost per km. Usually an eye-opener.
- **Mileage drop alerts:** "Mileage fell 12% over 3 fills: check tyre pressure and air filter."
- **Driving habits** (self-reported weekly quiz, no tracking): smooth acceleration, idling, AC use, speed band → tips that save fuel.
- **Household view:** cost per vehicle, who drives which, and the family's monthly transport spend.

## 7. Pillar 4: Safety and road trips

- **Pre-trip checklist** (T−2 days): tyres including the spare, jack and tools, first-aid kit, documents, FASTag balance, emergency numbers, offline maps, fluids. Ticks give XP.
- **Trip log:** from, to, km, days, cost split per person (reuses the expense split from the travel playbook) → a trip summary card.
- **Emergency card:** owner's blood group and emergency contacts (from Fitly's medical records if both apps are used), insurer roadside-assistance number, nearest service network helpline. Works offline.
- **Safety lessons** (short, monthly): helmet and seat-belt facts, child seats, night driving, monsoon aquaplaning, fatigue (the "every 2 hours" rule), the Good Samaritan law.

## 8. Calculators (public and indexable)

| Calculator | Method |
|---|---|
| Mileage (fuel efficiency) | `km between full fills ÷ litres filled at the second fill` |
| Fuel cost per trip | `distance ÷ mileage × price per litre` (price is entered; city default from config) |
| EV vs petrol / diesel / CNG | Purchase price difference vs running-cost difference → break-even km and years |
| Cost per km (total ownership) | Sum of yearly costs ÷ yearly km |
| Car or bike loan EMI | `EMI = L × i × (1+i)^n / ((1+i)^n − 1)` + total interest + prepayment saver |
| Insurance IDV estimate | `IDV ≈ ex-showroom × (1 − depreciation)`. Standard schedule in config: ≤6 mo 5%, ≤1 yr 15%, ≤2 yrs 20%, ≤3 yrs 30%, ≤4 yrs 40%, ≤5 yrs 50%, then by agreement. |
| No-claim bonus | NCB ladder in config (claim-free years → discount on own-damage premium) |
| Road tax (by state) | State slab table in config (by price and fuel); "as of <date>" |
| Resale value estimate | Age and km depreciation curve (range, labelled as an estimate) |
| Toll and trip budget | Distance, toll estimate (entered), fuel, food and stay |
| Tyre life | Tread depth, km driven, typical life → months left |
| Carbon footprint | Fuel used × emission factor; EV with grid factor |
| Afford a vehicle (20/4/10 rule) | Down payment, tenure and EMI share of income, shown as a guideline |

## 9. Engagement mapping (03 applied)

- **Core counter:** a weekly road-ready check, or an odometer or fill entry. **Weekly streak** with one freeze in any 8 weeks.
- **Monthly perfect:** all due items on time, the weekly check done 4 times → bonus.
- **Level titles:**

  | Level | Title |
  |---|---|
  | 1 | Learner |
  | 2 | Rider |
  | 3 | Driver |
  | 4 | Road Smart |
  | 5 | Garage Pro |
  | 6 | Highway Hero |
  | 7 | Mileage Master |
  | 8 | Pit Boss |
  | 9 | Road Legend |
  | 10 | Sarathi |

- **Badges:**

  | Badge | Earned by |
  |---|---|
  | First log | First entry |
  | Garage ready | Vehicle added with papers |
  | Family garage | 2+ vehicles or drivers |
  | Road-ready streak 4 / 12 / 52 weeks | Weekly checks |
  | Paperwork pro | All papers valid |
  | Service on time ×3 | Services done when due |
  | Mileage master | Best mileage beaten |
  | Monsoon ready | Seasonal kit done |
  | Road tripper | A 500 km trip logged |
  | Green rider | EV, or CNG above target |
  | Century | 100 entries |
  | Resale ready | Full history + PDF |
  | Inspiration | First share |

- **Reminders (date and km driven, tier 1 unless noted):**

  | When | Reminder |
  |---|---|
  | Insurance | T−30, T−7, T−1 |
  | PUC | T−7, T−1 |
  | Licence and registration | T−60, T−15 |
  | FASTag | Low balance (when the owner sets a threshold) |
  | Service due | 500 km or 15 days before |
  | Weekly | Sunday 10:00 road-ready check (tier 2) |
  | Seasonal | Pre-monsoon (by region's onset), pre-winter |
  | Before a trip | T−2 checklist |
  | Monthly | Running-cost report (tier 2) |

- **Smart text examples:**
  - "PUC for the Activa expires in 5 days. Nearest centres are usually at fuel pumps."
  - "Service due in ~420 km (about 9 days at your pace)."
  - "Your 11-week road-ready streak ends Sunday."

## 10. Regional layer

- **State rules in config:** road tax, PUC centre info, green tax, odd-even or entry rules (Delhi NCR), hill-permit areas, state transport portal links.
- **Climate and season:** monsoon onset by state (Kerala early June → north India July) times the monsoon kit; fog and winter in the north; heat in Rajasthan; hill driving in Himachal, Uttarakhand, the North East and Sikkim.
- **Festival travel peaks:** Pujo, Diwali, Chhath, Pongal, Onam → pre-trip checklist nudges and toll and traffic tips.
- **Language:** English, Hindi and Bengali first; mechanic-friendly terms shown in both English and the local language.

## 11. Sharing (no registration or licence numbers, no locations)

| Moment | Card |
|---|---|
| Mileage record | "New best: 52.4 km/l on my Splendor 🏍️" |
| Road trip | "Kolkata → Darjeeling · 620 km · 3 days 🚗" (cities only, never a route) |
| EV milestone | "10,000 km electric ⚡ ~₹X saved on fuel" (savings optional) |
| Streak | "52-week road-ready streak 🔧" |
| Resale | A service-history PDF link (expiring, view-only) to share with a buyer |

**Public growth pages:** the calculators (EV vs petrol, IDV, road tax, mileage) plus "Is my PUC valid?" and "Monsoon car checklist" guides, all indexable and shareable.

## 12. Screens

1. **Garage:** vehicle cards with countdown chips, next action, and a "road-ready" ring.
2. **Vehicle:** papers, service history, fills and mileage chart, issues, costs, trips.
3. **Log:** big buttons for Fill, Odometer, Service, Issue and Paper (camera-first for receipts).
4. **Checks:** this week's road-ready check, seasonal kit, pre-trip list.
5. **Costs:** cost per km, monthly bill, EV vs fuel, loan.
6. **Tools:** all calculators (public).
7. **Household:** drivers, licences, shared garage, leaderboard (streaks only).

## 13. Phases

| Phase | Scope | Estimate |
|---|---|---|
| **1 · Garage + paperwork** | Fork and re-skin, vehicles, papers with countdowns, traffic-check card, date reminders, weekly check and streak, 8 calculators, share cards | 3 weeks |
| **2 · Maintenance + running cost** | Odometer trend, service due by km, fill log and mileage, cost per km, issue log, seasonal kits, EV care, remaining calculators | 2–3 weeks |
| **3 · Trips + records** | Pre-trip checklist, trip log and split, emergency card, records vault (encrypted papers and receipts), resale PDF and expiring link | 2 weeks |
| **4 · Connected** (needs partners) | Licensed registration and challan lookup with consent, an IRDAI-registered insurance partner, service-network booking partner, FASTag partner | 6–10 weeks |

## 14. Success metrics

- ≥ 70% of new users add a vehicle and at least one paper with a date in session 1.
- Insurance and PUC renewed before expiry for ≥ 90% of active users with reminders on.
- 4-week road-ready streak reached by ≥ 25% of active users.
- Calculator page → install conversion ≥ 5%.

## 15. Reuse map from Fitly

Unchanged: the store, sync, groups (household garage), push, service worker, install, share, i18n runtime, regions, and the XP, streak and badge engine (with the streak unit set to weeks). Re-skinned: brand (a strong orange or graphite with gold rewards), icons (car, bike, scooter, EV plug, fuel, wrench, tyre, oil can, shield-document, road, map pin, speedometer, raindrop, snowflake) and the mascot (a friendly mechanic or co-driver). Replaced: `dailyTasks` → weekly checks and due items; `analyze` → vehicle health score (papers valid, service on time, tyre and battery, mileage trend, open issues); calculators, content, nudge templates and badge names.
