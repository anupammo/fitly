# 23 · Clinical review pack (Fitly)

> **For:** the named clinical reviewer (doctor or registered dietitian) in `14-launch-checklist.md` §2.
> **Prepared:** 31 Dec 2026, from the code on the release branch. Every row quotes the app's own English wording and numbers, with the file and line where it lives.

## Purpose

Fitly gives families in India daily health targets, warnings, condition-specific tips, lifestyle risk messages, calculator results, a children's vaccine schedule, growth charts, check-up intervals and blood donation rules. None of it has had clinical sign-off yet. This pack lists every one of those health statements in one place, so that one qualified reviewer can read it in one sitting and approve, change or remove each item before public launch.

## How to review

1. Read each row. Column 2 is exactly what the app shows or uses (text in quotes is shown to users; plain numbers are values the app computes with). `{n}`, `{c}` and similar are filled in with the person's own numbers when shown.
2. In **Approve / Change / Remove**, write **A**, **C** or **R**.
3. For **C**, write the corrected text or number in **Corrected text**, in plain English that a family member can follow. For **R**, a short reason is enough.
4. Rows that say "logic" describe who sees a message or how a number is worked out; please check the rule as well as the words.
5. Start with **Points to look at first** below. These are items that looked worth a closer look while the pack was compiled. They are stated neutrally; they are not conclusions.
6. Sign the block at the end. Sign-off covers the rows you marked A, plus your corrections for rows marked C.

**Languages.** English is the source text. Hindi (`src/lib/i18n-hi.ts`, `content/blog/hi/`) and Bengali (`src/lib/i18n-bn.ts`, `content/blog/bn/`) are translations of it and will be updated from your corrected English. Please review the English only.

**Out of scope for this pack:** the food composition values (calories, protein, vitamins and minerals per food in `src/data/foods.ts` and `src/data/micros.ts`). They have their own dietitian check against IFCT 2017, tracked by the `verified` flag on each row (launch checklist §2). The general disclaimers ("Not medical advice", "In an emergency call 108 (ambulance) or 112") are listed in §12 for completeness.

---

## Interim safety rules already applied (2026-12-31)

Added before your review, to be confirmed, changed or removed:

- **Babies under 2** (age from the full birth date) get only three daily tasks: "Feeds as usual" (breast milk or formula as the doctor advises; no water before 6 months unless the doctor says so), "Floor play, no screens", and bedtime. Sleep target 12–16 h under 1 year and 11–14 h from 1 to 2 years, naps included (`family.ts` `targets`, `dailyTasks`). No water, steps, food, tea, activity-plan or meal-time cards, no food diary; the health score uses sleep only, with a note to see the paediatrician (`TodayApp.tsx`, `CheckinApp.tsx`, `analyze`, `rhythm.ts`).
- **Pregnancy:** no BMI or waist risk cards (`risks.ts`) and no "Reach a healthy weight" plan (`family.ts` `focusFor`). Weight-loss rewards were already off in pregnancy.

## Points to look at first

Each point names the rows it concerns. Stated neutrally for the reviewer to judge.

1. **Babies and toddlers get the same daily targets as children up to 12.** The "child" stage is age 0–12 (`src/lib/family.ts:453-458`). So a baby under 1 is shown "Drink 6 glasses of water" (`family.ts:480`, `:514`), "60 minutes of active play" (`:518`), "Screen time under 2 hours" (`:538`) and "Aim for 9 to 12 hours of sleep" (`:471`, `:535`). The calorie budget for under-4s is 1050 kcal (`src/lib/meals.ts:255`) and the nutrient needs for under-4s are the 1–3 year values (`src/lib/diary.ts:127`). Age is worked out from birth year only (`family.ts:450`). See rows 1.2, 1.3, 1.8, 1.11, 1.14, 10.1.
2. **Sleep hours differ between the app and the blog.** The app uses 9–12 h for every child 0–12, and 7–8 h for everyone 60+ (`family.ts:471`). The blog article `sleep-for-families.md:19-25` says infants 12–16 h, toddlers 11–14 h, pre-school 10–13 h, and 7–8 h for 65+. Rows 1.8, 11.7.
3. **Pregnancy: protein and calories.** Pregnant women get no adult protein target, so the food screen falls back to 0.83 g per kg (`src/lib/daylog.ts:155`), the same as a non-pregnant adult. The calorie budget is a fixed 1900 + 350 kcal at every stage of pregnancy (`meals.ts:260`). Rows 1.15, 1.16, 7.12.
4. **Lifestyle risk messages are not switched off in pregnancy.** `src/lib/risks.ts:144-156` shows "Weight in the obese range… Losing 5% of your weight lowers these risks a lot" and the waist warning to any adult, including pregnant women. The launch checklist (`14-launch-checklist.md` §2) says "No weight-loss target for children or pregnant women". The daily checklist does exclude pregnancy (`family.ts:487`, `:711`). Rows 4.20, 4.21, 4.23.
5. **BP and sugar readings have no pregnancy-specific advice.** A reading of 140/90 in pregnancy gets the general "See a doctor this week" (`risks.ts:165`) and "Several readings this high mean high blood pressure. See a doctor." (`src/lib/readings.ts:25`). Fasting sugar uses the non-pregnant cut-offs 100 and 126 mg/dL (`readings.ts:34-35`, `risks.ts:172-173`). Rows 2.27–2.33, 4.24–4.27.
6. **Home readings use adult ranges for every age.** `readings.ts:20-64` judges pulse, BP, sugar and temperature the same for a toddler as for an adult (pulse over 120 is "Very fast… needs a doctor's check"). The screen says "Typical adult ranges" (`src/components/app/HealthReadings.tsx:66`). Rows 2.27–2.42.
7. **Two different "obese" BMI cut-offs.** Calculators and the health score use ≥ 25 as obese (Consensus Statement for India, 2009; `src/lib/calculators.ts:25`). The risk card calls ≥ 27.5 "Weight in the obese range" and 23–27.4 "Overweight" (`risks.ts:146-149`). Rows 4.20, 5.2.
8. **Pregnancy weight gain uses WHO BMI bands** (IOM 2009: 18.5 / 25 / 30) (`calculators.ts:232-235`), while the rest of the app uses the Asian-Indian bands (23 / 25). A woman with BMI 24 is "Overweight" in the BMI tool but gets the normal-weight gain of 11.5–16 kg. Rows 5.27, 7.10.
9. **Water target and heart disease.** Adults get 8–12 glasses a day (2–3 L; `family.ts:482`), pregnant women 2 more, up to 14 (`:483`), and summer tips add 2 more glasses (`src/lib/regions.ts:239`). There is no change for "Heart condition" or kidney disease, where fluid may be restricted. Also the post-workout tip "add a pinch of salt and lemon to one glass of water" (`regions.ts:251`) is shown to people with high BP. Rows 1.1, 1.4, 4.57, 4.60.
10. **Thyroid tablet timing.** "Keep tea, coffee, calcium and iron 4 hours away from it" (`family.ts:973`) puts tea and coffee in the same 4-hour gap as calcium and iron. Row 3.5.
11. **Alcohol wording.** The title is "Above safe alcohol limits" (more than 7 drinks a week for women, 14 for men), and the same card says "there is no fully safe level" (`risks.ts:196-197`). Row 4.40. **Reworded 2027-01-01:** the title is now "More alcohol than advised"; please confirm.
12. **Daylight message does not match its trigger.** The card says "Under 15 minutes of daylight on most days" but fires on an average under 10 minutes (`risks.ts:193-194`). Row 4.39. **Reworded 2027-01-01:** the card now says "About {n} minutes of daylight a day on average." Please confirm the 10-minute trigger.
13. **Children 4–12 share one nutrient row, and teen iron values.** `diary.ts:127` uses one set of needs for ages 4–12 (iron 13 mg, calcium 600 mg…). ICMR-NIN 2020 has separate 4–6, 7–9 and 10–12 year bands. For teens (`diary.ts:128`) iron is 32 mg for boys and 28 mg for girls; please check these are the intended way round. Rows 10.2, 10.3.
14. **Vaccine schedule details.** Only the first Vitamin A dose is listed (`src/lib/vaccines.ts:222`), not the later doses to age 5. Japanese Encephalitis (given in endemic districts) is not listed. The Hepatitis B and OPV birth doses count as "overdue" only 14 days after birth (`vaccines.ts:249`). HPV is listed as a 2-dose IAP vaccine for girls only (`vaccines.ts:231-232`). Rows 6.1–6.36.
15. **Blood donation rules.** Pregnancy deferral is "Not during pregnancy or for 6 months after delivery" (`src/lib/donate.ts:135`). Age is 18–65 with no rule for first-time donors over 60 (`donate.ts:132-133`). Haemoglobin is not checked in the app. Please confirm against current NBTC guidelines. Rows 9.1–9.6.
16. **Antenatal and pregnancy check-up intervals.** "Pregnancy check-up" is every month throughout (`src/lib/checkups.ts:43`), and the pregnancy thyroid test is every 9 months (`checkups.ts:31`). Rows 8.6, 8.17.
17. **Steps and movement prompts for people with a heart condition or pregnancy.** The step goal does not change for "Heart condition" (`family.ts:495`). The evening warning "No movement logged today. A 20-minute walk now still counts." (`src/lib/alerts.ts:126`) is sent to everyone with a step task, including pregnant women and heart patients (whose care tips say "Only the activity your cardiologist approved"). Rows 1.5, 2.4, 3.6.
18. **Exercise calories are added back to the day's food budget.** "left = calorie goal − eaten + burned" (`daylog.ts:167`, `:185`), including for people trying to lose weight. Row 5.16.

---

## 1. Daily targets by age and sex

