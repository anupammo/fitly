"use client";
// The family kitchen: pick what the family usually buys and cooks, see what is in season near
// you, what vitamins and minerals your kitchen gives (and what's missing), and set how each
// person takes their tea or coffee.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getFood, type Food } from "@/data/foods";
import { foodEmoji, tagEmoji } from "@/data/emoji";
import { peakNow, seasonName } from "@/data/season";
import { localIso, mainMember, type Member } from "@/lib/family";
import { familyDiet, groupsFor, kitchenCoverage, seasonalNow, suggestKitchen } from "@/lib/kitchen";
import { addShop, shopItems } from "@/lib/shopping";
import { fx, haptic, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import Icon3D from "@/components/Icon3D";
import Avatar from "./Avatar";
import DrinkSheet, { DrinkSummary } from "./DrinkSheet";
import { foodName } from "./TaskSheet";

const SHOP_CAT: Record<string, "veg" | "fruit" | "protein" | "dairy" | "grains" | "nuts" | "other"> = {
  veg: "veg", fruit: "fruit", protein: "protein", dairy: "dairy", grains: "grains", nuts: "nuts", drinks: "other",
};

export default function KitchenApp() {
  useLang();
  const s = useFamily();
  const hydrated = useHydrated();
  const [today, setToday] = useState("2026-01-01");
  const [drinkFor, setDrinkFor] = useState<Member | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setToday(localIso()), []);
  const month = Number(today.slice(5, 7));
  const year = Number(today.slice(0, 4));

  const groups = useMemo(() => groupsFor(s), [s]);
  const picked = useMemo(() => new Set(s.kitchen?.items ?? []), [s.kitchen]);
  const seasonal = useMemo(() => seasonalNow(s, month), [s, month]);
  const me = mainMember(s);
  const coverage = useMemo(() => kitchenCoverage([...picked], me, today, month, familyDiet(s)), [picked, me, today, month, s]);

  if (!hydrated) return <div className="skeleton" aria-busy="true" />;
  if (!s.members.length)
    return (
      <section className="card empty-state">
        <h1>{tr("Family kitchen")}</h1>
        <p className="muted">{tr("Add your family first. Then tick what you usually cook and drink, and Fitly shows what's in season and the vitamins your kitchen gives.")}</p>
        <Link href="/today" className="btn">
          {tr("Start")}
        </Link>
      </section>
    );

  const save = (items: string[]) => updateFamily((st) => ({ ...st, kitchen: { items: [...new Set(items)], at: new Date().toISOString() } }));
  const toggle = (slug: string) => {
    haptic(6);
    save(picked.has(slug) ? [...picked].filter((x) => x !== slug) : [...picked, slug]);
  };
  const useSuggested = () => {
    const add = suggestKitchen(s, month);
    save([...picked, ...add]);
    fx({ kind: "toast", text: tr("Added {n} local and seasonal foods.", { n: add.filter((x) => !picked.has(x)).length }) });
  };
  const toShopping = (slugs: string[]) => {
    const have = new Set(shopItems(s).filter((i) => !i.done).map((i) => i.name.toLowerCase()));
    const add = slugs.map((x) => ({ x, f: getFood(x) })).filter((y): y is { x: string; f: Food } => !!y.f && !have.has(tr(y.f.name).toLowerCase()));
    updateFamily((st) => add.reduce((acc, { x, f }) => addShop(acc, foodName(f), { cat: SHOP_CAT[groups.find((g) => g.slugs.includes(x))?.id ?? "drinks"] }), st));
    fx({ kind: "toast", text: tr("Added {n} items to the list.", { n: add.length }) });
  };
  const gaps = coverage.filter((c) => !c.ok);

  return (
    <div className="kitchen">
      <header className="page-head">
        <div>
          <p className="eyebrow">{tr("Family")}</p>
          <h1>{tr("Family kitchen")}</h1>
          <p className="lead">{tr("What your family usually eats and drinks. Fitly uses it for meal ideas, nutrition and the shopping list.")}</p>
        </div>
        <Icon3D name="bowl" size={72} />
      </header>

      {/* Tea and coffee, per person */}
      <section className="card kitchen-drinks" aria-labelledby="kd-title">
        <h2 id="kd-title">☕ {tr("Tea and coffee")}</h2>
        <p className="muted small">{tr("How each person takes it, and how many cups a day. Counted in daily calories and sugar.")}</p>
        <ul className="kd-list">
          {s.members.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => setDrinkFor(m)}>
                <Avatar member={m} year={year} size={40} />
                <span className="kd-who">
                  <b>{m.name}</b>
                  <DrinkSummary m={m} today={today} />
                </span>
                <span className="kd-edit" aria-hidden>
                  ✏️
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* In season */}
      {seasonal.length > 0 && (
        <section className="card season-card" aria-labelledby="season-title">
          <h2 id="season-title">
            🌱 {tr("In season now")} · {tr(seasonName(month))}
          </h2>
          <p className="muted small">{tr("Fresh, cheaper and most nutritious this month.")}</p>
          <div className="season-row">
            {seasonal.map((slug) => {
              const f = getFood(slug)!;
              return (
                <button key={slug} type="button" className={`k-chip${picked.has(slug) ? " on" : ""}`} aria-pressed={picked.has(slug)} onClick={() => toggle(slug)}>
                  <span aria-hidden>{foodEmoji(f)}</span> {foodName(f)}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Staples */}
      <section className="kitchen-staples" aria-labelledby="ks-title">
        <div className="ks-top">
          <h2 id="ks-title">🧺 {tr("Our usual foods")}</h2>
          <span className="meds-count">{tr("{n} picked", { n: picked.size })}</span>
        </div>
        <p className="muted small">{tr("Tap what your family usually buys and cooks. 🌱 means in season now.")}</p>
        {picked.size === 0 && (
          <button type="button" className="btn" onClick={useSuggested}>
            ✨ {tr("Start with local and seasonal picks")}
          </button>
        )}
        {groups.map((g) => (
          <details key={g.id} className="k-group" open={open === g.id || (open === null && g.id === "veg")} onToggle={(e) => (e.currentTarget.open ? setOpen(g.id) : null)}>
            <summary>
              <span aria-hidden>{g.emoji}</span> {tr(g.label)} <small className="muted">{g.foods.filter((f) => picked.has(f.slug)).length}/{g.foods.length}</small>
            </summary>
            <div className="k-grid">
              {g.foods.map((f) => (
                <button key={f.slug} type="button" className={`k-food${picked.has(f.slug) ? " on" : ""}`} aria-pressed={picked.has(f.slug)} onClick={() => toggle(f.slug)}>
                  <span className="k-emoji" aria-hidden>
                    {foodEmoji(f)}
                  </span>
                  <span className="k-name">{foodName(f)}</span>
                  <small className="muted">
                    {f.kcal} kcal · {tr(f.serving)}
                  </small>
                  {peakNow(f.slug, month) && (
                    <span className="k-season" title={tr("In season now")}>
                      🌱
                    </span>
                  )}
                </button>
              ))}
            </div>
          </details>
        ))}
        {picked.size > 0 && (
          <div className="btn-row">
            <button type="button" className="btn btn-ghost" onClick={() => toShopping([...picked].filter((x) => !groups.find((g) => g.id === "drinks")?.slugs.includes(x)))}>
              🛒 {tr("Add to shopping list")}
            </button>
            <button type="button" className="link-button" onClick={useSuggested}>
              ✨ {tr("Add local and seasonal picks")}
            </button>
          </div>
        )}
      </section>

      {/* What the kitchen gives */}
      {picked.size > 0 && me && (
        <section className="card k-nutrition" aria-labelledby="kn-title">
          <h2 id="kn-title">🧪 {tr("What your kitchen gives")}</h2>
          <p className="muted small">{tr("Best sources of each nutrient among your usual foods, per serving, for {name}.", { name: me.name.split(" ")[0] })}</p>
          <ul className="kn-list">
            {coverage.map((c) => (
              <li key={c.key} className={c.ok ? "ok" : "gap"}>
                <span className="kn-label">
                  <span aria-hidden>{tagEmoji(c.label)}</span> {tr(c.label)}
                </span>
                <span className="kn-foods">
                  {c.ok ? (
                    c.best.map((f) => (
                      <Link key={f.slug} href={`/calories/${f.slug}`} className="kn-food">
                        {foodEmoji(f)} {foodName(f)}
                      </Link>
                    ))
                  ) : (
                    <>
                      <b className="kn-gap">⚠️ {tr("Low in your kitchen")}</b>
                      {c.add.map((f) => (
                        <button key={f.slug} type="button" className="kn-food add" onClick={() => toggle(f.slug)}>
                          + {foodEmoji(f)} {foodName(f)}
                          {peakNow(f.slug, month) ? " 🌱" : ""}
                        </button>
                      ))}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {gaps.length === 0 && <p className="good-text">✅ {tr("Your kitchen covers every key nutrient. Eat a mix every day.")}</p>}
        </section>
      )}

      <p className="muted tiny">{tr("Values are approximate, per usual home serving (IFCT 2017, USDA). Seasons vary a few weeks by region.")}</p>

      {drinkFor && <DrinkSheet member={drinkFor} today={today} onClose={() => setDrinkFor(null)} />}
    </div>
  );
}
