# 09 · Finance app blueprint: "Paisly" (working name)

> **Positioning:** "Your family's daily money game." Financial awareness, investment and growth strategies, and future planning for Indian families and young earners.
> **Built from:** the Fitly blueprint (02 brand, 03 engagement, 04 platform, 07 starter). This file only describes what is new or different.
> **Status:** planned. The name, colour and repository are still to be confirmed.

## 1. The promise

| Pillar | What the person gets | What they do daily |
|---|---|---|
| **1 · Awareness** | Understand money in their own language: budgeting, debt, insurance, inflation, compounding, scams | A 2-minute lesson plus a quiz, and logging today's spends |
| **2 · Investment and growth** | Learn *how* investing works and what fits each time horizon; see their own net worth grow | Check savings rate, track SIP days, net worth monthly |
| **3 · Future plan** | Every family goal (education, home, wedding, retirement) with a date, cost after inflation, and the monthly amount needed | Keep goal streaks alive, annual review |

## 2. Compliance first (this shapes every screen)

| Rule | What it means in the app |
|---|---|
| **Education, not advice** (SEBI Investment Advisers Regulations) | Teach principles ("longer goals can hold more equity"). Never name a specific fund, stock or product to buy or sell. No "best fund" lists. |
| No promised returns | Every projection shows the assumed rate, which the person can edit, plus "Returns are not guaranteed. Past performance doesn't predict the future." |
| Finfluencer rules (SEBI, 2024) | No paid tie-ups with unregistered advisers who make return claims; no performance claims in share cards |
| Distribution | Selling mutual funds needs an AMFI ARN, and advice needs SEBI RIA registration. Both stay **out of scope** until a registered partner is chosen (phase 4). |
| Bank data | Never ask for net-banking passwords, PINs or OTPs. Importing data later only through RBI's **Account Aggregator** framework, with consent. |
| DPDP Act 2023 | Consent per purpose, minimum data, export and delete; money data is never placed in URLs, push payloads, analytics or share cards |
| Tax rules change every Budget | Slabs, limits and scheme rates (PPF, SSY, SCSS, EPF) live in a **dated config file**, are checked after each Budget or quarterly rate notice, and are shown with "as of <date>" |
| Ads | Any partner offer (insurance, credit card) is clearly labelled "Ad", and never mixed into lessons |

**Disclaimer on every calculator and plan:** "For education only. Not investment, tax or legal advice. Talk to a SEBI-registered adviser for personal advice."

## 3. The money ladder (the app's backbone)

A simple order of steps that every lesson, badge and insight points to. It is taught as a widely used principle, not as personal advice.

| Step | Goal | Badge | The app helps with |
|---|---|---|---|
| 1 | Know where money goes | Money tracker | Spend logging, budget by category |
| 2 | Emergency fund (aim for 6 months of expenses) | Safety net | Emergency calculator, progress ring |
| 3 | Protect the family (term life + health cover) | Family shield | Cover calculators (how much and why), policy reminders |
| 4 | Clear expensive debt (credit cards, personal loans) | Debt slayer | Avalanche and snowball planner |
| 5 | Retirement basics (EPF, PPF, NPS explained) | Future me | Retirement corpus calculator |
| 6 | Invest for each goal by time horizon | Goal getter | Goal planner, SIP calculators |
| 7 | Grow and review once a year | Wealth builder | Net worth tracker, annual review |
| 8 | Nominations, will, documents in order | Family ready | Nominee checklist, records vault |

## 4. Pillar 1: Awareness

### Learning path (the main daily habit for beginners)
- **30-day "Money basics"** course: one lesson a day (2 minutes, an illustration plus 3 quiz questions), +15 XP.
  1. Budgeting 50/30/20, adapted for Indian families
  2. Emergency funds
  3. Insurance first
  4. Good and bad debt
  5. Credit score (CIBIL)
  6. Inflation
  7. Compounding
  8. Rule of 72
  9. Savings account vs FD vs RD
  10. What a mutual fund is
  11. SIP vs lump sum
  12. Equity, debt and gold
  13. Index funds and active funds (concepts only)
  14. Expense ratio and exit load
  15. EPF, PPF and NPS
  16. Sukanya Samriddhi
  17. Tax basics: old vs new regime, deductions
  18. Capital gains basics
  19. Goal-based investing
  20. Retirement maths
  21. Health and term insurance in depth
  22. Home-loan maths
  23. Gold: jewellery vs other forms
  24. Real estate costs
  25. UPI and loan-app scams
  26. Ponzi and "guaranteed return" schemes
  27. Finfluencer red flags
  28. Nominations and wills
  29. Family money talks
  30. Your plan