Stages: child under 13, teen 13–17, adult 18–59, senior 60+ (`src/lib/family.ts:453-458`). Age = current year − birth year (`family.ts:450`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 1.1 | Water target (logic): child under 9: 6 glasses; child 9–12: 8; teen: 9; adult and senior: 35 ml per kg plus exercise, divided by 250 ml, kept between 8 and 12 glasses | family.ts:479-482 | none (formula in calculators.ts:114) | | |
| 1.2 | Water task: "Drink {n} glasses of water" · "Tap + after every glass (250 ml)" | family.ts:514 | none | | |
| 1.3 | Pregnant: water target + 2 glasses, up to 14 | family.ts:483 | none | | |
| 1.4 | Exercise minutes assumed per activity level for the water target: sedentary 0, light 20, moderate 40, active 60, athlete 90 | family.ts:468 | none | | |
| 1.5 | Step goal (adults and seniors only): pregnant 5,000; senior 6,000; goal "lose weight" or "get fitter" 8,000; others 7,000 | family.ts:494-495 | none | | |
| 1.6 | Steps task: "Walk {n} steps" · "A 20-minute brisk walk is about 2,500 steps"; when pregnant: "Gentle walking, only if your doctor agrees" | family.ts:520-527 | none | | |
| 1.7 | Steps task counts as done at the step goal or 30 minutes of logged activity | diary.ts:189 | none | | |
| 1.8 | Sleep range: child 9–12 h, teen 8–10 h, adult 7–9 h, senior 7–8 h | family.ts:470-472 | none | | |
| 1.9 | Sleep task: "In bed by {time}" · "Aim for {a} to {b} hours of sleep" (bedtime = usual wake-up minus the minimum hours, rounded down to the quarter hour) | family.ts:534-535, 565-572 | none | | |
| 1.10 | Default bedtime when no wake-up time is known: child 21:30, teen 22:30, adult 23:00 | family.ts:566; family.ts:289 | none | | |
| 1.11 | Children and teens: "60 minutes of active play" · "Cycling, running, sport or dance" (done at 60 minutes logged) | family.ts:518; diary.ts:190 | none | | |
| 1.12 | All ages: "5 servings of fruit and vegetables" · "A serving is one fruit or a katori of sabzi" | family.ts:530 | none | | |
| 1.13 | Adults and seniors: "Protein in every meal" · "Try {ideas}" where ideas are: veg "dal, paneer, curd, chana, rajma or soya"; egg "eggs, dal, paneer, curd or chana"; non-veg "eggs, chicken, fish, dal or curd" | family.ts:504-508, 532 | none | | |
| 1.14 | Children and teens: "Screen time under 2 hours" · "Outside school work" | family.ts:538 | none | | |
| 1.15 | Seniors: "5 minutes of balance exercises" · "Stand on one leg holding a chair, heel-to-toe walk" | family.ts:537 | none | | |
| 1.16 | Adults with a sport in their profile: "Your workout or sport" · "30 minutes or more of your routine"; others: "10 minutes of yoga or stretching" · "Surya namaskar, or any stretch routine" | family.ts:539-541; diary.ts:191-193 | none | | |
| 1.17 | Desk workers: "Move every hour at work" · "Stand up and walk for 2 to 5 minutes each hour" | family.ts:542-543 | none | | |
| 1.18 | Adults losing weight, or with diabetes or PCOS: "No sugary drinks or sweets" · "Swap for chaas, nimbu pani without sugar, or fruit" | family.ts:545-546 | none | | |
| 1.19 | Adult calorie target (logic): Mifflin-St Jeor BMR × activity factor, then −500 kcal to lose (not below 1,200 women / 1,500 men) or +300 kcal to gain. Not set for children, teens or pregnancy | family.ts:485-492; calculators.ts:67-73 | Mifflin-St Jeor | | |
| 1.20 | Adult protein target (logic): first number of the range for the goal: senior 1.0 g/kg; losing weight 1.2 g/kg; "get fitter" or "gain" 1.2 g/kg; others 0.8 g/kg | family.ts:490-491; calculators.ts:120-126 | none | | |
| 1.21 | Protein need on the nutrition card when no adult target: children and teens 1 g per kg; pregnant women 0.83 g per kg (30 kg assumed if no weight) | daylog.ts:155 | none | | |
| 1.22 | Calorie budget when there is no adult target: under 4: 1050; 4–6: 1350; 7–9: 1700; 10–12: girls 1950, boys 2100; 13–17: girls 2200, boys 2700; adult fallback women 1900, men 2300, pregnancy + 350 | meals.ts:250-261 | "a rough ICMR-NIN figure" | | |
| 1.23 | Day's carbohydrate need: 55% of calories; fat 28% of calories (shown as a limit); added sugar limit 25 g | daylog.ts:171-174 | none (25 g also cited as WHO in kitchen.ts:171) | | |
| 1.24 | Share of the day's calories per meal: breakfast 25%, tiffin 10%, lunch 30%, evening snacks 10%, dinner 25% | meals.ts:11-17, 147-155 | none | | |
| 1.25 | Default meal times: breakfast 08:00, tiffin 11:00, lunch 13:30, snacks 17:00, dinner 20:30 | meals.ts:12-16 | none | | |
| 1.26 | Healthy weight range shown to adults: BMI 18.5–22.9 | family.ts:497; calculators.ts:33-37 | Consensus Statement for India, 2009 | | |
| 1.27 | Weight milestones (adults, not pregnant): "Lose your first 1 kg"; "Lose {x} kg, 5% of your start weight"; "Reach {kg} kg (BMI under 23)"; gaining: "Gain your first 1 kg"; "Reach {kg} kg (BMI 18.5)" | family.ts:709-722 | none | | |
| 1.28 | Health score parts (adults): BMI score Normal 20, Overweight 12, Underweight 10, Obese 5 (of 20); note "BMI {b} ({label}, Asian cut-offs)" | family.ts:827-831 | Asian cut-offs | | |
| 1.29 | Health score: waist "healthy under 90 cm" (men) / "under 80 cm" (women); 20 points under the limit, 10 up to 10 cm over, 5 beyond | family.ts:832-835 | none | | |
| 1.30 | Health score sleep: full marks inside the sleep range, 12 within 1 hour of it, 5 otherwise; label bands Great ≥ 80, "Good, room to grow" ≥ 60, "Needs attention" below | family.ts:851, 891-895 | none | | |
| 1.31 | Health score note: "Add your waist size for a more accurate score." | family.ts:885 | none | | |
| 1.32 | Health score note for under 18: "Adult BMI does not apply under 18. Ask your paediatrician to plot height and weight on a growth chart." | family.ts:886 | none | | |
| 1.33 | Default wake 06:30; default work hours 09:30–18:30 (students 08:00–14:00) | family.ts:281-294 | none | | |

## 2. Warnings and their trigger thresholds

Warnings ring with a tone and vibration and can come as notifications (`src/lib/alerts.ts`). Quiet hours default 22:30–07:00 (`alerts.ts:28`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 2.1 | Alert levels: "Gentle" "A quiet note only when you are far behind"; "Firm" "Warnings with sound and vibration, and follow-up notifications" (default); "Strict" "Frequent warnings that stay on screen until you act". Same warning repeats after 240 / 120 / 45 minutes | alerts.ts:15-19, 28, 143 | none | | |
| 2.2 | Water: "You're behind on water: {c} of {g} glasses. Drink one now." when 2 or more glasses behind the expected share of the waking day (more serious at 4 behind) | alerts.ts:110-116 | none | | |
| 2.3 | Fruit and veg: "Only {c} of {g} fruit and vegetable servings. Add a salad or a fruit." when under 2 by 14:00 or under 4 by 20:00 | alerts.ts:117-122 | none | | |
| 2.4 | Protein: "No protein ticked yet. Add dal, curd, paneer, chana or eggs to your next meal." after 15:00 | alerts.ts:123 | none | | |
| 2.5 | Movement: "No movement logged today. A 20-minute walk now still counts." after 18:30 (more serious after 20:30), for anyone with a step, play, workout or stretch task | alerts.ts:124-126 | none | | |
| 2.6 | Medicines: "Medicines not ticked yet. Take them exactly as prescribed." after 11:00 (more serious after 21:00) | alerts.ts:127 | none | | |
| 2.7 | Blood sugar (diabetes): "Blood sugar not noted today. Check it and note the reading." after 19:00 | alerts.ts:128 | none | | |
| 2.8 | Meals: "Lunch not recorded yet. When did you eat? Or mark it skipped." / same for dinner, from 30 minutes after the usual time; more serious after 3 hours | alerts.ts:130-136; mealCheck.ts:244 | none | | |
| 2.9 | Bedtime: "Bedtime in {n} minutes. Screens off and lights low." in the last 30 minutes before bed | alerts.ts:137-138 | none | | |
| 2.10 | A warning becomes more serious if the same task was missed yesterday | alerts.ts:100-108 | none | | |
| 2.11 | Follow-up notifications (firm and strict): "Are you keeping up with water?" 15:30; "Fruit and vegetables check" 19:45; "Have you moved today?" 19:00; strict adds "Water check" 12:30 and 18:00, "Medicines check" 11:00, "Bedtime soon" 30 min before bed | alerts.ts:174-187 | none | | |
| 2.12 | Notification text: "⚠️ You're behind on water: {c} of {g} glasses. Drink one now 💧" / "⚠️ {left} glasses of water still to go, {name}. Have one now 💧" | nudges.ts:71 | none | | |
| 2.13 | "⚠️ Only {fv} of {fg} fruit and vegetable servings today. Add a salad or a fruit 🥗" (sent when under 4 at 19:45) | nudges.ts:72, 143-144 | none | | |
| 2.14 | "⚠️ No movement logged today, {name}. A 20-minute walk now still counts 🏃" | nudges.ts:73 | none | | |
| 2.15 | "⚠️ Medicines not ticked yet. Take them exactly as prescribed 💊" | nudges.ts:74 | none | | |
| 2.16 | "🌙 Bedtime in 30 minutes. Screens off, lights low" | nudges.ts:75 | none | | |
| 2.17 | Water nudges: "Only {c} of {g} glasses so far. Drink one now 💧" / "Your body needs water: {left} glasses to go today 💧" (expected share counted from 07:00 over 14 hours) | nudges.ts:55, 108 | none | | |
| 2.18 | "Lunch time 🍛 Half plate sabzi, a katori of dal, then rice or roti. Log it" / "Lunch tip: start with salad or curd, then your thali 🥗 Log it" | nudges.ts:58-61 | none | | |
| 2.19 | "Chai time ☕ Swap biscuits for roasted chana or a fruit" / "4 pm hunger? A handful of nuts beats namkeen 🥜" | nudges.ts:62 | none | | |
| 2.20 | "Dinner by 8:30 helps you sleep better 🌙 Keep it light and log it" / "Light dinner tonight: dal, sabzi and 2 rotis 🌙" (sent to everyone at 20:15) | nudges.ts:63; family.ts:257 | none | | |
| 2.21 | "Did you move today? 20 minutes of walking counts. Log it 🏃" / "Workout time 💪 Even 15 minutes helps. Log it when done"; after a workout "Workout logged 💪 Proud of you! Stretch for 5 minutes tonight" | nudges.ts:68-70 | none | | |
| 2.22 | "Rise and shine {name}! Start with a glass of water, then log your sleep 💧" | nudges.ts:49 | none | | |
| 2.23 | Daily reminders: "Breakfast with protein" 08:30; "Evening walk: 20 minutes" 18:30; "Wind down: screens off, bed soon" 22:30; "Water break: drink a glass" 10:30 and 15:30; "Healthy snack time" 17:00; "Light dinner tonight, then log it" 20:15 | family.ts:241-259 | none | | |
| 2.24 | Check-in reminders: "Desk break: stand up and walk for 5 minutes" (mid work day); "Good morning! How did you sleep? Log your bedtime and wake-up" | family.ts:306, 314 | none | | |
| 2.25 | Mascot lines: "Working late? Keep water nearby and stand up for 2 minutes every hour."; "Good morning, {name}! Start with a glass of water." | family.ts:1174, 1179 | none | | |
| 2.26 | Medicine reminders: "Time for your medicine: {name dose} (before food / after food / with food)"; missed dose note "Missed? Take it now if your doctor allows" | dayplan.ts:143, 195; components/app/MedsCard.tsx:95 | none | | |
| 2.27 | Home BP "Very high": 180 or more systolic, or 120 or more diastolic: "Sit quietly for 5 minutes and measure again. If it stays this high, or with chest pain, breathlessness, weakness or a bad headache, go to a hospital now." | readings.ts:24 | "common adult reference ranges" (readings.ts:1) | | |
| 2.28 | Home BP "High": 140/90 or more: "Several readings this high mean high blood pressure. See a doctor." | readings.ts:25 | as above | | |
| 2.29 | Home BP "Raised": 130/80 or more: "Cut salt, walk daily and check again this week." | readings.ts:26 | as above | | |
| 2.30 | Home BP "Low": under 90 systolic or under 60 diastolic: "Drink water and sit down. If you feel faint, see a doctor." | readings.ts:27 | as above | | |
| 2.31 | Blood sugar "Low": under 70 mg/dL: "Have sugar, juice or glucose now and check again in 15 minutes." | readings.ts:32 | as above | | |
| 2.32 | Fasting sugar "High": 126 or more: "Fasting sugar of 126 or more twice suggests diabetes. See a doctor." | readings.ts:34 | as above | | |
| 2.33 | Fasting sugar "Pre-diabetes range": 100–125: "Walk after meals, cut sweets and refined flour, and recheck in 3 months."; under 100 "Normal" (same for people with diabetes and in pregnancy) | readings.ts:35-36 | as above | | |
| 2.34 | Random/after-meal sugar "Very high": 300 or more: "See a doctor today, especially with thirst, vomiting or drowsiness." | readings.ts:38 | as above | | |
| 2.35 | Random/after-meal sugar "High": 200 or more: "This is high. See a doctor for a proper test." | readings.ts:39 | as above | | |
| 2.36 | After-meal sugar "Raised": 140 or more: "Two hours after a meal it should be under 140." | readings.ts:40 | as above | | |
| 2.37 | Pulse "Very fast" over 120 / "Very slow" under 45: "At rest this needs a doctor's check, sooner with dizziness or chest pain."; "Fast" over 100 / "Slow" under 55: "Rest 5 minutes and measure again." (same for children) | readings.ts:43-46 | as above | | |
| 2.38 | SpO2 under 92%: "Oxygen below 92% needs a doctor now."; 92–94%: "Measure again with warm hands, sitting still. If it stays low, see a doctor." | readings.ts:47-50 | as above | | |
| 2.39 | Temperature 103 °F or more "High fever": "See a doctor today. Paracetamol, fluids and rest meanwhile." (same text for children) | readings.ts:52 | as above | | |
| 2.40 | Temperature 100.4 °F or more "Fever": "Rest and drink fluids. See a doctor if it lasts more than 2 days." | readings.ts:53 | as above | | |
| 2.41 | Temperature under 95 °F "Too cold": "Warm up and see a doctor." | readings.ts:54 | as above | | |
| 2.42 | Waist reading: 10 cm or more over the limit "High belly fat": "A large waist raises the risk of diabetes and heart disease more than weight alone."; at the limit "Above the healthy limit": "For Indians, aim for under {80 or 90} cm." | readings.ts:56-61 | "South Asian cut-offs" | | |
| 2.43 | Readings screen note: "Typical adult ranges. One reading is not a diagnosis; see a doctor about a pattern." | components/app/HealthReadings.tsx:66 | none | | |
| 2.44 | Accepted reading ranges (anything outside is refused as a typing error): BP systolic 50–260, diastolic 30–160; sugar 20–700; pulse 25–250; SpO2 50–100; temperature 90–110 °F; waist 30–200 cm | medical.ts:157-168 | none | | |
| 2.45 | Emergency line on the sugar task: "Sugar above 300 mg/dL with vomiting or drowsiness, or below 70 with sweating, shaking or confusion: get help now." | components/app/TaskSheet.tsx:43 | none | | |
| 2.46 | Emergency line on the medicines task: "Chest pain, fainting, trouble breathing or sudden weakness on one side: get help now. Don't wait." | TaskSheet.tsx:44 | none | | |
| 2.47 | Emergency line on the salt task: "BP above 180/120 with headache, chest pain or blurred vision: get help now." | TaskSheet.tsx:45 | none | | |
| 2.48 | Emergency line on workout / steps: "Chest pain, dizziness or unusual breathlessness while exercising: stop and get help." / "…while walking: stop and get help." | TaskSheet.tsx:46-47 | none | | |
| 2.49 | After a session: "Sharp pain, chest pain or dizziness? Stop, rest and see a doctor if it continues" | dayplan.ts:126 | none | | |

## 3. Condition-specific advice

Conditions a profile can pick: "Diabetes or pre-diabetes", "High blood pressure", "Thyroid", "PCOS / PCOD", "Heart condition", "Pregnant" (`family.ts:35-42`; PCOS and Pregnant offered for women only, `components/app/MemberForm.tsx:197`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 3.1 | Diabetes card: "Keep blood sugar steady" · "Small daily habits make the biggest difference to sugar control." · "Take medicines at the same time every day" · "Pair carbs with protein; prefer millets and whole grains" · "Walk 10 to 15 minutes after meals" · "Check sugar as your doctor advised and keep a record" | family.ts:968-969 | none | | |
| 3.2 | Diabetes task: "Check and note blood sugar" · "As often as your doctor advised"; why: "Noting your blood sugar shows what works and helps your doctor adjust treatment." · tips "Test at the same times each day." "Write down what you ate before a high reading." | family.ts:558; TaskSheet.tsx:37 | none | | |
| 3.3 | BP card: "Keep blood pressure in check" · "Salt, stress and inactivity push blood pressure up." · "Under 1 teaspoon (5 g) of salt a day, counting pickle, papad and namkeen" · "30 minutes of walking on most days" · "Check BP at home weekly at the same time" · "Never stop BP tablets without asking your doctor" | family.ts:970-971 | none | | |
| 3.4 | BP task: "Low salt today" · "Under 1 teaspoon in total; go easy on pickle, papad and namkeen"; why "Less salt lowers blood pressure and protects the heart and kidneys." · tips "Taste before adding salt." "Go easy on pickle, papad and namkeen." | family.ts:559; TaskSheet.tsx:38 | none | | |
| 3.5 | Thyroid card: "Manage thyroid" · "Thyroid tablets work best when taken the same way every day." · "Take the tablet on an empty stomach, 30 to 60 minutes before breakfast" · "Keep tea, coffee, calcium and iron 4 hours away from it" · "Test TSH as often as your doctor advises" | family.ts:972-973 | none | | |
| 3.6 | Heart card: "Protect your heart" · "Daily routine matters as much as medicine for heart health." · "Medicines exactly as prescribed" · "Only the activity your cardiologist approved" · "Avoid smoking and second-hand smoke" · "Seek help at once for chest pain or breathlessness" | family.ts:976-977 | none | | |
| 3.7 | PCOS card: "Support PCOS with lifestyle" · "Regular exercise and steady meals improve PCOS symptoms." · "150 minutes of exercise a week, with strength work twice" · "Protein and fibre in every meal; fewer sweets and refined flour" · "Sleep 7 to 9 hours at regular times" | family.ts:974-975 | none | | |
| 3.8 | Pregnancy card: see 7.9 | family.ts:978-981 | | | |
| 3.9 | Medicines task for any condition except PCOS: "Medicines on time" (pregnancy alone: "Prenatal vitamins as prescribed") · "Exactly as your doctor prescribed"; why "Taking medicines on time keeps your condition under control." · tips "Keep them next to your toothbrush." "Set a reminder for each dose." | family.ts:548-557; TaskSheet.tsx:36 | none | | |
| 3.10 | Diabetes or PCOS, when picking fruit or drinks: high-sugar items (mango, grapes, chikoo, dates, litchi, banana, sweet potato, orange juice, sugarcane juice, sweet corn and sweets) marked "Small portion: raises blood sugar fast"; guava, amla, jamun, pear, apple, orange, cucumber, karela sabzi, kachumber and sprouts salad ranked higher | diary.ts:46, 89-95 | none | | |
| 3.11 | High BP: potassium-rich foods ranked higher; aloo posto, sambar and rasam marked "Go easy on salt in this dish" | diary.ts:96-99 | none | | |
| 3.12 | Diabetes: "With diabetes, tea and coffee are best without sugar or jaggery" | kitchen.ts:177 | none | | |
| 3.13 | Shopping list: diabetes or PCOS adds "Millets (ragi, jowar or bajra)" 1 kg and "Oats" 500 g; BP or heart adds "Bananas and leafy greens (potassium)" 1 dozen; pregnancy adds "Milk" 7 L | shopping.ts:91-108 | none | | |
| 3.14 | Missed medicines risk (under 80% of doses over 2 weeks, at least 6 due): BP: "Uncontrolled blood pressure", "Stroke", "Heart attack"; diabetes: "Uncontrolled sugar", "Kidney, eye and nerve damage"; otherwise "The illness not being controlled" · "Keep medicines next to the toothbrush or tea, and use Fitly's dose reminders." · "Side effects? Tell your doctor instead of stopping." | risks.ts:136-141 | none | | |
| 3.15 | Water for people with a heart condition or kidney disease: no change from the standard 8–12 glasses (see Points 9) | family.ts:482 | none | | |

## 4. Lifestyle risk messages and tips

Risk cards use the last 14 days and need at least 4 days of logs (`src/lib/risks.ts:11-12`). Screen note: "From the last {n} days of logs, your profile and readings. These are risk signals, not a diagnosis." (`components/app/RiskInsights.tsx:26`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 4.1 | "Too little sleep" (high) when average sleep is more than 1 h under the minimum: "You slept {h} hours a night on average over {n} nights." · linked with "High blood pressure", "Weight gain", "Type 2 diabetes", "Weaker immunity", "Low mood and anxiety", "Road and work accidents" · "Go to bed 30 minutes earlier this week and keep phones out of the bed." · "Loud snoring, gasping at night or daytime sleepiness can mean sleep apnoea: see a doctor." | risks.ts:43-51 | none | | |
| 4.2 | "Slightly short sleep" (watch) when under the minimum: "You slept {h} hours a night on average; aim for {need}." · "Tiredness", "Sugar cravings and weight gain", "Poor focus" · "Keep the same bedtime every night, weekends too." | risks.ts:52-53 | none | | |
| 4.3 | "Late nights" (adults; bed after 12:30 am on half the nights or more): "You went to bed after 12:30 am on {n} of {d} nights." · "Weight gain", "Acidity", "Higher blood sugar", "Low mood" · "Dim screens an hour before bed and move bedtime 15 minutes earlier each week." | risks.ts:55-62 | none | | |
| 4.4 | "Very little walking" (high; under 4,000 steps a day average, age 5+): "You walked {n} steps a day on average." · "Heart disease", "Type 2 diabetes", "Weight gain and belly fat", "Weak muscles and bones", "Joint pain", "Low mood" · "Add a 10-minute walk after lunch and dinner. That alone is about 2,000 steps." | risks.ts:65-72 | none | | |
| 4.5 | "Below your walking goal" (under 70% of goal): "You walked {n} steps a day; your goal is {g}." · "Weight gain", "Higher blood sugar", "Stiff joints" · "Take stairs, walk while on calls, and get off a stop early." | risks.ts:73-74 | none | | |
| 4.6 | "Sitting most of the day" (desk job and under half of 150 min/week exercise): "Desk work and only {n} minutes of exercise in 2 weeks." · "Back and neck pain", "Heart disease", "Diabetes", "Blood clots in the legs" · "Stand up and walk for 2 minutes every hour. Aim for 150 minutes of exercise a week." | risks.ts:76-77 | none | | |
| 4.7 | "Not drinking enough water" (under 60% of goal): "About {n} glasses a day; you need {g}." · "Kidney stones", "Urine infections", "Constipation", "Headaches and tiredness" · "Keep a filled bottle in sight and drink a glass with every meal." | risks.ts:80-84 | none | | |
| 4.8 | "Few fruits and vegetables" (under 3 servings a day): "About {n} servings a day; aim for 5." · "Constipation", "High cholesterol", "Weaker immunity", "Higher risk of bowel cancer" · "Add one seasonal fruit a day and a katori of sabzi or salad to lunch." | risks.ts:87-93 | none | | |
| 4.9 | "Low protein" (under 70% of need): "About {n} g a day, {p}% of what you need." · "Muscle loss and weakness", "Slow healing", "Weaker immunity", "Hair fall" · "Add dal, paneer, curd, eggs, chana or soya to each meal." | risks.ts:99-101 | none | | |
| 4.10 | "Low iron in food" (under 60%; high for women 12–50, watch otherwise): "About {p}% of the iron you need." · "Anaemia", "Tiredness and breathlessness", "Poor focus" · "Eat green leafy sabzi, rajma, chana, jaggery or meat, with lemon or amla for vitamin C. Skip tea with meals." · "Tired and pale? Ask for a haemoglobin test." | risks.ts:102-104 | none | | |
| 4.11 | "Low calcium" (under 60%): "About {p}% of the calcium you need." · "Weak bones (osteoporosis)", "Fractures in later life", "Muscle cramps" · "Add curd, milk, paneer, ragi or sesame daily, and 15 minutes of morning sun." | risks.ts:105-107 | none | | |
| 4.12 | "Low fibre" (under 60%): "About {p}% of the fibre you need." · "Constipation and piles", "Blood sugar spikes", "High cholesterol" · "Swap maida for whole wheat or millets, and keep the skins on fruit." | risks.ts:108-110 | none | | |
| 4.13 | "Skipping meals" (4 or more in 2 weeks): "{n} meals skipped in 2 weeks." · "Acidity and gastritis", "Overeating later and weight gain", "Blood sugar swings", "Low energy" · "Keep a quick option ready: fruit, roasted chana, or curd with poha." | risks.ts:130-131 | none | | |
| 4.14 | "Dinner close to bedtime" (within 2 h of bed on 4 or more days): "Dinner within 2 hours of bed on {n} days." · "Acid reflux", "Poor sleep", "Weight gain", "Higher morning sugar" · "Finish dinner 2 to 3 hours before bed; keep it lighter than lunch." | risks.ts:132-133 | none | | |
| 4.15 | "Missed medicines": see 3.14 | risks.ts:136-141 | | | |
| 4.16 | "Low mood on many days" (low on 4+ days and half the days): "Low mood on {n} of {d} days." · "Depression", "Poor sleep", "Overeating or not eating", "Heart disease over time" · "Talk to someone you trust today, get daylight and a walk, and keep a regular sleep time." · "Feeling low for 2 weeks or more is common and treatable. Tele-MANAS is free and private: call 14416." | risks.ts:181-183 | Tele-MANAS 14416 | | |
| 4.17 | "High stress": "High stress on {n} of {d} days." · "High blood pressure", "Heart disease", "Acidity and IBS", "Poor sleep", "Anxiety" · "Try 5 minutes of slow breathing (4 seconds in, 6 out) twice a day, and a walk without your phone." | risks.ts:184-186 | none | | |
| 4.18 | "Lots of screen time" (4 h or more a day outside work or study): "About {n} hours a day outside work or study." · "Poor sleep", "Eye strain", "Neck and back pain", "Less movement and weight gain" · "No screens in the last hour before bed, and the 20-20-20 rule: every 20 minutes look 20 feet away for 20 seconds." | risks.ts:187-190 | none | | |
| 4.19 | (see 4.39) | | | | |
| 4.20 | BMI 27.5 or more (adults, including pregnant women): "Weight in the obese range" (high) · "BMI {b}. For Indians, 23 or more is overweight." · "Type 2 diabetes", "High blood pressure", "Heart disease", "Fatty liver", "Knee pain", "Sleep apnoea" · "Losing 5% of your weight lowers these risks a lot. Start with portion size and daily walks." · "Ask for sugar, cholesterol and liver tests." | risks.ts:144-147 | none | | |
| 4.21 | BMI 23–27.4: "Overweight" · "BMI {b}. For Indians, 23 or more is overweight." · "Type 2 diabetes", "High blood pressure", "Fatty liver" · "Smaller portions of rice and roti, more sabzi and protein, and 30 minutes of walking." | risks.ts:148-149 | none | | |
| 4.22 | BMI under 18.5: "Underweight" · "BMI {b}." · "Anaemia", "Weak bones", "Low immunity", "Tiredness" · "Eat 3 meals and 2 snacks with protein: nuts, milk, eggs, paneer, dal." | risks.ts:150-151 | none | | |
| 4.23 | Waist 80 cm (women) / 90 cm (men) or more ("high" at 10 cm over): "Belly fat" · "Waist {w} cm; for Indians aim under {l} cm." · "Type 2 diabetes", "Heart disease", "Fatty liver" · "Walk daily, cut sugar and fried snacks; belly fat drops first with exercise." | risks.ts:153-156 | none | | |
| 4.24 | BP average of last 3 readings 140/90 or more: "High blood pressure readings" · "Your last {n} readings average {r}." · "Stroke", "Heart attack", "Kidney damage", "Eye damage" · "Under 1 teaspoon of salt a day (count pickle, papad, namkeen), walk daily, sleep well." · "See a doctor this week. Do not start or stop tablets on your own." | risks.ts:159-165 | none | | |
| 4.25 | BP average 130/80 or more: "Blood pressure on the high side" · "High blood pressure later", "Heart disease" · "Less salt, more walking, and check again in 2 weeks." | risks.ts:166-167 | none | | |
| 4.26 | Fasting sugar average (last 3) 126 or more: "High fasting sugar" · "Fasting sugar averages {v} mg/dL." · "Diabetes", "Heart disease", "Kidney, eye and nerve damage" · "Walk after every meal and cut sweets, sugary tea and maida." · "See a doctor and ask for an HbA1c test." | risks.ts:169-172 | none | | |
| 4.27 | Fasting sugar average 100–125: "Sugar in the pre-diabetes range" · "Type 2 diabetes within a few years" · "Pre-diabetes often reverses: lose a little weight and walk 30 minutes a day." | risks.ts:173 | none | | |
| 4.28 | "Irregular periods": see 7.4 | risks.ts:198-200 | | | |
| 4.29 | "Smoking or tobacco" (high): "You use tobacco." · "Heart attack and stroke", "Lung, mouth and throat cancer", "COPD", "TB" · "Call the free national quitline 1800-11-2356. Risk starts dropping within weeks of quitting." · "Ask your doctor about nicotine patches or gum." | risks.ts:204-205 | quitline 1800-11-2356 | | |
| 4.30 | "Frequent alcohol" (high; profile says "often"): "You drink often." · "Fatty liver and cirrhosis", "High blood pressure", "Several cancers", "Accidents" · "Keep at least 3 alcohol-free days a week and never drink and drive." | risks.ts:206-207 | none | | |
| 4.31 | "Runs in the family" (adults): "Close family have: {list}." · "It raises your risk, but daily habits decide a lot of it. Start check-ups earlier than others." | risks.ts:208-212 | none | | |
| 4.32 | "Check-ups overdue": "{n} routine check-ups are overdue." · "Silent problems found late" · "Book one visit and ask for the overdue tests." | risks.ts:216-217 | none | | |
| 4.33 | Empty state: "No warning signs in the last 2 weeks. Keep it up!" | components/app/RiskInsights.tsx:27 | none | | |
| 4.34 | Weekly insight: "You slept {n} h a night this week" · "Aim for {a} to {b} hours. To wake up on time, be in bed by {time}." | habits.ts:78-85 | none | | |
| 4.35 | "Late nights: {n} this week" · "Going to bed after midnight cuts deep sleep. Start winding down 30 minutes earlier tonight."; "Your bedtime changes a lot" · "Going to bed within the same 30 minutes every night, weekends too, makes sleep deeper and mornings easier." | habits.ts:86-89 | none | | |
| 4.36 | Sitting 7 h or more: "You sit about {n} hours a day" · "Stand up and walk for 5 minutes every hour, take calls standing and use the stairs. It protects your back, sugar and heart."; desk job: "A 5-minute walk every hour at work burns more than one long walk and keeps your back healthy." | habits.ts:91-92, 108-109 | none | | |
| 4.37 | Work 10 h or more: "Long days: about {n} hours of work" · "Block 30 minutes for a walk or your sport, eat on time, and keep screens off before bed." | habits.ts:93-94 | none | | |
| 4.38 | Adults with no sport: "Pick a sport or workout you enjoy" · "Badminton, cricket, yoga, the gym or a brisk walk: 30 minutes, 3 days a week." | habits.ts:106-107 | none | | |
| 4.39 | "Little time outdoors" (fires when the average is under 10 minutes on 5+ days): "Under 15 minutes of daylight on most days." · "Vitamin D deficiency", "Weak bones and muscle aches", "Low mood" · "15 to 20 minutes of morning sun on arms and face, most days." · "Aches and tiredness? Ask about a vitamin D test." | risks.ts:191-194 | none | | |
| 4.40 | "Above safe alcohol limits" (high) at more than 7 drinks a week (women) / 14 (men): "About {n} drinks a week." · "Fatty liver and cirrhosis", "High blood pressure", "Several cancers", "Accidents" · "Set alcohol-free days and halve the amount; there is no fully safe level." | risks.ts:195-197 | none | | |
| 4.41 | Sleep score: length 40 points (13 lost per hour outside the range); bedtime 20 (full by 21:30 child / 22:30 teen / 23:00 adult); steady routine 20; rested 20. Grades: Great 85+, Good 70+, Fair 50+, "Needs care" | rhythm.ts:11-16, 44-77 | none | | |
| 4.42 | Meal-timing score: breakfast within 2 h of waking full marks; gaps over 6 h lose points ("A {n} h gap: add a tiffin or snack"), gaps under 90 min lose points; dinner 3 h or more before bed full marks, under 1 h none; dinner after 22:00 capped | rhythm.ts:130-173 | none | | |
| 4.43 | "Sleep score {n} this week" · "Pick one fix tonight: the same bedtime, screens off 30 minutes before, and no tea or coffee after 4 pm." | rhythm.ts:221-222 | none | | |
| 4.44 | "Weekend catch-up sleep" · "Sleeping much longer at weekends means you're short in the week. Go to bed 20 minutes earlier on weekdays." | rhythm.ts:223-224 | none | | |
| 4.45 | "Breakfast skipped {n} times" · "Even a quick breakfast helps: a glass of sattu, a banana with peanuts, poha or two idlis within 2 hours of waking." | rhythm.ts:225-226 | none | | |
| 4.46 | "Late dinners: {n} this week" · "Eating close to bedtime upsets sleep and sugar. Try dinner 2 to 3 hours before bed, and a lighter plate at night." | rhythm.ts:227-228 | none | | |
| 4.47 | "Meal times change a lot" · "Eating at about the same times each day keeps hunger, energy and blood sugar steady. Set meal reminders to help." | rhythm.ts:229-230 | none | | |
| 4.48 | Focus "Build a healthy weight" (BMI under 18.5): "BMI {b} is under 18.5. Gaining {x} kg brings you into the healthy range." · "Add one extra snack a day: a banana shake, peanut chikki or a handful of nuts" · "Include {protein ideas} in every meal" · "Strength exercise 3 days a week so the weight you gain is muscle" · "Weigh yourself once a week and log it here" | family.ts:903-913 | none | | |
| 4.49 | Focus "Reach a healthy weight": "BMI {b} is above the Asian healthy limit of 22.9. Losing {x} kg brings you into the healthy range." · "Week 1: fill half your plate with sabzi or salad at lunch and dinner" · "Week 2: swap one roti or one serving of rice for an extra katori of dal or curd" · "Week 3: walk 10 minutes after each main meal" · "Every week: weigh yourself on the same day and log it; aim for 0.5 kg a week" | family.ts:914-923 | Asian cut-off | | |
| 4.50 | Focus "Trim belly fat": "A waist of {w} cm raises the risk of diabetes and heart disease for Indians." · "Cut fried snacks and sweets to twice a week" · "Brisk walk 30 minutes, 5 days a week" · "Sleep 7 or more hours; short sleep adds belly fat" · "Measure your waist every 2 weeks at the navel" | family.ts:925-930 | none | | |
| 4.51 | Focus for children: "Play 60 minutes a day" · "Children need an hour of active play every day for strong bones, focus and sleep." · "Start with 20 minutes outdoors after school" · "Make it a family game: badminton, cycling or a dance-off" · "Swap one hour of screens for play on weekends" | family.ts:932-933 | none | | |
| 4.52 | Focus "Move more every day": "Your goal is {n} steps. Regular walking lowers blood pressure, sugar and stress." · "Week 1: a 15-minute walk after dinner" · "Week 2: reach 5,000 steps a day; take stairs, walk while on calls" · "Week 3: add 2 days of 20-minute strength work (squats, wall push-ups)" · "Week 4: hit {n} steps on 5 days" | family.ts:934-943 | none | | |
| 4.53 | Focus "Sleep {a} to {b} hours": "Good sleep controls hunger, mood, immunity and recovery." · "Fix one wake-up time, weekends too" · "Screens off 30 minutes before bed" · "No tea or coffee after 4 pm" · "Keep the room dark and cool" | family.ts:944-949 | none | | |
| 4.54 | Focus "Drink {n} glasses a day": "Indian summers and long commutes dehydrate you faster than you notice." · "One glass as soon as you wake up" · "Keep a 1-litre bottle on your desk and refill it twice" · "One glass before every meal" | family.ts:950-955 | none | | |
| 4.55 | Focus "Eat a balanced Indian plate": "Half vegetables, a quarter protein and a quarter grains keeps energy steady." · "Add one seasonal fruit to breakfast" · "A katori of sabzi or salad with lunch and dinner" · "Protein in every meal: {ideas}" · "Prefer millets, whole-wheat roti or brown rice" | family.ts:956-961 | none | | |
| 4.56 | Task "why" texts: water "Water keeps energy, focus and digestion steady, and protects the kidneys, more so in Indian summers."; steps "Walking every day lowers the risk of diabetes, heart disease and weight gain."; fruit/veg "Fruit and vegetables give vitamins, minerals and fibre that protect the heart and gut and keep blood sugar steady." (tip "Eat whole fruit rather than juice."); protein "Protein at every meal keeps you full, builds muscle and helps children grow."; sleep "Good sleep repairs the body, controls appetite and lifts mood."; balance "Balance exercises prevent falls, the most common cause of injury after 60." (tip "Stand on one leg holding a chair for 30 seconds each side."); screen "Less screen time means better sleep, eyesight and more time to play."; stretch "Stretching and yoga ease back pain, stiffness and stress."; breaks "Sitting for hours slows blood flow and harms the back; short breaks undo much of it."; no sugar "Sugary drinks and sweets push up weight and blood sugar without filling you up." | TaskSheet.tsx:24-35 | none | | |
| 4.57 | Region tips, April–June (not hill states): "Summer heat: drink 2 extra glasses of water, and add nimbu pani or chaas without sugar"; "Hot afternoons: walk early in the morning or after sunset, not between 12 and 3" | regions.ts:238-241 | none | | |
| 4.58 | Monsoon: "Monsoon: drink boiled or filtered water and skip cut fruit from roadside stalls"; "Rainy day? 20 minutes indoors counts: spot jogging, squats, skipping or yoga" | regions.ts:242-245 | none | | |
| 4.59 | Winter: "Winter: get 15 minutes of morning sun for vitamin D"; "Cold days make us drink less. Keep a bottle of warm water nearby"; hills: "In the hills, keep drinking water even when you don't feel thirsty" | regions.ts:246-250 | none | | |
| 4.60 | Humid states (shown to everyone, including people with high BP): "Humid weather means more sweat: add a pinch of salt and lemon to one glass of water after a workout" | regions.ts:251 | none | | |
| 4.61 | Rice states: "Rice is your staple: fill half the plate with vegetables and dal, and keep rice to one cup"; "Try red or brown rice, or mix in millets, twice a week". Wheat states: "Make rotis from mixed atta (wheat with jowar, bajra or ragi) for more fibre"; "Go easy on ghee on rotis and parathas: one teaspoon is enough" | regions.ts:254-262 | none | | |
| 4.62 | Fish states (regardless of diet): "Fish 2 to 3 times a week is great for the heart. Choose curry or steamed over fried"; "Mustard or coconut oil is fine, but keep it to 3 to 4 teaspoons per person a day" | regions.ts:263-266 | none | | |
| 4.63 | Festivals: "Festive season: enjoy sweets in small pieces, and take a walk after big meals"; "Sankranti and Pongal treats: share the til laddoos, one is enough"; "Holi: keep a water bottle with you, and enjoy thandai in a small cup" | regions.ts:269-273 | none | | |
| 4.64 | Tea and coffee caffeine limits: under 18: 100 mg; pregnant: 200 mg; adults 400 mg: "About {n} mg caffeine a day is above the {cap} mg limit. Try one cup less, or swap one for green tea". Caffeine per cup: tea 40, black tea 45, green tea 30, coffee with milk 80, filter coffee 100, black coffee 95 mg | kitchen.ts:104-113, 167-170 | none | | |
| 4.65 | Under 12 with any tea or coffee: "Children are better off with milk, haldi doodh or sattu than tea or coffee" | kitchen.ts:169 | none | | |
| 4.66 | "{g} g of added sugar a day from tea and coffee alone: WHO advises under 25 g. Cut half a spoon per cup" | kitchen.ts:171 | WHO | | |
| 4.67 | "Tea or coffee with meals cuts the iron you absorb from food. Have it an hour before or after"; "Caffeine after dinner can keep you awake. Try haldi doodh or warm water instead" | kitchen.ts:173-176 | none | | |
| 4.68 | Water choices: tea and coffee count as water, with note "Counts, but keep tea and coffee to 2 or 3 cups"; drinks counted as a glass of water include coconut water, nimbu pani, chaas, teas, coffees, haldi doodh, sattu drinks and toned milk | diary.ts:42-43, 111-113 | none | | |
| 4.69 | After 20 minutes or more of sport: extra water 1 glass per 30 minutes (at least 1); refuel ideas banana, chaas, coconut water, sprouts salad, boiled egg, roasted chana; "Eat something with protein within an hour: curd with banana, sprouts, chana or eggs" | diary.ts:199-202; dayplan.ts:127-130 | none | | |
| 4.70 | Workout plan: "Drink a glass of water 30 minutes before"; "Give the same muscles 48 hours before training them hard again"; "Keep tomorrow light if you feel sore: a walk or yoga"; "Sleep 7 to 9 hours tonight: your body recovers while you sleep"; reminder "{sport} at {time}. Warm up for 10 minutes first" | dayplan.ts:114-132, 201 | none | | |
| 4.71 | Naps: under 6: "Daytime naps help young children grow. Keep them at the same time each day"; over 90 min a day: "Long naps can make it harder to sleep at night. Try to keep naps under 30 minutes"; "A short nap of 10 to 30 minutes boosts energy without grogginess. Well done"; "Naps after 3 pm can push your bedtime later. Nap earlier if you can" | daylog.ts:86-97 | none | | |
| 4.72 | Commute: "Park or get dropped 500 m away and walk the rest: about 1,300 extra steps a day"; "Get off one stop early and walk: about 1,000 to 1,500 extra steps a day"; "Long commute: stand up and stretch your back and legs when you arrive" | daylog.ts:138-139 | none | | |
| 4.73 | Report insights: "Step goal reached on only {a} of {b} days. A 15-minute walk after dinner adds about 1,500."; "Added sugar averages {g} g a day, over the 25 g limit."; "Sleep averages {h} h, under the {lo}–{hi} h {name} needs."; calories more than 15% over need "Eating about {n} kcal a day over the need." | analytics.ts:226-245 | none | | |
| 4.74 | Challenges: "No added sugar week" · "No sweets, cold drinks or sugar in tea"; "Early to bed week" · "Everyone gets their full sleep" | challenges.ts:10-17 | none | | |
| 4.75 | Shopping basics: "Curd (dahi)" "Gut health"; "Seasonal fruit" "One fruit a day each"; "Roasted chana or peanuts" "Healthy snacks" | shopping.ts:95-100 | none | | |

## 5. Calculators: formulas and cut-offs

Tool pages: `src/lib/toolDefs.ts` (results) and `src/lib/tools.ts` (descriptions and FAQs). Age field allows 15–100 years (`toolDefs.ts:18`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 5.1 | BMI = weight (kg) ÷ height (m)², rounded to 1 decimal | calculators.ts:13-16 | none | | |
| 5.2 | BMI categories, Asian-Indian (default): under 18.5 Underweight; 18.5–22.9 Normal; 23–24.9 Overweight; 25 or more Obese. WHO (also shown): 25 and 30 | calculators.ts:20-30 | "Consensus Statement for India, 2009" | | |
| 5.3 | BMI tool text: "BMI is weight in kg divided by height in metres squared. Indians and other South Asians face higher diabetes and heart risk at lower BMI, so Indian guidelines treat 23 and above as overweight and 25 and above as obese, instead of the WHO's 25 and 30." | tools.ts:23 | none | | |
| 5.4 | FAQ: "What is a normal BMI for Indians?" "18.5 to 22.9 under Indian guidelines. The WHO range of 18.5 to 24.9 is also shown for comparison." | tools.ts:25 | none | | |
| 5.5 | FAQ: "Is BMI accurate for athletes?" "No. Muscle weighs more than fat, so muscular people can show a high BMI. Use the body fat calculator alongside it." | tools.ts:26 | none | | |
| 5.6 | FAQ: "Can I use BMI for children?" "Children need age- and sex-specific BMI percentiles. Ask a paediatrician to plot your child's growth chart." | tools.ts:27 | none | | |
| 5.7 | Healthy weight range = BMI 18.5 to 22.9 (WHO: 24.9) × height² | calculators.ts:32-37; toolDefs.ts:88-103 | as 5.2 | | |
| 5.8 | Ideal weight (Devine): men 50 kg, women 45.5 kg, + 2.3 kg per inch over 5 feet. "Devine formula, the one most clinical references use"; tool text "…plus the Devine formula used in clinical dosing as a single reference number." | calculators.ts:39-44; tools.ts:60 | Devine | | |
| 5.9 | FAQ: "Is there one perfect weight?" "No. A range is healthier to aim for than a single number; waist size and fitness matter too." | tools.ts:61 | none | | |
| 5.10 | BMR (Mifflin-St Jeor) = 10 × kg + 6.25 × cm − 5 × age, + 5 men, − 161 women | calculators.ts:46-50; tools.ts:49 | Mifflin-St Jeor | | |
| 5.11 | Activity factors: Sedentary 1.2 "(desk job, little exercise)"; Light 1.375 "(exercise 1–3 days/week)"; Moderate 1.55 "(exercise 3–5 days/week)"; Active 1.725 "(exercise 6–7 days/week)"; Very active 1.9 "(physical job or 2x training)" | calculators.ts:52-58 | none | | |
| 5.12 | Calorie targets: lose = TDEE − 500, floor 1,200 kcal women / 1,500 kcal men; gain = TDEE + 300; result rows "Lose ~0.5 kg/week", "Maintain", "Gain muscle", "Resting (BMR)" | calculators.ts:67-73; toolDefs.ts:59-76 | none | | |
| 5.13 | Calorie tool text: "…then subtract 500 kcal to lose about 0.5 kg a week or add 300 kcal for a lean gain." | tools.ts:37 | none | | |
| 5.14 | FAQ: "About 500 kcal below your TDEE loses roughly 0.5 kg a week. We never suggest less than 1,200 kcal (women) or 1,500 kcal (men) without medical supervision." | tools.ts:39 | none | | |
| 5.15 | FAQs: "Logging for 2–4 weeks teaches portion sizes; after that many people track only occasionally."; "Building muscle through strength training is the most reliable way. Very low-calorie diets lower BMR." | tools.ts:40, 51 | none | | |
| 5.16 | Food budget on the nutrition card: calories left = goal − eaten + burned (burned = logged activity + steps beyond 3,000) | daylog.ts:165-167, 185 | none | | |
| 5.17 | Body fat (US Navy): men 495 / (1.0324 − 0.19077 log10(waist − neck) + 0.15456 log10(height)) − 450; women 495 / (1.29579 − 0.35004 log10(waist + hip − neck) + 0.221 log10(height)) − 450 | calculators.ts:75-91 | US Navy method | | |
| 5.18 | Body fat categories: men under 6% "Essential fat", 6–13 "Athletic", 14–17 "Fit", 18–24 "Average", 25+ "Obese"; women under 14, 14–20, 21–24, 25–31, 32+ | calculators.ts:93-101 | American Council on Exercise | | |
| 5.19 | Body fat text: "Measure the waist at the navel for men and at the narrowest point for women, relaxed, not sucked in."; FAQ "Typically within 3–4% of DEXA scans." | tools.ts:69-70 | none | | |
| 5.20 | Waist-to-hip: "High" risk above 0.90 (men) / 0.85 (women); note "WHO threshold: 0.90 / 0.85"; text "The WHO links ratios above 0.90 in men and 0.85 in women to substantially higher metabolic risk."; FAQ "Fat around the organs (visceral fat) is linked to insulin resistance, a common problem for Indians even at normal weight." | calculators.ts:103-110; toolDefs.ts:132; tools.ts:78-79 | WHO 2008 | | |
| 5.21 | Water: 35 ml per kg + 500 ml per 30 min exercise + 500 ml in hot weather, rounded to 50 ml; shown as litres and "about {n} glasses of 250 ml" | calculators.ts:114-118; toolDefs.ts:136-146 | "A common guideline" (tools.ts:87) | | |
| 5.22 | Water FAQ: "Does tea count as water?" "Yes, mostly. Chai and coffee hydrate too, though plain water is best for most of your intake." | tools.ts:88 | none | | |
| 5.23 | Protein g per kg: Sedentary adult 0.8–1.0; Regular exercise 1.2–1.6; Building muscle 1.6–2.2; Losing weight (keep muscle) 1.2–1.6; Age 60+ 1.0–1.2 | calculators.ts:120-132 | none | | |
| 5.24 | Protein examples: "1 katori dal" "~8 g"; "100 g paneer" "~18 g"; "1 katori curd" "~3 g"; "2 eggs" "~13 g". FAQ: "1 katori dal has about 8 g, 100 g paneer about 18 g." Text: "Most Indian diets fall short, especially vegetarian ones." | toolDefs.ts:157-162; tools.ts:96-97 | none | | |
| 5.25 | Macro splits: Balanced (typical Indian diet) 50/20/30 carbs/protein/fat; High protein 40/30/30; Low carb 25/35/40. 4 kcal/g carbs and protein, 9 kcal/g fat. FAQ "Balanced suits most people; high protein helps when losing weight or building muscle." | calculators.ts:134-148; tools.ts:105-106 | none | | |
| 5.26 | MET values: walking slow 3 km/h 2.8; brisk 5.5 km/h 4.3; running 9.5 km/h 9.8; cycling 6.8; swimming 5.8; yoga 2.5; skipping 11.8; dancing 5.0; strength 3.5; cricket 4.8; badminton 5.5; chores 3.3. Calories = MET × kg × hours. In-app activity log uses: walking 3.8, running 9, football 7, tennis 7.3, gym 5, swimming 6, cycling 7, kabaddi 6, skipping 11, stretching 2.3 | calculators.ts:152-171; diary.ts:28-33 | 2011 Compendium of Physical Activities | | |
| 5.27 | Pregnancy weight gain (single baby) by pre-pregnancy BMI: under 18.5: 12.5–18 kg; 18.5–24.9: 11.5–16 kg; 25–29.9: 7–11.5 kg; 30+: 5–9 kg. FAQ "Yes, twin pregnancies need higher gain. Follow your obstetrician's advice." | calculators.ts:231-236; tools.ts:159-160 | Institute of Medicine (2009), WHO bands | | |
| 5.28 | Steps to km: stride = 41.5% (men) / 41.3% (women) of height; calories = steps × kg × 0.0005; in-app walking 105 steps/min, running 160 steps/min | calculators.ts:173-179; diary.ts:35 | none | | |
| 5.29 | Steps FAQ: "Is 10,000 steps a day necessary?" "Health benefits rise steadily up to about 7,000–8,000 steps a day for most adults; more is a bonus." | tools.ts:124 | none | | |
| 5.30 | Maximum heart rate (Tanaka) = 208 − 0.7 × age: "more accurate than 220 - age for adults" | calculators.ts:181-184; tools.ts:132 | Tanaka | | |
| 5.31 | Heart-rate zones: "Zone 1 · Warm-up" 50–60%; "Zone 2 · Fat burn" 60–70%; "Zone 3 · Aerobic" 70–80%; "Zone 4 · Threshold" 80–90%; "Zone 5 · Maximum" 90–100%. FAQ "Zone 2 builds endurance and is easy to sustain; mixing in harder zones burns more calories overall." (no note on BP or heart medicines) | calculators.ts:186-196; tools.ts:133 | none | | |
| 5.32 | Sleep calculator: bedtimes for 6, 5 and 4 cycles of 90 minutes plus 15 minutes to fall asleep; headline "go to bed for 7.5 hours of sleep"; FAQ "7–9 hours a night, which is 5 or 6 full cycles." | calculators.ts:238-248; toolDefs.ts:252-262; tools.ts:168-169 | none | | |
| 5.33 | Period and due-date calculators: see 7.1–7.3, 7.8 | calculators.ts:205-229 | | | |
| 5.34 | Food pages: "{n} minutes of brisk walking / running / yoga" to burn a food's calories, worked out for a 60 kg person | app/calories/[slug]/page.tsx:30-31, 81-86 | none | | |

## 6. Children: vaccine schedule and growth

Vaccine schedule shown up to age 18 from the full date of birth (`src/lib/vaccines.ts:241-254`). A dose is "overdue" 14 days after its due date for birth doses and 28 days after for later ones (`vaccines.ts:249`). Screen note: "India's free government schedule (UIP), plus optional vaccines paediatricians recommend (IAP). Follow your child's doctor." (`components/app/VaccineCard.tsx:69`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 6.1 | BCG, at birth, UIP, "TB" | vaccines.ts:202 | UIP | | |
| 6.2 | OPV 0 (polio drops), at birth, UIP, "Polio" | vaccines.ts:203 | UIP | | |
| 6.3 | Hepatitis B birth dose, at birth, UIP, "Hepatitis B" | vaccines.ts:204 | UIP | | |
| 6.4 | Pentavalent 1, 6 weeks, UIP, "Diphtheria, whooping cough, tetanus, hepatitis B, Hib" | vaccines.ts:205 | UIP | | |
| 6.5 | OPV 1, 6 weeks, UIP | vaccines.ts:206 | UIP | | |
| 6.6 | fIPV 1 (polio injection), 6 weeks, UIP | vaccines.ts:207 | UIP | | |
| 6.7 | Rotavirus 1, 6 weeks, UIP, "Severe diarrhoea" | vaccines.ts:208 | UIP | | |
| 6.8 | PCV 1, 6 weeks, UIP, "Pneumonia, meningitis" | vaccines.ts:209 | UIP | | |
| 6.9 | Pentavalent 2, 10 weeks, UIP | vaccines.ts:210 | UIP | | |
| 6.10 | OPV 2, 10 weeks, UIP | vaccines.ts:211 | UIP | | |
| 6.11 | Rotavirus 2, 10 weeks, UIP | vaccines.ts:212 | UIP | | |
| 6.12 | Pentavalent 3, 14 weeks, UIP | vaccines.ts:213 | UIP | | |
| 6.13 | OPV 3, 14 weeks, UIP | vaccines.ts:214 | UIP | | |
| 6.14 | fIPV 2, 14 weeks, UIP | vaccines.ts:215 | UIP | | |
| 6.15 | Rotavirus 3, 14 weeks, UIP | vaccines.ts:216 | UIP | | |
| 6.16 | PCV 2, 14 weeks, UIP | vaccines.ts:217 | UIP | | |
| 6.17 | Flu vaccine (first year: 2 doses), 6 months, IAP, "Influenza" | vaccines.ts:218 | IAP | | |
| 6.18 | MR 1 (measles, rubella), 9 months, UIP | vaccines.ts:219 | UIP | | |
| 6.19 | fIPV 3, 9 months, UIP | vaccines.ts:220 | UIP | | |
| 6.20 | PCV booster, 9 months, UIP | vaccines.ts:221 | UIP | | |
| 6.21 | Vitamin A (1st dose), 9 months, UIP, "Night blindness, infections" (no later doses listed) | vaccines.ts:222 | UIP | | |
| 6.22 | Typhoid conjugate, 9 months, IAP, "Typhoid" | vaccines.ts:223 | IAP | | |
| 6.23 | Hepatitis A, 12 months, IAP, "Hepatitis A (jaundice)" | vaccines.ts:224 | IAP | | |
| 6.24 | Chickenpox 1, 15 months, IAP | vaccines.ts:225 | IAP | | |
| 6.25 | MR 2, 16 months, UIP | vaccines.ts:226 | UIP | | |
| 6.26 | DPT booster 1, 16 months, UIP | vaccines.ts:227 | UIP | | |
| 6.27 | OPV booster, 16 months, UIP | vaccines.ts:228 | UIP | | |
| 6.28 | Chickenpox 2, 18 months, IAP | vaccines.ts:229 | IAP | | |
| 6.29 | DPT booster 2, 5 years, UIP | vaccines.ts:230 | UIP | | |
| 6.30 | HPV 1, 9 years, IAP, "Cervical cancer", girls only | vaccines.ts:231 | IAP | | |
| 6.31 | HPV 2 (6 months after the first), 9.5 years, IAP, girls only | vaccines.ts:232 | IAP | | |
| 6.32 | Td at 10 years, UIP, "Tetanus, diphtheria" | vaccines.ts:233 | UIP | | |
| 6.33 | Td at 16 years, UIP | vaccines.ts:234 | UIP | | |
| 6.34 | Not in the list: Japanese Encephalitis (endemic districts), MMR (IAP), later Vitamin A doses, influenza after the first year, Hepatitis B for children who missed it | vaccines.ts:201-235 | — | | |
| 6.35 | "Overdue" rule: 14 days after due for doses due under 4 weeks of age, 28 days otherwise; "soon" within 30 days | vaccines.ts:249-251 | none | | |
| 6.36 | Vaccine reminders: "Vaccines due in a week, on {date}: {list}. Book the visit now."; "Vaccines due tomorrow: {list}. Keep the vaccination card ready."; "Vaccines due today: {list}. Tick them in Fitly once given." | vaccineReminders.ts:43-45 | none | | |
| 6.37 | Growth charts: height for age to 228 months (19 y), weight for age to 120 months (10 y), BMI for age to 228 months; percentile curves 3rd, 15th, 50th, 85th, 97th | growth.ts:9-13, 65-72 | WHO 2006 standards (under 5), WHO 2007 reference (5–19); data from WHO anthro / anthroplus | | |
| 6.38 | Height for age below −3 SD: "Much shorter than most children this age. Please show the paediatrician." | growth.ts:80 | WHO | | |
| 6.39 | Height for age below −2 SD: "Shorter than most children this age (stunting). Talk to your paediatrician about food and growth." | growth.ts:81 | WHO | | |
| 6.40 | Height for age above +3 SD: "Much taller than most children this age. Usually fine; mention it at the next check-up." Otherwise "Height is in the healthy range for this age." | growth.ts:82-83 | WHO | | |
| 6.41 | Weight for age below −3 SD: "Severely underweight for this age. Please see a doctor soon."; below −2: "Underweight for this age. Talk to your paediatrician about meals and snacks."; above +2: "Heavier than most children this age. Check BMI for age to see if weight fits height." | growth.ts:86-89 | WHO | | |
| 6.42 | BMI for age below −3 SD: under 5 "Severely wasted (very thin for height). Please see a doctor soon."; 5+ "Severely thin for this age. Please see a doctor soon." | growth.ts:92 | WHO | | |
| 6.43 | BMI for age below −2 SD: under 5 "Wasted (thin for height). Talk to your paediatrician."; 5+ "Thin for this age. Talk to your paediatrician about meals." | growth.ts:93 | WHO | | |
| 6.44 | BMI for age, under 5: above +3 "Obese for this age. Talk to your paediatrician."; above +2 "Overweight for this age. More play, fewer sweets and fried snacks."; above +1 "At risk of overweight. Keep an eye on sweets and screen time." | growth.ts:94-97 | WHO | | |
| 6.45 | BMI for age, 5–19: above +2 "Obese for this age. Talk to your paediatrician; small family changes help most."; above +1 "Overweight for this age. More outdoor play, fewer sugary drinks and fried snacks." | growth.ts:98-101 | WHO | | |
| 6.46 | Growth page note: "Based on the WHO Child Growth Standards (0–5 years) and WHO Growth Reference (5–19 years). A guide for parents, not a diagnosis: your paediatrician measures and decides." | components/app/GrowthApp.tsx:269 | WHO | | |
| 6.47 | Accepted growth entries: height 40–210 cm, weight 1.5–150 kg | GrowthApp.tsx:138 | none | | |
| 6.48 | Children's daily tasks and targets: see 1.1, 1.8, 1.11, 1.14 and Points 1 | family.ts | | | |
| 6.49 | Children's caffeine: see 4.64, 4.65 | kitchen.ts:167-169 | | | |

## 7. Women's health: periods and pregnancy

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 7.1 | Period calculator: next periods every cycle length; ovulation 14 days before the next period; fertile window 5 days before ovulation to 1 day after. Cycle length accepted 21–45 days | calculators.ts:205-216; toolDefs.ts:209-226 | none | | |
| 7.2 | Period calculator note: "Predictions only. Not a method of contraception." Text: "Ovulation usually happens about 14 days before the next period. The fertile window is the 5 days before ovulation and the day after." FAQ: "No. Cycles vary, so calendar predictions are not reliable birth control." | toolDefs.ts:223; tools.ts:141-142 | none | | |
| 7.3 | Period tracking: a new period starts after 10 or more days without one; cycle lengths outside 15–90 days ignored; average of the last 6 cycles | periods.ts:138-152 | none | | |
| 7.4 | Irregular cycles (logic): any of the last cycles under 21 or over 35 days, or more than 9 days between the shortest and longest. Card "Irregular periods": "Your recent cycles were {list} days long." · "PCOS", "Thyroid problems", "Anaemia" · "Keep marking period days so the pattern is clear." · "Cycles shorter than 21 or longer than 35 days, or very heavy bleeding, are worth a gynaecologist visit." | periods.ts:153; risks.ts:198-200 | none | | |
| 7.5 | Period card: "Mark period days in "How was today?" on the Today screen. After two cycles Fitly shows your usual cycle and the next expected date." | components/app/PeriodCard.tsx:23 | none | | |
| 7.6 | Iron risk is "high" for women 12–50 with low iron in food | risks.ts:104 | none | | |
| 7.7 | Haemoglobin (CBC) check yearly for women 15–50: "Anaemia is very common in Indian women and causes tiredness and breathlessness." | checkups.ts:32 | none | | |
| 7.8 | Due date (Naegele's rule): first day of last period + 280 days, + (cycle length − 28). Trimester 1 under 14 weeks, 2 under 28 weeks, 3 after. Text "Your doctor may update it after an ultrasound." FAQ "Only about 4–5%. Most arrive within two weeks either side." | calculators.ts:218-229; tools.ts:150-151 | Naegele's rule | | |
| 7.9 | Pregnancy care card: "Healthy pregnancy" · "Recommended total weight gain for your pre-pregnancy BMI ({bmi}) is {lo} to {hi} kg." · "Iron, folic acid and calcium exactly as prescribed" · "Do not skip antenatal check-ups" · "Gentle walking only if your doctor agrees" · "Eat small, frequent meals with protein" | family.ts:978-981 | IOM 2009 (via 5.27) | | |
| 7.10 | Pregnancy weight gain uses the profile weight as pre-pregnancy weight, and WHO BMI bands (see 5.27) | family.ts:979; calculators.ts:232-235 | IOM 2009 | | |
| 7.11 | Pregnancy daily targets: water + 2 glasses (max 14); 5,000 steps "Gentle walking, only if your doctor agrees"; no calorie or protein target from the adult formula; no weight milestones | family.ts:483, 487, 495, 523, 711 | none | | |
| 7.12 | Pregnancy calorie budget on the food screen: 1900 + 350 = 2250 kcal, the same in every trimester; protein 0.83 g per kg | meals.ts:260; daylog.ts:155 | "rough ICMR-NIN figure" | | |
| 7.13 | Pregnancy caffeine limit: 200 mg a day | kitchen.ts:167 | none | | |
| 7.14 | Pregnancy food ranking: foods rich in folate or iron ranked higher; women of child-bearing age (not child, not senior) get iron-rich foods ranked higher | diary.ts:100-101 | none | | |
| 7.15 | Pregnancy and "Prenatal vitamins as prescribed" task: see 3.9 | family.ts:552 | | | |
| 7.16 | Pregnancy and the lifestyle risk cards (BMI, waist, BP, sugar): no pregnancy-specific wording; see Points 4 and 5 | risks.ts:144-173 | none | | |
| 7.17 | Blood donation: "Not during pregnancy or for 6 months after delivery." See 9.4 | donate.ts:135 | NBTC | | |

## 8. Check-up intervals

Header comment: "Intervals follow common Indian practice (the national NCD screening for people 30+: BP, sugar, and oral, breast and cervical cancer every 5 years) and widely used guidance. They are a reminder to ask the doctor, not a prescription: a doctor's own schedule always comes first." (`src/lib/checkups.ts:1-4`). Shown as "Every month", "Every {n} months", "Every year", "Every {n} years" (`checkups.ts:78-83`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 8.1 | "Blood pressure check" · "High BP has no symptoms but damages the heart, brain and kidneys." Every 3 months with high BP; 6 months at 40+; 12 months at 18–39; not under 18 | checkups.ts:23 | NCD screening | | |
| 8.2 | "Blood sugar (fasting sugar or HbA1c)" · "Finds diabetes and pre-diabetes early, when habits can still turn it around." Every 3 months with diabetes; 12 months at 30+ or with PCOS, high BP or family history of diabetes; 36 months at 18–29 | checkups.ts:24-27 | NCD screening | | |
| 8.3 | "Cholesterol (lipid profile)" · "High LDL cholesterol silently clogs arteries." 12 months at 40+ or with diabetes, BP or heart condition; 60 months at 20–39; not under 20 | checkups.ts:28 | none | | |
| 8.4 | "Kidney tests (creatinine, urine protein)" · "Diabetes and high BP can harm the kidneys without warning signs." 12 months with diabetes or BP | checkups.ts:29 | none | | |
| 8.5 | "ECG" · "Checks the heart's rhythm, as your doctor advised." 12 months with a heart condition, or at 45+ with diabetes or BP | checkups.ts:30 | none | | |
| 8.6 | "Thyroid test (TSH)" · "To keep the thyroid dose right." 12 months with thyroid; 9 months when pregnant | checkups.ts:31 | none | | |
| 8.7 | "Haemoglobin (CBC) for anaemia": women 15–50 every 12 months; everyone 60+ every 24 months | checkups.ts:32 | none | | |
| 8.8 | "Eye check" · "Glasses, cataract, glaucoma and diabetic eye damage are easier to treat early." 12 months with diabetes; 24 months at 3–17 and at 40+ | checkups.ts:33 | none | | |
| 8.9 | "Dental check" · "Cavities and gum disease are painless at first." 12 months from age 2 | checkups.ts:34 | none | | |
| 8.10 | "Mouth cancer check" · "Tobacco and supari raise the risk; a quick look by a doctor or dentist finds it early." 30+: 12 months if smoking, else 60 months | checkups.ts:35 | NCD screening | | |
| 8.11 | "Breast check by a doctor" · "Finds lumps early. Also check yourself once a month." Women 30–65 every 60 months | checkups.ts:36 | NCD screening | | |
| 8.12 | "Cervical cancer screening (VIA, Pap or HPV)" · "Cervical cancer is preventable when found early." Women 30–65 every 60 months | checkups.ts:37 | NCD screening | | |
| 8.13 | "Diabetic foot check" · "Numb feet hide small wounds that can turn serious." 12 months with diabetes | checkups.ts:38 | none | | |
| 8.14 | "Bone density (DEXA)" · "Weak bones break easily in a fall." Women 65+ and everyone 70+ every 24 months | checkups.ts:39 | none | | |
| 8.15 | "Hearing check" · "Hearing loss creeps in slowly and isolates people." 60+ every 24 months | checkups.ts:40 | none | | |
| 8.16 | "Flu vaccine" · "Protects older people and those with diabetes or heart disease from serious flu." Every 12 months at 65+, or with diabetes, heart condition or pregnancy | checkups.ts:41 | none | | |
| 8.17 | "Pregnancy check-up" · "Regular visits keep mother and baby safe." Every month while "Pregnant" is ticked | checkups.ts:43 | none | | |
| 8.18 | "Child health check (growth, vaccines)" · "Tracks growth and keeps vaccines on time." Every 6 months under 5; 12 months at 5–17 | checkups.ts:42 | none | | |
| 8.19 | States: "overdue" on or after the due date; "soon" within 30 days; never recorded = "unknown" and listed for attention | checkups.ts:61-75, 86 | none | | |

## 9. Blood and organ donation

Header: "Rules follow India's National Blood Transfusion Council guidelines for whole blood: age 18 to 65, at least 45 kg, 90 days between donations (men) or 120 (women)." (`src/lib/donate.ts:1-3`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 9.1 | "Donors must be 18 or older." | donate.ts:132 | NBTC | | |
| 9.2 | "Donors must be 65 or younger." (no separate rule for first-time donors) | donate.ts:133 | NBTC | | |
| 9.3 | "Donors must weigh at least 45 kg." | donate.ts:134 | NBTC | | |
| 9.4 | "Not during pregnancy or for 6 months after delivery." | donate.ts:135 | NBTC | | |
| 9.5 | "Women wait 4 months (120 days) between donations." / "Men wait 3 months (90 days) between donations." | donate.ts:144, 149 | NBTC | | |
| 9.6 | Not checked by the app: haemoglobin, recent illness, medicines, tattoos, travel, and other deferrals (left to the blood bank) | donate.ts:130-148 | — | | |
| 9.7 | Red-cell compatibility: O− from O− only; O+ from O+, O−; A− from A−, O−; A+ from A+, A−, O+, O−; B− from B−, O−; B+ from B+, B−, O+, O−; AB− from AB−, A−, B−, O−; AB+ from all | donate.ts:93-102 | none | | |
| 9.8 | "One donation can save up to 3 lives. Find donors in your city when someone needs blood, and be there when others do." | components/app/DonateApp.tsx:56 | none | | |
| 9.9 | "Blood is never sold. Never pay a donor or anyone who promises blood for money."; "Donate only at a licensed blood bank or hospital, never at home."; "Check stock at government blood banks on e-RaktKosh, or call 104." | DonateApp.tsx:75-77 | e-RaktKosh, 104 | | |
| 9.10 | After donating: "Thank you for donating! 🩸 Drink extra water today." | DonateApp.tsx:283 | none | | |
| 9.11 | Organ donation: "One donor can save up to 8 lives. In India, organs are given only through hospitals and the national network (NOTTO), never person to person." · "Pledge online at NOTTO (it takes 5 minutes with Aadhaar)." · "Tell your family: they are asked for consent at the time." | DonateApp.tsx:460-463 | NOTTO | | |

## 10. Nutrient daily needs table

`dailyNeeds()` in `src/lib/diary.ts:119-133`, headed "Daily needs (ICMR-NIN 2020, rounded)". Units: vitamin C mg, vitamin A µg, iron mg, calcium mg, potassium mg, folate µg, fibre g (`diary.ts:135-143`).

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 10.1 | Child under 4 (includes babies under 1): vit C 30, vit A 390, iron 8, calcium 500, potassium 1100, folate 120, fibre 15 | diary.ts:127 | ICMR-NIN 2020 | | |
| 10.2 | Child 4–12 (one band): vit C 40, vit A 500, iron 13, calcium 600, potassium 2000, folate 150, fibre 20 | diary.ts:127 | ICMR-NIN 2020 | | |
| 10.3 | Teen 13–17: vit C girls 65 / boys 75; vit A girls 740 / boys 840; iron girls 28 / boys 32; calcium 1050; potassium 3000; folate 250; fibre 30 | diary.ts:128 | ICMR-NIN 2020 | | |
| 10.4 | Pregnant (any age 13+ with "Pregnant" ticked): vit C 80, vit A 900, iron 27, calcium 1000, potassium 3500, folate 570, fibre 30 | diary.ts:129 | ICMR-NIN 2020 | | |
| 10.5 | Adult woman 18–59: vit C 65, vit A 840, iron 29, calcium 1000, potassium 3500, folate 220, fibre 25 | diary.ts:130-131 | ICMR-NIN 2020 | | |
| 10.6 | Woman 60+: as 10.5 but iron 19, calcium 1200 | diary.ts:131 | ICMR-NIN 2020 | | |
| 10.7 | Adult man 18–59: vit C 80, vit A 1000, iron 19, calcium 1000, potassium 3500, folate 300, fibre 30 | diary.ts:132 | ICMR-NIN 2020 | | |
| 10.8 | Man 60+: as 10.7 but calcium 1200 | diary.ts:132 | ICMR-NIN 2020 | | |
| 10.9 | Note: the "pregnant" row is checked after the teen row, so a pregnant teen gets the teen values | diary.ts:128-129 | — | | |
| 10.10 | What each nutrient helps: Vitamin C "Immunity, and helps the body absorb iron"; Vitamin A "Eyesight and skin"; Iron "Healthy blood; prevents anaemia"; Calcium "Strong bones and teeth"; Potassium "Steady blood pressure and muscles"; Folate "New blood cells; vital in pregnancy"; Fibre "Digestion and steady blood sugar" | diary.ts:135-143 | none | | |
| 10.11 | Shortfall shown on the food screen when under 70% of the need (protein and each nutrient); a food "counts" for a nutrient at 8% or more of the day's need | meals.ts:203-224; diary.ts:164-170 | none | | |
| 10.12 | Food labels on choices: "Vitamin C" at 50%+ of need; "Vitamin A" 25%+; "Iron" 8%+; "Calcium" 12%+; "Potassium" 10%+; "Folate" 15%+; "Fibre" 3 g+; "Protein" 6 g+ | diary.ts:80-87 | none | | |
| 10.13 | Help page: "From typical home servings of Indian foods, using IFCT 2017 and USDA values; daily needs follow ICMR-NIN 2020. Values are approximate." | app/help/page.tsx:66-71 | IFCT 2017, USDA, ICMR-NIN 2020 | | |

## 11. Blog articles

Ten English articles in `content/blog/` (Hindi and Bengali translations in `content/blog/hi/` and `content/blog/bn/`). All are by "Fitly Editorial Team" with `reviewedBy: ""`. Please read each in full and mark the whole article. Note any numbers that should match the app.

| # | Title (exact) | File | relatedTool | Approve / Change / Remove | Corrections |
|---|---|---|---|---|---|
| 11.1 | "Blood donation basics: who can donate and what to expect" (age 18 to 65, 45 kg or more, about 3 months men / 4 months women) | content/blog/blood-donation-basics.md | none; links to the donation board (/donate) | | |
| 11.2 | "Childhood vaccines in India: why the schedule matters" | content/blog/childhood-vaccines-india.md | none; links to vaccine dates (/health#vaccines) | | |
| 11.3 | "Lower your diabetes risk with everyday Indian food swaps" | content/blog/diabetes-prevention-indian-diet.md | waist-to-hip-ratio-calculator | | |
| 11.4 | "Calories in 10 popular Indian breakfasts" | content/blog/healthy-indian-breakfasts.md | calorie-calculator | | |
| 11.5 | "Why Indians need a lower BMI cut-off" | content/blog/indian-bmi-cut-off.md | bmi-calculator | | |
| 11.6 | "How much protein do vegetarians really need?" | content/blog/vegetarian-protein-guide.md | protein-calculator | | |
| 11.7 | "How much sleep does each person in your family need?" (table: infants 4–12 months 12–16 h, toddlers 11–14, pre-school 10–13, school 6–12 years 9–12, teens 8–10, adults 7 or more, 65+ 7–8; differs from the app, see Points 2) | content/blog/sleep-for-families.md | sleep-calculator | | |
| 11.8 | "How many steps a day do you really need?" | content/blog/walking-steps-per-day.md | steps-to-km-calculator | | |
| 11.9 | "How much water do you need in Indian summer?" ("about 2–3 litres of fluid a day in mild weather") | content/blog/water-intake-indian-summer.md | water-intake-calculator | | |
| 11.10 | "How to lose weight without a crash diet" | content/blog/weight-loss-without-crash-diet.md | calorie-calculator | | |

## 12. Disclaimers and emergency lines (for completeness)

| # | What the app says (exact text / value) | Where (file:line) | Source the code cites, if any | Approve / Change / Remove | Corrected text |
|---|---|---|---|---|---|
| 12.1 | "No. Fitly gives general guidance for healthy habits. Ask your doctor about any condition or medicine. In an emergency call 108 (ambulance) or 112." | app/help/page.tsx:86-92 | none | | |
| 12.2 | "Content and calculators on Fitly are for general information only. They are not medical advice, diagnosis or treatment. Always consult a qualified doctor or registered dietitian about your health, especially if you are pregnant, have a medical condition or…" | app/about/page.tsx:26-27 | none | | |
| 12.3 | Terms "1. Not medical advice": "Fitly gives general health and fitness information, reminders and estimates (for example calories, BMI and risk hints). It does not diagnose, treat or replace a doctor. Always ask a qualified doctor before you change medicines, diet or exercise, especially in pregnancy…" | app/terms/page.tsx:16-19 | none | | |
| 12.4 | Emergency card footer: "Shared from Fitly. Not a medical record; confirm with a doctor." | medical.ts:261 | none | | |
| 12.5 | Help page: "Values are approximate and being checked by a dietitian." | app/help/page.tsx:71 | none | | |

---

**Item count:** 33 (§1) + 49 (§2) + 15 (§3) + 75 (§4) + 34 (§5) + 49 (§6) + 17 (§7) + 19 (§8) + 11 (§9) + 13 (§10) + 10 (§11) + 5 (§12) = **330 rows**, of which a few are cross-references to another row (marked "see …"); row 4.19 is a placeholder pointing to 4.39.

---

## Sign-off

I have reviewed the items in this pack. Rows marked **A** are approved as written; rows marked **C** are approved with my corrections; rows marked **R** should be removed.

| | |
|---|---|
| Reviewer name | |
| Qualification (e.g. MBBS, MD, RD) | |
| Registration number and council (e.g. NMC / State Medical Council / IDA) | |
| Date | |
| Signature | |

Once signed, set `reviewedBy` in each approved blog article and record the review in docs/handoff/14-launch-checklist.md.
