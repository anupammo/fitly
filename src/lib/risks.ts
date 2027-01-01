// Lifestyle risks: what the last two weeks of logs, the profile and home readings say about where
// a person's habits are heading, which illnesses those habits are linked with, and the one change
// that helps most. Risk signals, not diagnoses: each says when to see a doctor.
import { addDays, bmi } from "./calculators";
import { ageOf, currentWeight, targets, type FamilyState, type Member } from "./family";
import { daySeries, nutrientAverages, summarize } from "./analytics";
import { checkupsDue } from "./checkups";
import { liveReadings } from "./medical";
import { cycles } from "./periods";

export const RISK_DAYS = 14;
const MIN_DAYS = 4;

export type Risk = {
  id: string;
  level: "high" | "watch";
  emoji: string;
  title: string;
  /** What Fitly saw, with {vars}. */
  seen: string;
  vars?: Record<string, string | number>;
  /** Illnesses this habit is linked with. */
  leads: string[];
  act: string;
  doctor?: string;
};

export type RiskReport = { risks: Risk[]; missing: string[]; days: number };

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function lifestyleRisks(s: FamilyState, m: Member, today: string): RiskReport {
  const age = ageOf(m, today);
  const adult = age >= 18;
  const pts = daySeries(s, m, today, RISK_DAYS);
  const sum = summarize(pts);
  const out: Risk[] = [];
  const missing: string[] = [];
  const add = (r: Risk) => out.push(r);

  // Sleep
  if (sum.sleepDays >= MIN_DAYS && sum.sleep !== null) {
    const need = targets(m, today).sleep[0];
    if (sum.sleep < need - 1)
      add({
        id: "sleep", level: "high", emoji: "😴", title: "Too little sleep", seen: "You slept {h} hours a night on average over {n} nights.", vars: { h: sum.sleep, n: sum.sleepDays },
        leads: ["High blood pressure", "Weight gain", "Type 2 diabetes", "Weaker immunity", "Low mood and anxiety", "Road and work accidents"],
        act: "Go to bed 30 minutes earlier this week and keep phones out of the bed.",
        doctor: "Loud snoring, gasping at night or daytime sleepiness can mean sleep apnoea: see a doctor.",
      });
    else if (sum.sleep < need)
      add({ id: "sleep", level: "watch", emoji: "😴", title: "Slightly short sleep", seen: "You slept {h} hours a night on average; aim for {need}.", vars: { h: sum.sleep, need }, leads: ["Tiredness", "Sugar cravings and weight gain", "Poor focus"], act: "Keep the same bedtime every night, weekends too." });
  } else missing.push("Log sleep on 4 or more days");
  const beds = Object.entries(s.habits ?? {})
    .filter(([d]) => d > addDays(today, -RISK_DAYS) && d <= today)
    .map(([, h]) => h[m.id]?.bed)
    .filter((b): b is string => !!b)
    .map((b) => (mins(b) < 12 * 60 ? mins(b) + 24 * 60 : mins(b)));
  const lateBed = beds.filter((b) => b > 24 * 60 + 30).length;
  if (adult && beds.length >= MIN_DAYS && lateBed >= beds.length / 2)
    add({ id: "late", level: "watch", emoji: "🌙", title: "Late nights", seen: "You went to bed after 12:30 am on {n} of {d} nights.", vars: { n: lateBed, d: beds.length }, leads: ["Weight gain", "Acidity", "Higher blood sugar", "Low mood"], act: "Dim screens an hour before bed and move bedtime 15 minutes earlier each week." });

  // Activity
  if (sum.stepDays >= MIN_DAYS && sum.steps !== null && age >= 5) {
    const goal = pts[0]?.stepGoal ?? 8000;
    if (sum.steps < 4000)
      add({
        id: "steps", level: "high", emoji: "🪑", title: "Very little walking", seen: "You walked {n} steps a day on average.", vars: { n: sum.steps.toLocaleString("en-IN") },
        leads: ["Heart disease", "Type 2 diabetes", "Weight gain and belly fat", "Weak muscles and bones", "Joint pain", "Low mood"],
        act: "Add a 10-minute walk after lunch and dinner. That alone is about 2,000 steps.",
      });
    else if (sum.steps < goal * 0.7)
      add({ id: "steps", level: "watch", emoji: "🚶", title: "Below your walking goal", seen: "You walked {n} steps a day; your goal is {g}.", vars: { n: sum.steps.toLocaleString("en-IN"), g: goal.toLocaleString("en-IN") }, leads: ["Weight gain", "Higher blood sugar", "Stiff joints"], act: "Take stairs, walk while on calls, and get off a stop early." });
  } else if (age >= 5) missing.push("Log steps on 4 or more days");
  if (adult && m.routine?.work === "desk" && sum.moveMin < 150 * (RISK_DAYS / 7) * 0.5)
    add({ id: "sitting", level: "watch", emoji: "💻", title: "Sitting most of the day", seen: "Desk work and only {n} minutes of exercise in 2 weeks.", vars: { n: sum.moveMin }, leads: ["Back and neck pain", "Heart disease", "Diabetes", "Blood clots in the legs"], act: "Stand up and walk for 2 minutes every hour. Aim for 150 minutes of exercise a week." });

  // Water
  if (sum.waterAvg !== null && pts.filter((p) => p.water !== null && p.done > 0).length >= MIN_DAYS) {
    const goal = pts[0]?.waterGoal ?? 8;
    if (sum.waterAvg < goal * 0.6)
      add({ id: "water", level: "watch", emoji: "💧", title: "Not drinking enough water", seen: "About {n} glasses a day; you need {g}.", vars: { n: sum.waterAvg, g: goal }, leads: ["Kidney stones", "Urine infections", "Constipation", "Headaches and tiredness"], act: "Keep a filled bottle in sight and drink a glass with every meal." });
  }

  // Fruit and vegetables (checklist)
  const fv = Object.entries(s.logs ?? {})
    .filter(([d]) => d > addDays(today, -RISK_DAYS) && d <= today)
    .map(([, l]) => l?.[m.id]?.fruitveg)
    .filter((v): v is number => typeof v === "number");
  const fvAvg = avg(fv);
  if (fv.length >= MIN_DAYS && fvAvg !== null && fvAvg < 3)
    add({ id: "fruitveg", level: "watch", emoji: "🥦", title: "Few fruits and vegetables", seen: "About {n} servings a day; aim for 5.", vars: { n: Math.round(fvAvg * 10) / 10 }, leads: ["Constipation", "High cholesterol", "Weaker immunity", "Higher risk of bowel cancer"], act: "Add one seasonal fruit a day and a katori of sabzi or salad to lunch." });

  // Nutrients from food logs
  const nut = nutrientAverages(s, m, today, RISK_DAYS);
  if (nut.days >= MIN_DAYS) {
    const row = (k: string) => nut.rows.find((r) => r.key === k);
    const protein = row("protein");
    if (protein && protein.pct < 0.7)
      add({ id: "protein", level: "watch", emoji: "🥚", title: "Low protein", seen: "About {n} g a day, {p}% of what you need.", vars: { n: Math.round(protein.have), p: Math.round(protein.pct * 100) }, leads: ["Muscle loss and weakness", "Slow healing", "Weaker immunity", "Hair fall"], act: "Add dal, paneer, curd, eggs, chana or soya to each meal." });
    const iron = row("iron");
    if (iron && iron.pct < 0.6)
      add({ id: "iron", level: m.sex === "female" && age >= 12 && age <= 50 ? "high" : "watch", emoji: "🩸", title: "Low iron in food", seen: "About {p}% of the iron you need.", vars: { p: Math.round(iron.pct * 100) }, leads: ["Anaemia", "Tiredness and breathlessness", "Poor focus"], act: "Eat green leafy sabzi, rajma, chana, jaggery or meat, with lemon or amla for vitamin C. Skip tea with meals.", doctor: "Tired and pale? Ask for a haemoglobin test." });
    const ca = row("calcium");
    if (ca && ca.pct < 0.6)
      add({ id: "calcium", level: "watch", emoji: "🦴", title: "Low calcium", seen: "About {p}% of the calcium you need.", vars: { p: Math.round(ca.pct * 100) }, leads: ["Weak bones (osteoporosis)", "Fractures in later life", "Muscle cramps"], act: "Add curd, milk, paneer, ragi or sesame daily, and 15 minutes of morning sun." });
    const fib = row("fiber");
    if (fib && fib.pct < 0.6)
      add({ id: "fiber", level: "watch", emoji: "🌾", title: "Low fibre", seen: "About {p}% of the fibre you need.", vars: { p: Math.round(fib.pct * 100) }, leads: ["Constipation and piles", "Blood sugar spikes", "High cholesterol"], act: "Swap maida for whole wheat or millets, and keep the skins on fruit." });
  } else missing.push("Log meals on 4 or more days for a food check");

  // Meal timing
  let skipped = 0;
  let late = 0;
  let mealDays = 0;
  for (const [d, h] of Object.entries(s.habits ?? {})) {
    if (d <= addDays(today, -RISK_DAYS) || d > today) continue;
    const meals = h[m.id]?.meals;
    if (!meals) continue;
    mealDays++;
    for (const k of ["breakfast", "lunch", "dinner"] as const) if (meals[k] === "skip") skipped++;
    const din = meals.dinner;
    const bed = h[m.id]?.bed ?? m.routine?.bed;
    if (din && din !== "skip" && bed) {
      const b = mins(bed) < 12 * 60 ? mins(bed) + 1440 : mins(bed);
      if (b - mins(din) < 120) late++;
    }
  }
  if (mealDays >= MIN_DAYS && skipped >= 4)
    add({ id: "skips", level: "watch", emoji: "🍽️", title: "Skipping meals", seen: "{n} meals skipped in 2 weeks.", vars: { n: skipped }, leads: ["Acidity and gastritis", "Overeating later and weight gain", "Blood sugar swings", "Low energy"], act: "Keep a quick option ready: fruit, roasted chana, or curd with poha." });
  if (mealDays >= MIN_DAYS && late >= 4)
    add({ id: "latedinner", level: "watch", emoji: "🌜", title: "Dinner close to bedtime", seen: "Dinner within 2 hours of bed on {n} days.", vars: { n: late }, leads: ["Acid reflux", "Poor sleep", "Weight gain", "Higher morning sugar"], act: "Finish dinner 2 to 3 hours before bed; keep it lighter than lunch." });

  // Medicines
  if (sum.dosesDue >= 6 && sum.adherence !== null && sum.adherence < 0.8)
    add({
      id: "meds", level: "high", emoji: "💊", title: "Missed medicines", seen: "{p}% of doses taken in 2 weeks.", vars: { p: Math.round(sum.adherence * 100) },
      leads: m.conditions.includes("bp") ? ["Uncontrolled blood pressure", "Stroke", "Heart attack"] : m.conditions.includes("diabetes") ? ["Uncontrolled sugar", "Kidney, eye and nerve damage"] : ["The illness not being controlled"],
      act: "Keep medicines next to the toothbrush or tea, and use Fitly's dose reminders.", doctor: "Side effects? Tell your doctor instead of stopping.",
    });

  // Body weight and waist (South Asian cut-offs). Not in pregnancy: weight gain is expected and
  // weight-loss advice would be unsafe (interim rule until the clinical review).
  const pregnant = m.conditions.includes("pregnant");
  if (adult && !pregnant && m.heightCm > 0) {
    const b = bmi(currentWeight(s, m), m.heightCm);
    if (b >= 27.5)
      add({ id: "bmi", level: "high", emoji: "⚖️", title: "Weight in the obese range", seen: "BMI {b}. For Indians, 23 or more is overweight.", vars: { b: Math.round(b * 10) / 10 }, leads: ["Type 2 diabetes", "High blood pressure", "Heart disease", "Fatty liver", "Knee pain", "Sleep apnoea"], act: "Losing 5% of your weight lowers these risks a lot. Start with portion size and daily walks.", doctor: "Ask for sugar, cholesterol and liver tests." });
    else if (b >= 23)
      add({ id: "bmi", level: "watch", emoji: "⚖️", title: "Overweight", seen: "BMI {b}. For Indians, 23 or more is overweight.", vars: { b: Math.round(b * 10) / 10 }, leads: ["Type 2 diabetes", "High blood pressure", "Fatty liver"], act: "Smaller portions of rice and roti, more sabzi and protein, and 30 minutes of walking." });
    else if (b < 18.5)
      add({ id: "bmi", level: "watch", emoji: "⚖️", title: "Underweight", seen: "BMI {b}.", vars: { b: Math.round(b * 10) / 10 }, leads: ["Anaemia", "Weak bones", "Low immunity", "Tiredness"], act: "Eat 3 meals and 2 snacks with protein: nuts, milk, eggs, paneer, dal." });
  }
  const waist = liveReadings(m, "waist")[0]?.a ?? m.waistCm;
  const wl = m.sex === "female" ? 80 : 90;
  if (adult && !pregnant && waist && waist >= wl)
    add({ id: "waist", level: waist >= wl + 10 ? "high" : "watch", emoji: "📏", title: "Belly fat", seen: "Waist {w} cm; for Indians aim under {l} cm.", vars: { w: waist, l: wl }, leads: ["Type 2 diabetes", "Heart disease", "Fatty liver"], act: "Walk daily, cut sugar and fried snacks; belly fat drops first with exercise." });

  // Home readings
  const bp = liveReadings(m, "bp").slice(0, 3);
  if (bp.length) {
    const sys = avg(bp.map((r) => r.a))!;
    const dia = avg(bp.map((r) => r.b ?? 0))!;
    const v = { r: `${Math.round(sys)}/${Math.round(dia)}`, n: bp.length };
    if (sys >= 140 || dia >= 90)
      add({ id: "bp", level: "high", emoji: "🩺", title: "High blood pressure readings", seen: bp.length > 1 ? "Your last {n} readings average {r}." : "Your latest reading is {r}.", vars: v, leads: ["Stroke", "Heart attack", "Kidney damage", "Eye damage"], act: "Under 1 teaspoon of salt a day (count pickle, papad, namkeen), walk daily, sleep well.", doctor: "See a doctor this week. Do not start or stop tablets on your own." });
    else if (sys >= 130 || dia >= 80)
      add({ id: "bp", level: "watch", emoji: "🩺", title: "Blood pressure on the high side", seen: bp.length > 1 ? "Your last {n} readings average {r}." : "Your latest reading is {r}.", vars: v, leads: ["High blood pressure later", "Heart disease"], act: "Less salt, more walking, and check again in 2 weeks." });
  }
  const fasting = liveReadings(m, "sugar").filter((r) => r.tag === "fasting").slice(0, 3);
  if (fasting.length) {
    const f = avg(fasting.map((r) => r.a))!;
    if (f >= 126) add({ id: "sugar", level: "high", emoji: "🩸", title: "High fasting sugar", seen: "Fasting sugar averages {v} mg/dL.", vars: { v: Math.round(f) }, leads: ["Diabetes", "Heart disease", "Kidney, eye and nerve damage"], act: "Walk after every meal and cut sweets, sugary tea and maida.", doctor: "See a doctor and ask for an HbA1c test." });
    else if (f >= 100) add({ id: "sugar", level: "watch", emoji: "🩸", title: "Sugar in the pre-diabetes range", seen: "Fasting sugar averages {v} mg/dL.", vars: { v: Math.round(f) }, leads: ["Type 2 diabetes within a few years"], act: "Pre-diabetes often reverses: lose a little weight and walk 30 minutes a day." });
  }

  // Wellbeing answers
  const wb = Object.entries(s.habits ?? {})
    .filter(([d]) => d > addDays(today, -RISK_DAYS) && d <= today)
    .map(([, h]) => h[m.id])
    .filter((h): h is NonNullable<typeof h> => !!h);
  const moods = wb.map((h) => h.mood).filter((v): v is number => typeof v === "number");
  if (moods.length >= 5 && moods.filter((v) => v <= 2).length >= Math.max(4, moods.length / 2))
    add({ id: "mood", level: "watch", emoji: "💭", title: "Low mood on many days", seen: "Low mood on {n} of {d} days.", vars: { n: moods.filter((v) => v <= 2).length, d: moods.length }, leads: ["Depression", "Poor sleep", "Overeating or not eating", "Heart disease over time"], act: "Talk to someone you trust today, get daylight and a walk, and keep a regular sleep time.", doctor: "Feeling low for 2 weeks or more is common and treatable. Tele-MANAS is free and private: call 14416." });
  const stress = wb.map((h) => h.stress).filter((v): v is number => typeof v === "number");
  if (stress.length >= 5 && stress.filter((v) => v >= 3).length >= Math.max(4, stress.length / 2))
    add({ id: "stress", level: "watch", emoji: "😣", title: "High stress", seen: "High stress on {n} of {d} days.", vars: { n: stress.filter((v) => v >= 3).length, d: stress.length }, leads: ["High blood pressure", "Heart disease", "Acidity and IBS", "Poor sleep", "Anxiety"], act: "Try 5 minutes of slow breathing (4 seconds in, 6 out) twice a day, and a walk without your phone." });
  const screens = wb.map((h) => h.screen).filter((v): v is number => typeof v === "number");
  const scr = avg(screens);
  if (screens.length >= 5 && scr !== null && scr >= 4)
    add({ id: "screen", level: "watch", emoji: "📱", title: "Lots of screen time", seen: "About {n} hours a day outside work or study.", vars: { n: Math.round(scr) }, leads: ["Poor sleep", "Eye strain", "Neck and back pain", "Less movement and weight gain"], act: "No screens in the last hour before bed, and the 20-20-20 rule: every 20 minutes look 20 feet away for 20 seconds." });
  const outs = wb.map((h) => h.outdoor).filter((v): v is number => typeof v === "number");
  const out_ = avg(outs);
  if (outs.length >= 5 && out_ !== null && out_ < 10)
    add({ id: "outdoor", level: "watch", emoji: "☀️", title: "Little time outdoors", seen: "About {n} minutes of daylight a day on average.", vars: { n: Math.round(out_) }, leads: ["Vitamin D deficiency", "Weak bones and muscle aches", "Low mood"], act: "15 to 20 minutes of morning sun on arms and face, most days.", doctor: "Aches and tiredness? Ask about a vitamin D test." });
  const drinks = wb.reduce((a, h) => a + (h.drinks ?? 0), 0) / (RISK_DAYS / 7);
  if (drinks > (m.sex === "female" ? 7 : 14))
    add({ id: "drinks", level: "high", emoji: "🍺", title: "More alcohol than advised", seen: "About {n} drinks a week.", vars: { n: Math.round(drinks) }, leads: ["Fatty liver and cirrhosis", "High blood pressure", "Several cancers", "Accidents"], act: "Set alcohol-free days and halve the amount; there is no fully safe level." });
  const cyc = m.sex === "female" ? cycles(s, m) : null;
  if (cyc?.irregular)
    add({ id: "cycle", level: "watch", emoji: "🌸", title: "Irregular periods", seen: "Your recent cycles were {list} days long.", vars: { list: cyc.lengths.slice(-4).join(", ") }, leads: ["PCOS", "Thyroid problems", "Anaemia"], act: "Keep marking period days so the pattern is clear.", doctor: "Cycles shorter than 21 or longer than 35 days, or very heavy bleeding, are worth a gynaecologist visit." });

  // Habits and family history
  const ls = m.medical?.lifestyle;
  if (ls?.smoke === "yes")
    add({ id: "smoke", level: "high", emoji: "🚭", title: "Smoking or tobacco", seen: "You use tobacco.", leads: ["Heart attack and stroke", "Lung, mouth and throat cancer", "COPD", "TB"], act: "Call the free national quitline 1800-11-2356. Risk starts dropping within weeks of quitting.", doctor: "Ask your doctor about nicotine patches or gum." });
  if (ls?.alcohol === "often")
    add({ id: "alcohol", level: "high", emoji: "🍺", title: "Frequent alcohol", seen: "You drink often.", leads: ["Fatty liver and cirrhosis", "High blood pressure", "Several cancers", "Accidents"], act: "Keep at least 3 alcohol-free days a week and never drink and drive." });
  const fam = ls?.family ?? [];
  if (fam.length && adult) {
    const names: Record<string, string> = { diabetes: "Diabetes", heart: "Heart disease", bp: "High blood pressure", cancer: "Cancer", thyroid: "Thyroid" };
    add({ id: "family", level: "watch", emoji: "🧬", title: "Runs in the family", seen: "Close family have: {list}.", vars: { list: fam.map((f) => names[f]).join(", ") }, leads: fam.map((f) => names[f]), act: "It raises your risk, but daily habits decide a lot of it. Start check-ups earlier than others." });
  }

  // Check-ups
  // Only ones recorded before and now late; never-recorded ones are listed under Check-ups.
  const due = checkupsDue(m, today).filter((x) => x.state === "overdue").length;
  if (due && adult) add({ id: "checkups", level: "watch", emoji: "📋", title: "Check-ups overdue", seen: "{n} routine check-ups are overdue.", vars: { n: due }, leads: ["Silent problems found late"], act: "Book one visit and ask for the overdue tests." });

  out.sort((a, b) => (a.level === b.level ? 0 : a.level === "high" ? -1 : 1));
  return { risks: out, missing, days: RISK_DAYS };
}
