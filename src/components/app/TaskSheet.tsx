"use client";
// Opens from a checklist card on Today: what to eat or drink for this task (with vitamins and
// minerals), an activity logger for walking, sport and play, and why the task matters.
import { useDialog } from "@/lib/useDialog";
import { foodEmoji, tagEmoji } from "@/data/emoji";
import { useMemo, useState } from "react";
import Link from "next/link";
import { FOODS, type Food } from "@/data/foods";
import Icon3D from "@/components/Icon3D";
import { currentWeight, dailyTasks, isDone, targets, type Member, type Task } from "@/lib/family";
import {
  addFood, addMove, choicesFor, dailyNeeds, dayMoves, dayNutrients, fillGap, liveEntries, MOVES, moveKcal, movesComplete, NUTRIENTS, recovery, removeEntry, SUGARY,
  type Choice, type MoveKind,
} from "@/lib/diary";
import { getFamily, haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { getLang, t as tr, useLang } from "@/lib/i18n";
import { waterVolume } from "@/lib/water";

const FOOD_TASKS = new Set(["fruitveg", "protein", "water", "nosugar"]);
const MOVE_TASKS = new Set(["steps", "play", "workout", "stretch", "balance"]);

/** Why each task matters and how to do it well. */
export const TASK_INFO: Record<string, { why: string; tips: string[] }> = {
  water: { why: "Water keeps energy, focus and digestion steady, and protects the kidneys, more so in Indian summers.", tips: ["Start the day with a glass before tea.", "Keep a filled bottle where you can see it.", "Drink a glass with every meal."] },
  play: { why: "An hour of active play builds strong bones, muscles and a sharp mind, and helps children sleep well.", tips: ["Outdoor games beat screens: cycling, tag, skipping.", "Split it up: 20 minutes three times counts."] },
  steps: { why: "Walking every day lowers the risk of diabetes, heart disease and weight gain.", tips: ["Walk for 10 minutes after each meal.", "Take the stairs and walk while on phone calls."] },
  fruitveg: { why: "Fruit and vegetables give vitamins, minerals and fibre that protect the heart and gut and keep blood sugar steady.", tips: ["Add a bowl of salad (cucumber, onion, tomato) to lunch and dinner.", "Pick a different colour every time.", "Eat whole fruit rather than juice."] },
  protein: { why: "Protein at every meal keeps you full, builds muscle and helps children grow.", tips: ["Add dal, curd, paneer, chana, eggs or fish to each meal.", "A handful of roasted chana makes a good snack."] },
  feeds: { why: "Breast milk or formula gives a baby all the water and food they need for the first 6 months. After that, solid foods are added slowly, as your doctor advises.", tips: ["Feed when the baby shows hunger signs.", "Ask your doctor before giving water, juice or other foods.", "Wet nappies through the day are a sign of enough milk."] },
  floorplay: { why: "Moving freely on the floor builds a baby's strength and coordination. Screens are not recommended under 2 years.", tips: ["Short tummy time a few times a day, while awake and watched.", "Talk, sing and read to the baby instead of screen time."] },
  sleep: { why: "Good sleep repairs the body, controls appetite and lifts mood.", tips: ["No screens 30 minutes before bed.", "Keep the same bedtime, even on weekends."] },
  balance: { why: "Balance exercises prevent falls, the most common cause of injury after 60.", tips: ["Stand on one leg holding a chair for 30 seconds each side.", "Walk heel to toe along a straight line."] },
  screen: { why: "Less screen time means better sleep, eyesight and more time to play.", tips: ["Keep phones out of the bedroom.", "Swap one show for an outdoor game."] },
  workout: { why: "Your sport or workout builds fitness and strength and keeps stress low.", tips: ["Warm up for 5 minutes first.", "Drink water before and after."] },
  stretch: { why: "Stretching and yoga ease back pain, stiffness and stress.", tips: ["Try 5 rounds of surya namaskar.", "Stretch after sitting for long."] },
  breaks: { why: "Sitting for hours slows blood flow and harms the back; short breaks undo much of it.", tips: ["Stand up every hour and walk for 2 to 5 minutes.", "Take calls standing up."] },
  nosugar: { why: "Sugary drinks and sweets push up weight and blood sugar without filling you up.", tips: ["Swap cold drinks for nimbu pani without sugar or chaas.", "Have fruit when you want something sweet."] },
  meds: { why: "Taking medicines on time keeps your condition under control.", tips: ["Keep them next to your toothbrush.", "Set a reminder for each dose."] },
  sugar: { why: "Noting your blood sugar shows what works and helps your doctor adjust treatment.", tips: ["Test at the same times each day.", "Write down what you ate before a high reading."] },
  salt: { why: "Less salt lowers blood pressure and protects the heart and kidneys.", tips: ["Taste before adding salt.", "Go easy on pickle, papad and namkeen."] },
};

/** When to stop and call for help, on the tasks where an emergency could come up. */
const EMERGENCY: Record<string, string> = {
  sugar: "Sugar above 300 mg/dL with vomiting or drowsiness, or below 70 with sweating, shaking or confusion: get help now.",
  meds: "Chest pain, fainting, trouble breathing or sudden weakness on one side: get help now. Don't wait.",
  salt: "BP above 180/120 with headache, chest pain or blurred vision: get help now.",
  workout: "Chest pain, dizziness or unusual breathlessness while exercising: stop and get help.",
  steps: "Chest pain, dizziness or unusual breathlessness while walking: stop and get help.",
};

export function foodName(f: Food): string {
  const l = getLang();
  return l === "hi" ? f.hindi : l === "bn" ? f.bengali ?? f.name : f.name;
}

const fmt = (n: number) => (n >= 10 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));

