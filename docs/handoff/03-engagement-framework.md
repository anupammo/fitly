# 03 · Engagement framework (domain-neutral)

> These are the habit, reward, reminder and sharing systems behind Fitly, written so any app can use them. Health words appear only as examples. Field-specific versions are in 05.

## 1. The core loop

```
 Profile ─▶ Daily actions ─▶ Do one ─▶ Reward (XP, ring, confetti)
    ▲                                            │
    │                                            ▼
 Weekly report ◀── Streak and badges ◀── Smart reminder at the right moment
    │
    └─▶ Share a win ─▶ Friend opens the link ─▶ New profile
```

Every app needs exactly these seven objects:

| Object | Meaning | Fitly example |
|---|---|---|
| **Subject** | Who or what is being improved | A family member |
| **Group** | Subjects managed together and shared across phones | The family (max 8) |
| **Profile** | Facts that personalise the plan | Age, goal, diet, conditions, routine, region |
| **Action** | A small thing to do today, with a target and XP | "Drink 10 glasses" (target 10, 15 XP) |
| **Log** | What was done, per day, per subject, per action | `logs[date][member][task] = value` |
| **Check-in** | A short question once a day that improves the plan | Sleep time, wake time, did you work out |
| **Content** | Tips, articles, calculators and reference data | 16 calculators, 77 foods, blog |

## 2. Daily actions

- **Generated, not configured:** `actionsFor(subject, date)` returns 4–8 actions from the profile. Fewer actions beat more.
- **Each action has:** id, title, detail, icon, `target` (1 for a tick, N for a counter), unit, and xp.
- **Two kinds of action:**
  - **Tick:** done or not done ("Take medicines").
  - **Counter:** progress towards a target ("Water 6 of 10"), with +/− buttons and a quick add from notifications.
- **Weights:** harder or most important actions are worth 15 XP and the rest 10. Keep the total for a full day at about 100–150 XP.
- **Tailoring rules** (examples): a child gets "play" instead of "steps", diabetes adds "sugar check", a desk job adds "breaks". Every field needs 5–10 rules like these.

## 3. Rewards

| Mechanic | Rule (Fitly values) | Why it works |
|---|---|---|
| **XP** | Sum of done actions + bonuses | Instant, visible progress |
| **Perfect day** | All actions done → +20 XP | Gives a reason to finish the last one |
| **Group day** | Everyone in the group perfect → +30 XP | Family accountability |
| **Levels** | XP for level L = `50 × L × (L − 1)`. 10 named titles. | Long goal; early levels come fast |
| **Streak** | Consecutive active days (at least one action) | Loss aversion |
| **Streak freeze** | 1 missed day in any 7 is forgiven if the days on both sides were active | Stops one bad day from ending the habit |
| **Badges** | 12–15, each with a progress value 0–1 | Collection, and a goal for every kind of user |
| **Next badge** | Show the unearned badge with the most progress | Always one clear goal |
| **Milestones** | Long goals split into steps (first kg, healthy BMI) | Makes slow results visible |
| **Leaderboard** | Within the group only, never public by default | Friendly competition without shame |
| **Celebration** | Confetti, a +XP chip, a level-up card, haptics | Emotional reward |

### Badge template (copy for any field)

| Type | Example rule | Fitly badge |
|---|---|---|
| First action | Do 1 action | First step |
| Profile complete | Create a profile | Know yourself |
| Group | Add 3 people | Family squad |
| Streak 3 / 7 / 30 | Best streak ≥ N | On fire / Week warrior / Unstoppable |
| Core habit × 7 | Main counter hit on 7 days | Hydration hero |
| Perfect 1 / 10 | Perfect days ≥ N | Perfect day / Perfectionist |
| Group perfect | Whole group perfect once | Team Fitly |
| Volume | 100 actions | Century |
| Outcome | First real result | Lighter (first kg) |
| Level | Reach level 5 | Fit Warrior |
| Social | Share once | Inspiration |

### Level titles

Use 10 titles with local flavour. Fitly's are Beginner, Starter, Mover, Achiever, Fit Warrior, Champion, Yodha, Legend, Fit Guru, Grandmaster.

## 4. Smart reminders (the day plan)

### Principles
1. **Few, timed to the routine.** Times come from the profile (wake, work, sport, sleep), not fixed defaults.
2. **The person chooses how many.** Every reminder has a **tier** (1 = essential, 2 = helpful, 3 = extra), and the person picks a level:

   | Level | Tiers on | Roughly |
   |---|---|---|
   | Light | 1 | ~4 a day |
   | Balanced (default) | 1–2 | ~6 a day |
   | Coach | 1–3 | ~8 a day |