- **Further tracks** (after the basics): "Investing deeper", "Tax smart", "Women and money", "First salary", "Retirement ready", "For parents of teens".
- **Scam shield:** a weekly scam alert ("Fake KYC SMS going around") and a "Is this a scam?" checklist.
- **Glossary:** 200 terms in English, Hindi and Bengali.

### Daily actions (awareness)
| Action | Target | XP |
|---|---|---|
| **Log today's spends** (core counter) | 1+ entries, or "no spend today" | 15 |
| Today's lesson + quiz | 1 | 15 |
| Stay under today's budget | 1 | 10 |
| No impulse buy (self-check) | 1 | 10 |

## 5. Pillar 2: Investment and growth

**Teaching only: concepts, maths and the person's own numbers. No product picks.**

- **Risk profile quiz** (8 questions on time horizon, income stability, reaction to a 20% fall, experience). The result is a learning profile (Careful / Balanced / Growth) that tells the person which lessons to read and which horizon rules matter. It is *not* a portfolio recommendation.
- **Horizon rules (educational):** a widely taught rule of thumb, shown as a range with sources:
  - under 3 years: mostly capital-safe options;
  - 3–7 years: a mix;
  - over 7 years: can hold more equity.
- **Net worth tracker:** the person enters what they own and owe (bank, FD, PF, PPF, NPS, mutual funds, stocks, gold, property, loans). It is updated monthly with a growth chart. Values stay on the phone or in their private cloud copy.
- **Savings rate** (saved ÷ income), shown monthly. Target bands come from lessons, never a demand.
- **SIP tracker:** the person lists their own SIP dates and amounts (manual) and gets a reminder on SIP day. "SIP streak" counts consecutive months invested.
- **Growth simulators:** SIP, step-up SIP, lump sum, SWP, inflation impact, delay cost ("starting 5 years later costs ₹X"), rupee-cost averaging demo, compounding visualiser.
- **Expense-ratio impact calculator:** shows how a 1% fee difference compounds over 20 years (concept only).

### Daily and weekly actions (growth)
| Action | Rhythm | XP |
|---|---|---|
| Save something today (any amount, self-reported) | daily | 10 |
| SIP day done | monthly | 15 |
| Update net worth | monthly | 20 |
| Read one "Investing deeper" lesson | weekly | 15 |

## 6. Pillar 3: Future plan

- **Goals** (family-shared): child's education, child's wedding, home down payment, car, travel, retirement, parents' care, emergency fund, custom.
- **For each goal:**
  - today's cost, the target year, and expected inflation (education 8–10%, general 5–6%, editable);
  - future cost;
  - money already set aside;
  - assumed return (editable);
  - **monthly amount needed**, with a step-up option.
- **Goal rings** on the home screen, like Fitly's daily rings.
- **"Future me" letter:** the person writes a short note to themselves in 10 years. It opens at the annual review.
- **Annual money review** (on a date the person picks): update net worth, re-check goals, renew insurance, check nominations. Afterwards there's a share card with milestones only.
- **Retirement planner:** current expenses → expenses at retirement after inflation → corpus needed (with life expectancy and post-retirement return) → monthly amount needed now.
- **Family ready checklist:** nominees on every account, a will, a document list in the records vault, and an emergency contact who knows where things are.

## 7. Calculators (phase 1 set)

All of them follow the same pattern: inputs → result → a "what this means" line → a lesson link → a disclaimer.