type Props = { member: Member; task: Task; date: string; onSet: (task: Task, value: number) => void; onClose: () => void };

export default function TaskSheet({ member, task, date, onSet, onClose }: Props) {
  useLang();
  const s = useFamily();
  const v = s.logs[date]?.[member.id]?.[task.id] ?? 0;
  const done = isDone(task, v);
  const info = TASK_INFO[task.id];
  const dlg = useDialog(onClose);
  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div ref={dlg} className="sheet task-sheet" role="dialog" aria-modal="true" aria-label={tr(task.title)} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <header className="ts-head">
          <Icon3D name={task.icon} size={48} />
          <div>
            <h2>{tr(task.title)}</h2>
            <p className="muted small">
              {task.target > 1 ? tr("{v} of {n} {unit}", { v, n: task.target, unit: task.unit ?? "" }) : done ? tr("Done today") : tr("Not done yet")}
              {task.id === "water" && ` · ${waterVolume(v)}`}
            </p>
          </div>
          <button type="button" className="ts-close" aria-label={tr("Close")} onClick={onClose}>
            ×
          </button>
        </header>
        {info && (
          <div className="ts-why">
            <p>{tr(info.why)}</p>
            <ul>
              {info.tips.map((x) => (
                <li key={x}>{tr(x)}</li>
              ))}
            </ul>
          </div>
        )}
        {EMERGENCY[task.id] && (
          <p className="emergency-note" role="note">
            <span aria-hidden>🚑</span>
            <span>
              {tr(EMERGENCY[task.id])}{" "}
              <a href="tel:108">{tr("Call 108")}</a> · <a href="tel:112">{tr("Call 112")}</a>
            </span>
          </p>
        )}
        {FOOD_TASKS.has(task.id) && <FoodPicker member={member} task={task} date={date} value={v} onSet={onSet} />}
        {MOVE_TASKS.has(task.id) && <MoveLogger member={member} date={date} onSet={onSet} />}
        {task.target === 1 && (
          <button type="button" className={`btn ${done ? "btn-ghost" : ""}`} onClick={() => onSet(task, done ? 0 : 1)}>
            {done ? tr("Mark as not done") : tr("Mark as done")}
          </button>
        )}
        {task.target > 1 && !FOOD_TASKS.has(task.id) && (
          <button type="button" className="btn" onClick={() => onSet(task, v + 1)}>
            {tr("Add one")}
          </button>
        )}
      </div>
    </div>
  );
}

