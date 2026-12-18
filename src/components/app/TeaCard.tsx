"use client";
// Tea and coffee on Today: one tap per cup logs the drink and its sugar, so they count in the
// day's calories and nutrients. Asks once how the person takes it.
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Member } from "@/lib/family";
import { addFood, liveEntries, removeEntry } from "@/lib/diary";
import { DRINKS, SWEETS, cupFoods, type DrinkHabit } from "@/lib/kitchen";
import { haptic, updateFamily, useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";
import DrinkSheet from "./DrinkSheet";

export default function TeaCard({ member, today }: { member: Member; today: string }) {
  const s = useFamily();
  const [editing, setEditing] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;
  const sheet = editing && <DrinkSheet member={member} today={today} onClose={() => setEditing(false)} />;

  if (!member.drinks)
    return (
      <>
        <section className="card meds-ask tea-ask" aria-label={tr("Tea and coffee")}>
          <span className="meds-pill" aria-hidden>
            ☕
          </span>
          <p>
            <b>{tr("How do you take your tea or coffee?")}</b>
            <small className="muted">{tr("Black, with milk, sugar or none, and how many cups. We'll count the calories and sugar.")}</small>
          </p>
          <div className="btn-row">
            <button type="button" className="btn small-btn" onClick={() => setEditing(true)}>
              {tr("Set up")}
            </button>
            <button type="button" className="link-button" onClick={() => updateFamily((st) => ({ ...st, members: st.members.map((m) => (m.id === member.id ? { ...m, drinks: [] } : m)) }))}>
              {tr("I don't drink them")}
            </button>
          </div>
        </section>
        {sheet}
      </>
    );
  if (!member.drinks.length) return sheet || null;

  const entries = liveEntries(s.diary?.[today]?.[member.id]?.food).filter((e) => e.slot === "drinks");
  // Cups logged from this card carry the habit's id in `task`.
  const logged = (h: DrinkHabit) => entries.filter((e) => e.task === `cup:${h.id}` && e.slug === DRINKS[h.kind].slug);
  const add = (h: DrinkHabit) => {
    haptic([8, 20, 8]);
    updateFamily((st) => {
      let diary = st.diary;
      for (const { food, qty } of cupFoods(h)) diary = addFood(diary, today, member.id, food.slug, `cup:${h.id}`, undefined, { slot: "drinks", qty });
      return { ...st, diary };
    });
  };
  const undo = (h: DrinkHabit) => {
    haptic(6);
    const mine = entries.filter((e) => e.task === `cup:${h.id}`);
    const cup = mine.filter((e) => e.slug === DRINKS[h.kind].slug).at(-1);
    const sweet = mine.filter((e) => e.slug !== DRINKS[h.kind].slug).at(-1);
    if (!cup) return;
    updateFamily((st) => {
      let diary = removeEntry(st.diary, today, member.id, cup.id);
      if (sweet) diary = removeEntry(diary, today, member.id, sweet.id);
      return { ...st, diary };
    });
  };
  const sugarG = entries.filter((e) => e.slug === "sugar" || e.slug === "jaggery").reduce((n, e) => n + (e.slug === "sugar" ? 4 : 5.9) * (e.qty ?? 1), 0);
  const cups = member.drinks.reduce((n, h) => n + logged(h).length, 0);
  const usual = member.drinks.reduce((n, h) => n + h.times.length, 0);

  return (
    <section className="card tea-card" aria-labelledby="tea-title">
      <div className="meds-top">
        <h2 id="tea-title">☕ {tr("Tea and coffee today")}</h2>
        <span className="meds-count">{tr("{a} of {b} usual cups", { a: cups, b: usual })}</span>
      </div>
      <ul className="tea-list">
        {member.drinks.map((h) => {
          const n = logged(h).length;
          return (
            <li key={h.id}>
              <span className="session-emoji" aria-hidden>
                {DRINKS[h.kind].emoji}
              </span>
              <span className="dose-name">
                <b>{tr(DRINKS[h.kind].label)}</b>
                <small className="muted">{h.sweet === "none" ? tr("No sugar") : `${tr(SWEETS[h.sweet])} · ${tr("{n} tsp", { n: h.tsp })}`}</small>
              </span>
              <span className="tea-count">
                <button type="button" className="tea-btn" aria-label={tr("One cup less")} disabled={!n} onClick={() => undo(h)}>
                  −
                </button>
                <b aria-live="polite">{n}</b>
                <button type="button" className="tea-btn plus" aria-label={tr("Add a cup of {drink}", { drink: tr(DRINKS[h.kind].label) })} onClick={() => add(h)}>
                  +
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      {cups > 0 && <p className="small muted">{sugarG > 0 ? tr("{g} g of added sugar so far today", { g: Math.round(sugarG) }) : tr("No added sugar today 👏")}</p>}
      <div className="btn-row">
        <button type="button" className="chip-btn" onClick={() => setEditing(true)}>
          ✏️ {tr("Change")}
        </button>
        <Link href="/kitchen" className="chip-btn">
          🧺 {tr("Family kitchen")}
        </Link>
      </div>
      {sheet}
    </section>
  );
}