| Calculator | Formula (monthly rate *i* = annual/12, *n* = months) |
|---|---|
| SIP future value | `FV = P × ((1+i)^n − 1) / i × (1+i)` |
| Required SIP for a goal | `P = FV × i / (((1+i)^n − 1) × (1+i))` |
| Step-up SIP | Year by year: the SIP grows by *s*% each year, summed per year |
| Lump sum | `FV = PV × (1+r)^years` |
| Inflation-adjusted cost | `Future = Today × (1+inflation)^years` |
| EMI | `EMI = L × i × (1+i)^n / ((1+i)^n − 1)` |
| Prepayment saver | Interest saved by a part-payment or a tenure cut |
| FD / RD | Quarterly compounding (FD); RD by summing monthly deposits |
| PPF / SSY / EPF | Yearly compounding; **rates from the dated config** |
| Retirement corpus | Expenses after inflation, as a present value of a growing annuity over retirement years |
| Emergency fund | Monthly essential expenses × months chosen (3–12) |
| Term cover (human life value) | Income replacement minus existing cover and assets (shown as a range) |
| Income tax old vs new | **Slabs from the dated config**; shows which regime is lower for the entered numbers |
| Rule of 72 | `years to double ≈ 72 / rate` |
| Debt payoff (avalanche or snowball) | A month-by-month schedule |
| Delay cost | The same goal started now vs N years later |

## 8. Engagement mapping (03 applied)

- **Core counter:** log today's spends. Alternative for beginners: today's lesson.
- **Perfect day:** all of the day's actions done → +20 XP. **Household day:** everyone logged → +30 XP.
- **Level titles:**

  | Level | Title |
  |---|---|
  | 1 | Saver |
  | 2 | Planner |
  | 3 | Budget Pro |
  | 4 | Smart Spender |
  | 5 | Investor |
  | 6 | Compounder |
  | 7 | Wealth Builder |
  | 8 | Money Mentor |
  | 9 | Dhan Rakshak |
  | 10 | Financial Guru |

- **Badges (14-slot template):**

  | Badge | Earned by |
  |---|---|
  | First log | First spend entry |
  | Know your money | Profile done |
  | Family CFO | 3 people in the household |
  | 3 / 7 / 30-day logging streak | Logging streaks |
  | Budget keeper | 7 days under budget |
  | Perfect day | All actions in a day |
  | Perfectionist | 10 perfect days |
  | Household day | Everyone logged in one day |
  | Century | 100 logs |
  | Safety net | Emergency fund complete |
  | Investor | Level 5 |
  | Inspiration | First share |

  Plus the ladder badges (§3), course badges ("Money basics graduate"), and Scam spotter (finished the scam track).
- **Reminders (day plan + money calendar):**

  | Time | Reminder | Tier |
  |---|---|---|
  | 08:30 | Today's budget + lesson | 1 |
  | 14:00 | Log lunch and travel spends | 2 |
  | 20:30 | Log the day; streak at risk | 1 |
  | Salary day | "Pay yourself first": move savings on salary day | 1 |
  | Each SIP date | SIP day | 1 |
  | Bill and EMI dates | Due in 3 days | 1 |
  | 1st of the month | Monthly report + net worth update | 1 |
  | Tax calendar (from config) | Advance-tax instalments, ITR deadline, the last date for tax-saving deposits | 1 |
  | Policy renewal | T−30 and T−7 | 1 |
  | Festival season (by region) | "Festive budget" plan before Diwali, Pujo, weddings | 2 |

- **Smart text examples:**
  - "₹420 left in today's budget, Anupam."
  - "Your emergency fund is at 4.2 of 6 months 🛟."
  - "Your 21-day logging streak ends tonight."
- **Weekly report:** spending by category vs last week, days under budget, lessons done, and change in savings rate.

## 9. Regional layer

- **Festival spending peaks** by state: Pujo (Bengal), Onam (Kerala), Pongal (Tamil Nadu), Diwali and wedding season (north and west). A plan-ahead budget comes 30 days before.
- **State specifics:** stamp duty and registration (home goal), property tax notes, and the state's own small-savings and pension notes where relevant.
- **Language:** lessons, the glossary and scam alerts in English, Hindi and Bengali first; then Marathi, Tamil, Telugu and Gujarati.
- **Cost-of-living hints** by city tier for goal defaults (rent, school fees).

