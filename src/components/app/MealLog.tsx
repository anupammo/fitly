"use client";
// Today's meals by slot (breakfast, tiffin, lunch, snacks, dinner, drinks) with calories,
// protein, vitamins and minerals, a one-tap "Had my usual", and local foods for what is missing.
import { useDialog } from "@/lib/useDialog";
import { searchFoods } from "@/lib/foodSearch";
import { seasonalNow } from "@/lib/kitchen";
import { useMemo, useState } from "react";
import { FOODS, FOOD_CATEGORIES, type Food } from "@/data/foods";
import { categoryEmoji, foodEmoji, tagEmoji } from "@/data/emoji";
import { autoRecord } from "@/lib/mealCheck";
import { addFood, dailyNeeds, NUTRIENTS, removeEntry, setQty, type FoodEntry } from "@/lib/diary";
import { currentWeight, isPregnant, targets, type Member } from "@/lib/family";
import { commonFor, dayGaps, dayKcal, eatsOk, mealDay, slotAt, slotTarget, SLOTS, type MealSlot } from "@/lib/meals";
import { haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import { foodName } from "./TaskSheet";
import DayProfileSheet from "./DayProfileSheet";

const FRUIT_VEG = new Set(["Fruits", "Vegetables & Salad"]);
const VEG_DISHES = new Set(["aloo-gobi", "bhindi-masala", "mixed-veg", "palak-paneer", "sambar", "sprouts-salad"]);
const fmt = (n: number) => (n >= 10 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));

type Props = { member: Member; date: string; onTask: (id: string, delta: number) => void };

/** Fruit and vegetable servings and protein a food brings to the checklist. */
function checklistBits(f: Food, qty: number) {
  return { fruitveg: FRUIT_VEG.has(f.category) || VEG_DISHES.has(f.slug) ? Math.max(1, Math.round(qty)) : 0, protein: f.protein * qty >= 7 };
}

