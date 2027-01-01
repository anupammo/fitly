# 15 · Insights dashboard — system design

A page at `/dashboard` where a signed-in person looks back over their own and their family's
last 7, 30 or 90 days: what they did, how it is trending, and what to change next.

## 1. Requirements

### Functional
| # | Requirement |
|---|---|
| F1 | Only signed-in users see it. Signed-out users get a Google sign-in prompt that returns to `/dashboard`. |
| F2 | Pick a person (any family member) and a range: 7, 30 or 90 days. |
| F3 | Headline tiles: tasks done %, active days and streak, average steps and km, average sleep, water goal days, average calories eaten, weight change. Each compares with the previous range of the same length. |
| F4 | Day-by-day charts: tasks %, steps against the goal, sleep hours against the target, calories eaten against the need, water glasses. Weight as a line. |
| F5 | Average nutrition: protein, fibre, vitamins and minerals as % of the daily need, added sugar and fat as limits. |
| F6 | Activity minutes by kind (walk, yoga, cricket…), naps and rest, medicine doses taken. |
| F7 | A family table comparing every member on the same measures. |
| F8 | Plain-language insights generated from the numbers ("Sleep is up 40 min on the last period", "Iron is lowest at 48% of need"). |
| F9 | Every chart has a table view, and the page works in Hindi and Bengali. |

### Non-functional
| Concern | Target |
|---|---|
| Privacy | Health data never leaves the device for analysis. No new server endpoint, no third-party analytics, no new tables. |
| Offline | Works offline from the synced local copy (PWA). |
| Speed | 90 days × 8 members computed in well under 50 ms on a mid-range phone; no chart library (inline SVG, ~0 kB added dependencies). |
| Security | CSP stays unchanged: no `eval`, no external scripts, no inline event attributes. |
| Accessibility | WCAG 2.2 AA: charts have text summaries and tables, 24 px targets, readable at 200 % text, light and dark. |
| Correctness | All numbers come from one pure, unit-tested module. |

## 2. Data available (and its limits)

All data is in `FamilyState` (local, synced to Neon by `lib/sync.ts`):

| Source | Field | History kept |
|---|---|---|
| Checklist ticks, water glasses | `logs[date][memberId]` | all time |
| Sleep, work, sitting, sport minutes | `habits[date][memberId]` | all time |
| Weight | `weights[memberId]` | all time |
| Food, activities, steps, naps, doses | `diary[date][memberId]` | **45 days** (`KEEP_DAYS`) |

So a 90-day range shows full history for tasks, water, sleep and weight, but food, steps,
activity, rest and medicines only for the last 45 days. The page says so under those charts
instead of showing empty days as zero.

**Missing ≠ zero.** A day with nothing logged is `null`, not 0. Averages are over logged days,
and each tile shows "n of N days logged" so a sparse average is not mistaken for a full one.

## 3. Architecture

```
FamilyState (localStorage, synced)        lib/sync.ts ── Neon (existing)
        │
        ▼
lib/analytics.ts   pure functions, no React
  daySeries(s, m, today, days)      → DayPoint[]          one row per day
  summarize(points)                 → Summary             averages, rates, totals
  compare(now, prev)                → deltas
  nutrientAverages(s, m, today, days)
  activityMix(s, m, today, days)
  weightSeries(s, m, today, days)
  findInsights(...)                 → Insight[]           rule-based, English keys
  familyTable(s, today, days)
        │
        ▼
components/app/DashboardApp.tsx    gate, pickers, tiles, sections
components/app/charts.tsx          BarChart, LineChart, Meter (inline SVG + table view)
app/dashboard/page.tsx             route, noindex metadata
```

* **Compute on the client, memoised** on `(state, member, range)`. `useFamily()` already
  re-renders when data or sync changes.
* **No server rollups yet.** The device holds the whole family, so a server copy adds cost and
  privacy risk for no gain at this size.

## 4. Metric definitions

| Metric | Definition |
|---|---|
| Tasks % | done ÷ total checklist tasks that day (`dayProgress`). |
| Active day | at least 3 tasks done (or all, when fewer) — same rule as streaks and XP. |
| Water goal day | the water task reached its target. |
| Steps | `daySteps`: typed and commute steps plus walks/runs. `null` when nothing logged. |
| Sleep | hours between `bed` and `wake` in the check-in. Target = `targets().sleep` range. |
| Calories eaten | sum of food logged (`dayNutrition().eaten`). `null` when no food logged. |
| Nutrient % | average daily intake on days with food ÷ daily need. |
| Medicine adherence | doses marked taken ÷ doses due, on days with at least one dose marked. |
| Weight change | last weigh-in in range minus the weigh-in at or before the start. |
| Trend | this range's average minus the previous range's average (same length). |

## 5. UI

1. **Header**: title, member chips (with avatar), range segmented control (7 / 30 / 90 days).
2. **Insights**: up to 4 short lines, good news first, then the biggest gap.
3. **Tiles**: value, unit, delta vs previous range with ▲/▼ and words (not colour alone).
4. **Charts**: one measure per chart, one hue (brand green), the goal as a dashed line. Hover
   or tap shows the day's value; "Show table" reveals the numbers.
5. **Nutrition**: horizontal meters, capped at 150 %, limits flagged in words.
6. **Family**: a table with one row per member.

## 6. Trade-offs and future work

| Choice | Why | Revisit when |
|---|---|---|
| Client-side compute | private, offline, free | families share across many devices with partial copies |
| 45-day diary | keeps storage and sync payload small | users ask for long food history: add a server rollup table `daily_summary(member, date, kcal, steps, …)` written on sync |
| No chart library | CSP, bundle size, full control of a11y | many more chart types |
| Rule-based insights | explainable, translatable, testable | enough data for personal baselines |

## 7. Testing

* `lib/analytics.test.ts`: series, missing days, averages, deltas, nutrients, weight, insights.
* axe (light and dark), 200 % text, keyboard check of the pickers and table toggles.
* Playwright screenshots signed-out (gate) and with a seeded 90-day family.