## 10. Sharing (milestones only, never amounts)

| Moment | Card says |
|---|---|
| Logging streak 7 / 30 | "30 days of tracking my money 📒" |
| Course finished | "I finished Money Basics on Paisly 🎓" |
| Ladder step | "Emergency fund done ✅ Step 2 of 8" (no amount) |
| Goal reached | "Goal reached: Home down payment 🏠" (amount hidden unless the person turns it on) |
| Scam spotter | "I can spot money scams. Can you? Take the quiz" (link to the public quiz) |

The **public quiz pages** (scam quiz, "How money-smart are you?") are the main growth engine: shareable, indexable, with no sign-up.

## 11. Data model (additions to the blueprint state)

```ts
MoneyState extends GroupState {
  profile: { incomeBand, monthlyEssentials, dependents, city, state, riskLearning: "careful" | "balanced" | "growth" }
  spends: { [date]: { [personId]: Spend[] } }        // { id, amount, category, note?, at }
  budgets: { [category]: number }                    // monthly
  goals: Goal[]                                      // { id, kind, title, costToday, year, inflation, saved, returnRate, stepUp?, owners[] }
  netWorth: { [yyyymm]: { assets: Item[], liabilities: Item[] } }
  sips: { id, label, amount, day, startedOn }[]      // labels only, no product picks
  bills: { id, label, amount?, day | date, repeat }[]
  policies: { id, kind: "term" | "health" | "vehicle" | "home", insurer, renewal, cover? }[]
  course: { [lessonId]: { done: boolean, score: number, at } }
}
```

The merge rules follow 04 §4. Spends are unioned by id. Net worth: the latest month entry wins. Goals: the latest `updatedAt` wins per goal.

## 12. Screens

1. **Today:**
   - budget left (ring);
   - today's lesson card;
   - log spend (big +);
   - streak;
   - mascot tip.
2. **Learn:** courses, tracks, glossary, scam shield, quizzes.
3. **Plan:** goal rings, add a goal, retirement planner, money ladder progress.
4. **Grow:** net worth chart, savings rate, SIP tracker, simulators.
5. **Household:** people, shared goals, leaderboard (streaks only, never amounts).
6. **Tools:** all calculators (public and indexable, like Fitly's tools).
7. **Account:** sign-in, sync, app lock (on by default for money data), export and delete.

## 13. Phases

| Phase | Scope | Estimate |
|---|---|---|
| **1 · Awareness + calculators** | Fork and re-skin, 16 calculators, 30-day course (EN/HI/BN), spend log + budget, daily loop, badges, reminders, public quizzes, share cards | 3–4 weeks |
| **2 · Future plan** | Goals with rings, retirement planner, money ladder, annual review, "Future me" letter, bills and policy reminders, tax calendar | 2–3 weeks |
| **3 · Growth tracking** | Net worth tracker, savings rate, SIP tracker, the deeper investing track, risk-learning quiz, records vault for policies | 2–3 weeks |
| **4 · Connected and advised** (needs partners) | Account Aggregator import (consented), a SEBI-registered adviser partnership for optional paid personal advice, AMFI-registered distribution partner (optional) | 6–10 weeks |

## 14. Success metrics

- D7 retention ≥ 25%; lesson completion ≥ 60% of starters.
- Logging streak ≥ 7 for ≥ 20% of active users.
- At least 1 goal created by ≥ 50% of users in week 1.
- "Emergency fund" step done by ≥ 10% within 6 months (self-reported).
- Public quiz → sign-up conversion ≥ 8%.

## 15. Reuse map from Fitly

Unchanged: the store, sync, groups, push, service worker, install, share, i18n runtime, regions, and the XP, streak and badge engine. Re-skinned: brand and tokens (a deep blue or teal brand colour keeps gold for rewards), icons (rupee, piggy bank, shield, umbrella, chart, target, house, graduation cap, ring, plane) and the mascot. Replaced: `dailyTasks` → money actions, `analyze` → the money health score (savings rate, emergency months, debt ratio, insurance, goal coverage), calculators, content, nudge templates and badge names.