function FoodPicker({ member, task, date, value, onSet }: { member: Member; task: Task; date: string; value: number; onSet: Props["onSet"] }) {
  const s = useFamily();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const day = s.diary?.[date]?.[member.id];
  const kg = currentWeight(s, member);
  const activeMin = dayMoves(day?.moves, kg).minutes;
  const choices = useMemo(() => choicesFor(task.id, member, date, { activeMin }), [task.id, member, date, activeMin]);
  const mine = liveEntries(day?.food).filter((e) => e.task === task.id);
  const nut = dayNutrients(day?.food, member, date);

  const add = (f: Food) => {
    updateFamily((st) => ({ ...st, diary: addFood(st.diary, date, member.id, f.slug, task.id) }));
    haptic(8);
    if (task.id === "fruitveg" || task.id === "water") onSet(task, value + 1);
    else if (task.id === "protein" && value < 1) onSet(task, 1);
  };
  const remove = (id: string) => {
    updateFamily((st) => ({ ...st, diary: removeEntry(st.diary, date, member.id, id) }));
    if (task.id === "fruitveg" || task.id === "water") onSet(task, Math.max(0, value - 1));
  };
  const shown = all ? choices.filter((c) => !q || foodName(c.food).toLowerCase().includes(q.toLowerCase()) || c.food.name.toLowerCase().includes(q.toLowerCase())) : choices.slice(0, 6);

  return (
    <div className="ts-food">
      {task.id === "water" && (
        <button type="button" className="btn ts-water" onClick={() => onSet(task, value + 1)}>
          <Icon3D name="water" size={28} /> {tr("+ 1 glass of water (250 ml)")}
        </button>
      )}
      {mine.length > 0 && (
        <div>
          <h3 className="ts-h">{tr("Today so far")}</h3>
          <div className="chips ts-picked">
            {mine.map((e) => {
              const f = FOODS.find((x) => x.slug === e.slug);
              return (
                <button key={e.id} type="button" onClick={() => remove(e.id)} aria-label={tr("Remove {name}", { name: f ? foodName(f) : e.slug })}>
                  {f && <span aria-hidden>{foodEmoji(f)}</span>} {f ? foodName(f) : e.slug} <span aria-hidden>×</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {task.id === "nosugar" && <SugarList />}
      <h3 className="ts-h">
        {task.id === "water" ? tr("Other drinks that count") : task.id === "nosugar" ? tr("Better swaps") : tr("Recommended for {name}", { name: member.name })}
      </h3>
      {all && <input className="ts-search" type="search" placeholder={tr("Search foods")} value={q} onChange={(e) => setQ(e.target.value)} />}
      <ul className="ts-choices">
        {shown.map((c) => (
          <ChoiceRow key={c.food.slug} c={c} member={member} date={date} open={open === c.food.slug} onToggle={() => setOpen(open === c.food.slug ? null : c.food.slug)} onAdd={() => add(c.food)} />
        ))}
      </ul>
      {choices.length > 6 && (
        <button type="button" className="link-button" onClick={() => setAll(!all)}>
          {all ? tr("Show fewer") : tr("Show all {n} choices", { n: choices.length })}
        </button>
      )}
      {(task.id === "fruitveg" || task.id === "protein") && <NutrientBars nut={nut} member={member} date={date} onAdd={add} />}
      <p className="muted tiny">{tr("Nutrition values are approximate, per usual home serving.")} <Link href="/calories">{tr("All foods →")}</Link></p>
    </div>
  );
}

function ChoiceRow({ c, member, date, open, onToggle, onAdd }: { c: Choice; member: Member; date: string; open: boolean; onToggle: () => void; onAdd: () => void }) {
  const f = c.food;
  const need = dailyNeeds(member, date);
  return (
    <li className={`ts-choice${open ? " is-open" : ""}`}>
      <span className="food-pic" aria-hidden>
        {foodEmoji(f)}
      </span>
      <button type="button" className="ts-choice-main" onClick={onToggle} aria-expanded={open}>
        <b>{foodName(f)}</b>
        <span className="muted small">
          {tr(f.serving)} · {f.kcal} kcal{f.protein >= 3 ? ` · ${fmt(f.protein)} g ${tr("protein")}` : ""}
        </span>
        <span className="ts-tags">
          {c.why.map((w) => (
            <i key={w}>
              {tagEmoji(w) && <span aria-hidden>{tagEmoji(w)} </span>}
              {tr(w)}
            </i>
          ))}
        </span>
        {c.caution && <span className="ts-caution">{tr(c.caution)}</span>}
      </button>
      <button type="button" className="ts-add" onClick={onAdd} aria-label={tr("Add {name}", { name: foodName(f) })}>
        +
      </button>
      {open && (
        <dl className="ts-nutri">
          <div>
            <dt>🥬 {tr("Fibre")}</dt>
            <dd>{fmt(f.fiber)} g</dd>
          </div>
          <div>
            <dt>🌾 {tr("Carbs")}</dt>
            <dd>{fmt(f.carbs)} g</dd>
          </div>
          <div>
            <dt>🧈 {tr("Fat")}</dt>
            <dd>{fmt(f.fat)} g</dd>
          </div>
          {f.micros &&
            NUTRIENTS.filter((n) => n.key !== "fiber").map((n) => {
              const val = f.micros![n.key as keyof typeof f.micros];
              return (
                <div key={n.key}>
                  <dt>
                    {tagEmoji(n.label)} {tr(n.label)}
                  </dt>
                  <dd>
                    {fmt(val)} {n.unit} <small>({Math.round((val / need[n.key]) * 100)}%)</small>
                  </dd>
                </div>
              );
            })}
        </dl>
      )}
    </li>
  );
}

function SugarList() {
  const list = SUGARY.map((s) => FOODS.find((f) => f.slug === s)).filter((f): f is Food => Boolean(f));
  return (
    <div>
      <h3 className="ts-h">{tr("Avoid today")}</h3>
      <ul className="ts-avoid">
        {list.map((f) => (
          <li key={f.slug}>
            <b>
              <span aria-hidden>{foodEmoji(f)}</span> {foodName(f)}
            </b>
            <span className="muted small">
              {f.kcal} kcal · {fmt(f.carbs)} g {tr("carbs")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NutrientBars({ nut, member, date, onAdd }: { nut: ReturnType<typeof dayNutrients>; member: Member; date: string; onAdd: (f: Food) => void }) {
  const gap = fillGap(nut.lowest.key, member, date);
  return (
    <div className="ts-bars">
      <h3 className="ts-h">{tr("Vitamins and minerals from today's picks")}</h3>
      <ul>
        {NUTRIENTS.map((n) => {
          const pct = Math.min(1, nut.sum[n.key] / nut.need[n.key]);
          return (
            <li key={n.key}>
              <span>
                <span aria-hidden>{tagEmoji(n.label)}</span> {tr(n.label)} <small className="muted">· {tr(n.helps)}</small>
              </span>
              <div className="bar">
                <div style={{ width: `${pct * 100}%` }} />
              </div>
              <b>{Math.round(pct * 100)}%</b>
            </li>
          );
        })}
      </ul>
      <p className="small">
        {tr("Lowest today: {n}. Try:", { n: tr(nut.lowest.label) })}{" "}
        {gap.map((f, i) => (
          <span key={f.slug}>
            {i > 0 && ", "}
            <button type="button" className="link-button" onClick={() => onAdd(f)}>
              <span aria-hidden>{foodEmoji(f)}</span> {foodName(f)}
            </button>
          </span>
        ))}
      </p>
    </div>
  );
}

const MINUTES = [10, 20, 30, 45, 60, 90];

function MoveLogger({ member, date, onSet }: { member: Member; date: string; onSet: Props["onSet"] }) {
  const s = useFamily();
  const kg = currentWeight(s, member);
  const young = (targets(member, date).stage === "child" || targets(member, date).stage === "teen");
  const mineFirst = [...(member.routine?.sports ?? [])] as MoveKind[];
  const base: MoveKind[] = young ? ["play", "cycling", "running", "football", "cricket", "badminton", "skipping", "dance", "swimming", "yoga"] : ["walking", "running", "yoga", "stretching", "gym", "cycling", "cricket", "badminton", "football", "swimming", "dance", "homeworkout", "skipping"];
  const sports = [...new Set([...mineFirst, ...base])];
  const [sport, setSport] = useState<MoveKind>(sports[0]);
  const [mins, setMins] = useState(30);
  const day = dayMoves(s.diary?.[date]?.[member.id]?.moves, kg);
  const rec = recovery(day.minutes);

  const log = () => {
    updateFamily((st) => ({ ...st, diary: addMove(st.diary, date, member.id, sport, mins) }));
    haptic(10);
    // Tick every task this activity has now earned.
    const st = getFamily();
    const tasks = dailyTasks(member, date);
    const earned = movesComplete(tasks.map((t) => t.id), st.diary?.[date]?.[member.id]?.moves, targets(member, date, kg).steps, kg);
    for (const id of earned) {
      const t = tasks.find((x) => x.id === id)!;
      if (!isDone(t, st.logs[date]?.[member.id]?.[id])) onSet(t, 1);
    }
  };

  return (
    <div className="ts-move">
      <h3 className="ts-h">{tr("Log a game, sport or workout")}</h3>
      <div className="chips">
        {sports.map((x) => (
          <button key={x} type="button" aria-pressed={x === sport} onClick={() => setSport(x)}>
            {tr(MOVES[x])}
          </button>
        ))}
      </div>
      <div className="chips">
        {MINUTES.map((m) => (
          <button key={m} type="button" aria-pressed={m === mins} onClick={() => setMins(m)}>
            {tr("{n} min", { n: m })}
          </button>
        ))}
      </div>
      <button type="button" className="btn" onClick={log}>
        {tr("Add {sport}, {n} min (about {kcal} kcal)", { sport: tr(MOVES[sport]), n: mins, kcal: moveKcal(sport, mins, kg) })}
      </button>
      {day.list.length > 0 && (
        <>
          <h3 className="ts-h">{tr("Today so far")}</h3>
          <ul className="ts-moves">
            {day.list.map((x) => (
              <li key={x.id}>
                <span>
                  <b>{tr(MOVES[x.sport])}</b> · {tr("{n} min", { n: x.minutes })} · {moveKcal(x.sport, x.minutes, kg)} kcal
                </span>
                <button type="button" className="link-button" onClick={() => updateFamily((st) => ({ ...st, diary: removeEntry(st.diary, date, member.id, x.id) }))}>
                  {tr("Remove")}
                </button>
              </li>
            ))}
          </ul>
          <p className="small">
            {tr("Total: {n} active minutes, about {kcal} kcal burned", { n: day.minutes, kcal: day.kcal })}
            {day.steps > 0 && ` · ${tr("about {n} steps", { n: day.steps.toLocaleString("en-IN") })}`}
          </p>
        </>
      )}
      {rec && (
        <div className="ts-recover">
          <Icon3D name="water" size={32} />
          <p className="small">
            {rec.glasses === 1
              ? tr("After {n} active minutes, drink 1 extra glass of water and refuel with:", { n: day.minutes })
              : tr("After {n} active minutes, drink {g} extra glasses of water and refuel with:", { n: day.minutes, g: rec.glasses })}{" "}
            {rec.foods
              .map((sl) => FOODS.find((f) => f.slug === sl))
              .filter((f): f is Food => Boolean(f) && (f!.diet === "veg" || member.diet !== "veg"))
              .map((f) => foodName(f))
              .join(", ")}
          </p>
        </div>
      )}
      <p className="muted tiny">{tr("30 minutes of any sport also counts as your walk. Calories are estimates for your weight.")}</p>
    </div>
  );
}