3. **Text built from live numbers.** The phone saves a small snapshot (today's counts, streak, next badge, name, sport) for the service worker. When a push arrives, the service worker picks the wording **on the device**, so the text is never stale and no personal data has to sit on the server.
4. **Variants by day number** so the same reminder doesn't read the same every day.
5. **Act from the notification.** Each reminder offers one action button ("+1 glass", "Log it"), which deep-links with `?add=water`.
6. **User text wins.** If the person edits a reminder, it gets an `-own` id and the smart text no longer replaces it.
7. **Stop when done.** If the goal is met, the text changes to praise or the reminder is skipped.
8. **Fallback:** in-app toasts when push isn't allowed, and calendar links (Google, ICS) for people who prefer their calendar.

### The universal day shape

| Slot | Purpose | Tier | Fitly example |
|---|---|---|---|
| Morning | Tip plus today's plan | 1 | "Good morning Anupam ☀️ 3 things for today…" |
| Mid-morning | Core counter catch-up | 2 | Water 10:30 |
| Midday | Log a main event | 2 | Lunch 13:00 |
| Afternoon | Counter catch-up | 2 | Water 15:30 |
| Pre-evening | Small extra | 3 | Snack 17:00 |
| Evening | The main action of the day | 1 | Workout or sport at your time |
| Night | Log the last event | 3 | Dinner 20:15 |
| Late | **Streak at risk** or praise | 1 | 21:30 "Your 6-day streak ends tonight" |
| Bedtime | Wind down plus tomorrow | 1 | Sleep reminder |

### Message templates (variables)

```
morning:        "Good morning {name} ☀️ {first_action} first?"
morning.streak: "Day {streak} of your streak, {name}! Keep it going."
counter.low:    "{name}, you're behind: {done} of {goal} {unit}. One now?"
counter.ok:     "Nice pace: {done} of {goal}. Keep going."
counter.done:   "Goal reached ({goal} {unit}) 🎉"
evening.risk:   "Your {streak}-day streak ends tonight. One action saves it."
evening.badge:  "{left} more to unlock {badge} 🏅"
evening.done:   "Perfect day ✅ See you tomorrow."
```

## 5. Daily check-in

- One short screen a day (about 20 seconds) with 3–5 taps, no typing.
- Answers improve the plan (bedtime and wake time move the reminders) and feed insights ("You slept 6h on average this week").
- Each answer is stored with a timestamp `at`, so the most recent answer wins when phones merge.

## 6. Insights and the daily tip

- `insights(subject)` gives a ranked list. Urgent items (missed medicines, low sleep) come first.
- **Daily tip rotation:** urgent insight → regional tip → general tip. Every third day without a region, the tip asks for the region.
- The mascot delivers the tip, which makes advice feel friendly rather than preachy.

## 7. Weekly report

- Each week shows, per subject: % of actions done, change from the week before, active days, core-counter average, and the best day.
- One-tap share as text (WhatsApp) or as an image card.
- Planned: a Sunday-evening reminder ("Your family's week is ready 📊"). Today the report is opened from the app.

## 8. Regional layer

- **Country → state or region → city** (optional). Use location (reverse geocode) or a picker. **Store only the region, never coordinates.**
- Each region carries attributes: climate, staple food, language, and the festivals that matter there.
- Uses: seasonal tips, festival campaigns, a local-language suggestion, and examples that match the region (fish in Bengal, millets in Karnataka).
- **The festival calendar drives content:** Pujo, Diwali, Sankranti, Holi, Poila Boishakh, Eid, Christmas, Onam, Pongal and others. Every field has festival-specific actions and offers.

## 9. Sharing and virality

| Moment | Asset | Where |
|---|---|---|
| Streak 3 / 7 / 30 | Square image with a big number | Today hero |
| Level up | Square image with a star | Rewards |
| Badge earned | Badge card | Rewards |
| Perfect day | Card | Today |
| Weekly report | Text plus image | Report |
| Anything | Link with a rich preview (`/s?k=…`) | Every share |
| Invite the group | Link plus QR code | Header share button, homepage, Account |

**Rules:**
- The phone's share menu comes first, so the image file goes to Status or Instagram directly. WhatsApp comes next in India.
- Shared links carry the **first name only** (letters only) and the achievement, never personal data.
- Tag every link: `utm_source=share&utm_medium=<channel>&utm_campaign=<moment>`.
- Reward sharing a little (+10 XP plus a one-time badge). Never block anything behind a share.
- On personal pages, share an invite to the app, never the page address.

## 10. Groups (households)

- One owner and any number of joined accounts. All of them read and write the same group.
- Invite by link (7 days) → the other person signs in with their own account → their data merges in.
- The owner can remove people. Anyone can leave and keep a copy.
- People without accounts can still move a group by an offline family link or backup code.

## 11. Records vault (sensitive documents)

Every field has documents people need at the right moment: medical reports, mark sheets, policies, vehicle papers, passports. The shared pattern (full spec in 08 §12):

- Structured entries plus documents **encrypted on the device**.
- **Expiring, view-only links** with an optional PIN, revoke and an access log, sent by WhatsApp, SMS, email or QR.
- A **printable summary** and a **quick card** (emergency card, vehicle papers card, trip card).
- **Social cards show milestones only, never the records.**
- Due dates (renewals, vaccines, exams) become tier-1 reminders and badges.

## 12. Metrics to track

| Metric | Target to aim for |
|---|---|
| D1 / D7 / D30 retention | 40% / 20% / 10% |
| Actions per active day | ≥ 3 |
| Streak ≥ 7 share of users | ≥ 15% |
| Push opt-in | ≥ 45% of installers |
| Reminder → open rate | ≥ 8% |
| Shares per 100 weekly users | ≥ 10 |
| Invite → joined group | ≥ 30% |
| Install rate (PWA) | ≥ 20% of returning visitors |

## 13. Anti-patterns (do not)

- More than 8 reminders a day, or any reminder after the person's bedtime.
- Shaming copy ("You failed"), public leaderboards by default, or streak loss without a freeze.
- Requiring sign-up before the first value.
- Fake urgency, dark patterns, and paid "streak repair" in the first months.
- Notifications without the brand or without a way to change how often they come.
- Posting sensitive records (medical, financial, identity) publicly, or putting them in URLs, push payloads or analytics.