export default function MealLog({ member, date, onTask }: Props) {
  useLang();
  const s = useFamily();
  const [adding, setAdding] = useState<MealSlot | null>(null);
  const [setup, setSetup] = useState(false);
  const [more, setMore] = useState(false);
  const entries = s.diary?.[date]?.[member.id]?.food;
  const day = useMemo(() => mealDay(entries, member), [entries, member]);
  const kg = currentWeight(s, member);
  const t = targets(member, date, kg);
  const budget = dayKcal(member, t, isPregnant(member));
  const proteinG = t.proteinG ?? Math.round(kg * (t.age < 18 ? 1 : 0.83));
  // The family's own kitchen and what's in season come first when filling a gap.
  const prefer = useMemo(() => new Set([...(s.kitchen?.items ?? []), ...seasonalNow(s, Number(date.slice(5, 7)))]), [s, date]);
  const gaps = useMemo(() => dayGaps(day.total, member, date, s.region, proteinG, prefer), [day.total, member, date, s.region, proteinG, prefer]);
  const need = dailyNeeds(member, date);
  const nowSlot = slotAt(member.day, new Date());
  const usualSlots = SLOTS.filter((x) => (member.day?.usual?.[x.id]?.length ?? 0) > 0);

  const add = (f: Food, slot: MealSlot, qty = 1) => {
    // Lunch or dinner logged around its usual time also records when it was eaten.
    updateFamily((st) => autoRecord({ ...st, diary: addFood(st.diary, date, member.id, f.slug, "", undefined, { slot, qty }) }, date, member, slot));
    const b = checklistBits(f, qty);
    if (b.fruitveg) onTask("fruitveg", b.fruitveg);
    if (b.protein) onTask("protein", 1);
    haptic(8);
  };
  const remove = (e: FoodEntry, f: Food) => {
    updateFamily((st) => ({ ...st, diary: removeEntry(st.diary, date, member.id, e.id) }));
    const b = checklistBits(f, e.qty ?? 1);
    if (b.fruitveg) onTask("fruitveg", -b.fruitveg);
  };
  const usual = (slot: MealSlot) => {
    for (const u of member.day?.usual?.[slot] ?? []) {
      const f = FOODS.find((x) => x.slug === u.slug);
      if (f) add(f, slot, u.qty);
    }
  };

  const pct = Math.min(1, day.total.kcal / budget);
  return (
    <section className="section-tight meal-log" id="meals">
      <div className="section-head">
        <h2>{tr("{name}'s meals today", { name: member.name })}</h2>
        <span className="muted small">
          {Math.round(day.total.kcal)} / {budget} kcal
        </span>
      </div>
      <div className="meal-sum">
        <div className="meal-kcal">
          <div className="bar">
            <div style={{ width: `${pct * 100}%`, background: day.total.kcal > budget * 1.1 ? "#ef4444" : undefined }} />
          </div>
          <small className="muted">
            {day.total.kcal > budget * 1.1
              ? tr("{n} kcal over today's budget", { n: Math.round(day.total.kcal - budget) })
              : tr("{n} kcal left for today", { n: Math.max(0, Math.round(budget - day.total.kcal)) })}
          </small>
        </div>
        <dl className="meal-macros">
          <div>
            <dt>💪 {tr("Protein")}</dt>
            <dd>
              {fmt(day.total.protein)}/{proteinG} g
            </dd>
          </div>
          <div>
            <dt>🌾 {tr("Carbs")}</dt>
            <dd>{fmt(day.total.carbs)} g</dd>
          </div>
          <div>
            <dt>🧈 {tr("Fat")}</dt>
            <dd>{fmt(day.total.fat)} g</dd>
          </div>
          <div>
            <dt>🥬 {tr("Fibre")}</dt>
            <dd>
              {fmt(day.total.fiber)}/{need.fiber} g
            </dd>
          </div>
        </dl>
      </div>

      {!member.day && (
        <button type="button" className="meal-setup" onClick={() => setSetup(true)}>
          <span aria-hidden>🗓️</span>
          <span>
            <b>{tr("Tell Fitly about {name}'s day", { name: member.name })}</b>
            <small>{tr("Meal times, workout, breaks, sport days and what you usually eat. Then log a whole meal in one tap.")}</small>
          </span>
          <span aria-hidden>›</span>
        </button>
      )}

      <ul className="meal-slots">
        {day.slots
          .filter((x) => x.slot === "drinks" || !member.day || member.day.meals[x.slot as Exclude<MealSlot, "drinks">] || x.entries.length > 0)
          .map((x) => {
            const meta = SLOTS.find((z) => z.id === x.slot)!;
            const target = slotTarget(x.slot, budget, member.day);
            const time = x.slot === "drinks" ? "" : member.day?.meals[x.slot as Exclude<MealSlot, "drinks">] ?? meta.time;
            const hasUsual = (member.day?.usual?.[x.slot]?.length ?? 0) > 0;
            return (
              <li key={x.slot} className={`meal-slot${x.slot === nowSlot ? " is-now" : ""}`}>
                <div className="meal-slot-head">
                  <span className="meal-slot-emoji" aria-hidden>{meta.emoji}</span>
                  <b>{tr(meta.label)}</b>
                  {time && <small className="muted">{time}</small>}
                  <span className="meal-slot-kcal">
                    {Math.round(x.totals.kcal)}
                    {target ? `/${target}` : ""} kcal
                  </span>
                </div>
                {x.entries.length > 0 && (
                  <ul className="meal-items">
                    {x.entries.map(({ e, f }) => {
                      const q = e.qty ?? 1;
                      return (
                        <li key={e.id}>
                          <span className="meal-emoji" aria-hidden>{foodEmoji(f)}</span>
                          <span className="meal-name">
                            {foodName(f)}
                            <small className="muted">
                              {" "}
                              · {q === 1 ? tr(f.serving) : `${q} × ${tr(f.serving)}`} · {Math.round(f.kcal * q)} kcal · {fmt(f.protein * q)} g {tr("protein")}
                            </small>
                          </span>
                          <span className="mini-step">
                            <button
                              type="button"
                              aria-label={tr("Less of {food}", { food: foodName(f) })}
                              onClick={() => (q <= 0.5 ? remove(e, f) : updateFamily((st) => ({ ...st, diary: setQty(st.diary, date, member.id, e.id, q - 0.5) })))}
                            >
                              −
                            </button>
                            <button
                              type="button"
                              aria-label={tr("More of {food}", { food: foodName(f) })}
                              onClick={() => updateFamily((st) => ({ ...st, diary: setQty(st.diary, date, member.id, e.id, q + 0.5) }))}
                            >
                              +
                            </button>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <div className="meal-actions">
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setAdding(x.slot)}>
                    + {tr("Add food")}
                  </button>
                  {hasUsual && x.entries.length === 0 && (
                    <button type="button" className="btn btn-sm" onClick={() => usual(x.slot)}>
                      ✓ {tr("Had my usual")}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
      </ul>

      {gaps.length > 0 && day.total.kcal > 0 && (
        <div className="meal-gaps">
          <h3 className="ts-h">{tr("To complete today's nutrition")}</h3>
          <ul>
            {gaps.slice(0, 3).map((g) => (
              <li key={g.key}>
                <span>
                  <b>
                    <span aria-hidden>{tagEmoji(g.label)}</span> {tr(g.label)}
                  </b>{" "}
                  <small className="muted">
                    {fmt(g.have)}/{fmt(g.need)} {g.unit}
                  </small>
                </span>
                <div className="food-chips">
                  {g.foods.map((f) => (
                    <button key={f.slug} type="button" onClick={() => add(f, f.category === "Drinks" ? "drinks" : nowSlot)} aria-label={tr("Add {food}", { food: foodName(f) })}>
                      <span aria-hidden>{foodEmoji(f)}</span> {foodName(f)}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <small className="muted">{tr("Local, fresh picks first. Tap one to add it to {meal}.", { meal: tr(SLOTS.find((z) => z.id === nowSlot)!.label) })}</small>
        </div>
      )}

      <button type="button" className="link-button meal-more" onClick={() => setMore(!more)} aria-expanded={more}>
        {more ? tr("Hide vitamins and minerals") : tr("Vitamins and minerals today")}
      </button>
      {more && (
        <div className="ts-bars">
          <ul>
            {NUTRIENTS.map((n) => {
              const have = day.total[n.key];
              const p = Math.min(1, have / need[n.key]);
              return (
                <li key={n.key}>
                  <span>
                    <span aria-hidden>{tagEmoji(n.label)}</span> {tr(n.label)}{" "}
                    <small className="muted">
                      · {fmt(have)}/{need[n.key]} {n.unit}
                    </small>
                  </span>
                  <div className="bar">
                    <div style={{ width: `${p * 100}%` }} />
                  </div>
                  <b>{Math.round(p * 100)}%</b>
                </li>
              );
            })}
          </ul>
          <small className="muted tiny">{tr("Approximate values per serving (IFCT 2017, USDA). Daily needs from ICMR-NIN 2020.")}</small>
        </div>
      )}
      <p className="meal-foot">
        <button type="button" className="link-button" onClick={() => setSetup(true)}>
          {member.day ? tr("Edit routine and usual meals") : tr("Set up routine and usual meals")}
        </button>
        {usualSlots.length > 0 && <span className="muted small"> · {usualSlots.length === 1 ? tr("1 usual meal saved") : tr("{n} usual meals saved", { n: usualSlots.length })}</span>}
      </p>

      {adding && <AddFoodSheet member={member} slot={adding} onAdd={(f, q) => add(f, adding, q)} onClose={() => setAdding(null)} />}
      {setup && <DayProfileSheet member={member} onClose={() => setSetup(false)} start={member.day ? 3 : 0} />}
    </section>
  );
}

function AddFoodSheet({ member, slot, onAdd, onClose }: { member: Member; slot: MealSlot; onAdd: (f: Food, qty: number) => void; onClose: () => void }) {
  const dlg = useDialog(onClose);
  useLang();
  const meta = SLOTS.find((x) => x.id === slot)!;
  const [cat, setCat] = useState<string | null>(slot === "drinks" ? "Drinks" : null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [qty, setQ2] = useState(1);
  const [added, setAdded] = useState<string[]>([]);
  const usual = (member.day?.usual?.[slot] ?? []).map((u) => FOODS.find((f) => f.slug === u.slug)).filter((f): f is Food => !!f);
  const region = useFamily().region;
  const term = q.trim().toLowerCase();
  const list =
    !term && !cat
      ? commonFor(slot, member, region).filter((f) => !usual.includes(f))
      : term
        ? searchFoods(term, FOODS.filter((f) => eatsOk(member, f)), 40)
        : FOODS.filter((f) => eatsOk(member, f) && f.category === cat).slice(0, 60);

  const row = (f: Food) => {
    const isOpen = open === f.slug;
    return (
      <li key={f.slug} className={isOpen ? "is-open" : undefined}>
        <button type="button" className="food-row" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : f.slug); setQ2(1); }}>
          <span className="meal-emoji" aria-hidden>{foodEmoji(f)}</span>
          <span className="meal-name">
            {foodName(f)}
            <small className="muted">
              {" "}
              · {tr(f.serving)} · {f.kcal} kcal
            </small>
          </span>
          {added.includes(f.slug) && <span className="food-added" aria-label={tr("Added")}>✓</span>}
        </button>
        {isOpen && (
          <div className="food-detail">
            <dl className="ts-nutri">
              <div><dt>{tr("Calories")}</dt><dd>{Math.round(f.kcal * qty)} kcal</dd></div>
              <div><dt>{tr("Protein")}</dt><dd>{fmt(f.protein * qty)} g</dd></div>
              <div><dt>{tr("Carbs")}</dt><dd>{fmt(f.carbs * qty)} g</dd></div>
              <div><dt>{tr("Fat")}</dt><dd>{fmt(f.fat * qty)} g</dd></div>
              <div><dt>{tr("Fibre")}</dt><dd>{fmt(f.fiber * qty)} g</dd></div>
              {f.micros &&
                NUTRIENTS.filter((n) => n.key !== "fiber").map((n) => (
                  <div key={n.key}>
                    <dt>
                      {tagEmoji(n.label)} {tr(n.label)}
                    </dt>
                    <dd>
                      {fmt((f.micros![n.key as keyof typeof f.micros] ?? 0) * qty)} {n.unit}
                    </dd>
                  </div>
                ))}
            </dl>
            <div className="food-qty">
              <span className="mini-step">
                <button type="button" aria-label={tr("Less")} onClick={() => setQ2(Math.max(0.5, qty - 0.5))}>−</button>
                <b>{qty}</b>
                <button type="button" aria-label={tr("More")} onClick={() => setQ2(Math.min(5, qty + 0.5))}>+</button>
              </span>
              <small className="muted">× {tr(f.serving)}</small>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onAdd(f, qty);
                  setAdded((a) => [...a, f.slug]);
                  setOpen(null);
                }}
              >
                {tr("Add")}
              </button>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div ref={dlg} className="sheet task-sheet" role="dialog" aria-modal="true" aria-label={tr("Add to {meal}", { meal: tr(meta.label) })} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <header className="ts-head">
          <span className="day-emoji" aria-hidden>{meta.emoji}</span>
          <div>
            <h2>{tr("Add to {meal}", { meal: tr(meta.label) })}</h2>
            <p className="muted small">{tr("Tap a food to see its calories, vitamins and minerals.")}</p>
          </div>
          <button type="button" className="ts-close" aria-label={tr("Close")} onClick={onClose}>
            ×
          </button>
        </header>
        <input type="search" className="day-search" placeholder={tr("Search any food or drink")} value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="cat-row" role="group" aria-label={tr("Food groups")}>
          <button type="button" aria-pressed={cat === null} onClick={() => setCat(null)}>
            ⭐ {tr("Suggested")}
          </button>
          {FOOD_CATEGORIES.map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {categoryEmoji(c)} {tr(c)}
            </button>
          ))}
        </div>
        {!term && !cat && usual.length > 0 && (
          <>
            <h3 className="ts-h">{tr("Your usual")}</h3>
            <ul className="food-list">{usual.map(row)}</ul>
            <h3 className="ts-h">{tr("More foods")}</h3>
          </>
        )}
        <ul className="food-list">{list.map(row)}</ul>
        {list.length === 0 && <p className="muted small">{tr("No food matches. Try another word.")}</p>}
        <button type="button" className="btn" onClick={onClose}>
          {tr("Done")}
        </button>
      </div>
    </div>
  );
}
