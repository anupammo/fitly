"use client";
// How someone takes their tea and coffee: which kind, sugar or jaggery and how much, and when in
// the day. Shows what a usual day adds up to: cups, calories, sugar and caffeine.
import { useEffect, useState } from "react";
import type { Member } from "@/lib/family";
import { cleanDrinks, DRINK_TIMES, DRINKS, drinkDay, MAX_DRINKS, SWEETS, TSP_CHOICES, type DrinkHabit, type DrinkKind, type DrinkTime, type Sweet } from "@/lib/kitchen";
import { newId } from "@/lib/diary";
import { fx, haptic, updateFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";

export function DrinkSummary({ m, today }: { m: Member; today: string }) {
  if (!m.drinks) return <small className="muted">{tr("Not set yet. Tap to add")}</small>;
  if (!m.drinks.length) return <small className="muted">{tr("No tea or coffee")}</small>;
  const d = drinkDay({ ...m }, today);
  return (
    <small className="muted">
      {m.drinks.map((h) => DRINKS[h.kind].emoji).join("")} {tr("{n} cups a day", { n: d.cups })} · {d.kcal} kcal · {tr("{g} g sugar", { g: d.sugarG })}
    </small>
  );
}

const blank = (): DrinkHabit => ({ id: newId(), kind: "milk-tea", sweet: "sugar", tsp: 1, times: ["wake", "evening"] });

export default function DrinkSheet({ member, today, onClose }: { member: Member; today: string; onClose: () => void }) {
  const [list, setList] = useState<DrinkHabit[]>(() => (member.drinks?.length ? member.drinks.map((d) => ({ ...d, times: [...d.times] })) : [blank()]));
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);

  const set = (i: number, change: Partial<DrinkHabit>) => setList((l) => l.map((x, j) => (j === i ? { ...x, ...change } : x)));
  const clean = cleanDrinks(list);
  const day = drinkDay({ ...member, drinks: clean }, today);
  const first = member.name.split(" ")[0];

  const save = (drinks: DrinkHabit[]) => {
    haptic([10, 30, 10]);
    updateFamily((st) => ({ ...st, members: st.members.map((m) => (m.id === member.id ? { ...m, drinks } : m)) }));
    fx({ kind: "toast", text: drinks.length ? tr("Saved {name}'s tea and coffee ☕", { name: first }) : tr("Noted: {name} doesn't take tea or coffee.", { name: first }) });
    onClose();
  };

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="sheet drink-sheet" role="dialog" aria-modal="true" aria-labelledby="drink-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <h2 id="drink-title">☕ {tr("How does {name} take tea and coffee?", { name: first })}</h2>

        {list.map((x, i) => (
          <fieldset key={x.id} className="med-edit">
            <legend className="small">
              {tr("Drink {n}", { n: i + 1 })}
            </legend>
            <div className="drink-kinds" role="radiogroup" aria-label={tr("Kind")}>
              {(Object.keys(DRINKS) as DrinkKind[]).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={x.kind === k} className="sport-opt" onClick={() => set(i, { kind: k })}>
                  <span aria-hidden>{DRINKS[k].emoji}</span>
                  <small>{tr(DRINKS[k].label)}</small>
                </button>
              ))}
            </div>
            <div className="field">
              <span className="small">{tr("Sweetened with")}</span>
              <div className="chips" role="radiogroup" aria-label={tr("Sweetened with")}>
                {(Object.keys(SWEETS) as Sweet[]).map((sw) => (
                  <button key={sw} type="button" role="radio" aria-checked={x.sweet === sw} aria-pressed={x.sweet === sw} onClick={() => set(i, { sweet: sw, tsp: sw === "none" ? 0 : x.tsp || 1 })}>
                    {sw === "none" ? "🚫 " : sw === "sugar" ? "🍬 " : "🟫 "}
                    {tr(SWEETS[sw])}
                  </button>
                ))}
              </div>
              {x.sweet !== "none" && (
                <div className="chips" role="radiogroup" aria-label={tr("Spoons per cup")}>
                  {TSP_CHOICES.map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={x.tsp === n} aria-pressed={x.tsp === n} onClick={() => set(i, { tsp: n })}>
                      {tr("{n} tsp", { n })}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="field">
              <span className="small">{tr("When in the day? One cup each time")}</span>
              <div className="chips">
                {(Object.keys(DRINK_TIMES) as DrinkTime[]).map((t) => {
                  const on = x.times.includes(t);
                  return (
                    <button key={t} type="button" aria-pressed={on} onClick={() => set(i, { times: on ? x.times.filter((y) => y !== t) : [...x.times, t] })}>
                      {DRINK_TIMES[t].emoji} {tr(DRINK_TIMES[t].label)}
                    </button>
                  );
                })}
              </div>
            </div>
            {list.length > 1 && (
              <button type="button" className="link-button danger" onClick={() => setList((l) => l.filter((_, j) => j !== i))}>
                {tr("Remove this drink")}
              </button>
            )}
          </fieldset>
        ))}
        {list.length < MAX_DRINKS && (
          <button type="button" className="chip-btn" onClick={() => setList((l) => [...l, { ...blank(), kind: "milk-coffee", times: ["morning"] }])}>
            + {tr("Add another drink")}
          </button>
        )}

        {clean.length > 0 && (
          <div className="drink-total">
            <div className="dt-stats">
              <span>
                <b>{day.cups}</b>
                <small>{tr("cups a day")}</small>
              </span>
              <span>
                <b>{day.kcal}</b>
                <small>kcal</small>
              </span>
              <span>
                <b>{day.sugarG} g</b>
                <small>{tr("added sugar")}</small>
              </span>
              <span>
                <b>{day.caffeine} mg</b>
                <small>{tr("caffeine")}</small>
              </span>
            </div>
            {day.tips.map((tip) => (
              <p key={tip.text} className={`dt-tip ${tip.tone}`}>
                {tip.tone === "warn" ? "⚠️" : tip.tone === "good" ? "✅" : "💡"} {tr(tip.text, tip.vars)}
              </p>
            ))}
          </div>
        )}

        <div className="btn-row">
          <button type="button" className="btn" disabled={!clean.length} onClick={() => save(clean)}>
            {tr("Save")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => save([])}>
            🚫 {tr("No tea or coffee")}
          </button>
        </div>
      </div>
    </div>
  );
}
