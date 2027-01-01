"use client";
// The family's shared shopping list: suggestions from everyone's diet and health, items grouped by
// section, tick off in the shop, and send the list on WhatsApp. Syncs to every phone in the family.
import { useState } from "react";
import Link from "next/link";
import { fx, haptic, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import { addShop, CAT_ORDER, clearDone, SHOP_CATS, shopItems, shopText, suggestions, updateShop } from "@/lib/shopping";
import { shareLinkTo } from "@/lib/share";
import Icon3D from "@/components/Icon3D";
import { shopCatEmoji, shopEmoji } from "@/data/emoji";

export default function ShoppingApp() {
  useLang();
  const s = useFamily();
  const hydrated = useHydrated();
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");

  if (!hydrated) return <div className="skeleton" aria-busy="true" />;
  const items = shopItems(s);
  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);
  const have = new Set(items.map((i) => i.name.toLowerCase()));
  const ideas = suggestions(s.members).filter((x) => !have.has(tr(x.name).toLowerCase()));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateFamily((st) => addShop(st, name, { qty }));
    setName("");
    setQty("");
  };
  const addAll = () => {
    updateFamily((st) => ideas.reduce((acc, x) => addShop(acc, tr(x.name), { qty: x.qty, why: x.why, cat: x.cat }), st));
    fx({ kind: "toast", text: tr("Added {n} items to the list.", { n: ideas.length }) });
  };
  const send = async () => {
    const text = shopText(items, tr, `🛒 ${tr("Family shopping list")}`);
    const ok = await shareLinkTo("whatsapp", { title: tr("Family shopping list"), text, url: "/" }, "shopping");
    if (!ok) fx({ kind: "toast", text: tr("Could not open WhatsApp.") });
  };

  return (
    <div className="shopping">
      <header className="page-head">
        <div>
          <p className="eyebrow">{tr("Family")}</p>
          <h1>{tr("Shopping list")}</h1>
          <p className="lead">{tr("One list for the whole family, on every phone. Tick items off in the shop.")}</p>
        </div>
        <Icon3D name="cart" size={72} />
      </header>

      <form className="shop-add card" onSubmit={add}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("Add an item: atta, palak, eggs…")} aria-label={tr("Item")} maxLength={60} />
        <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder={tr("Qty")} aria-label={tr("Quantity")} maxLength={20} className="shop-qty" />
        <button type="submit" className="btn btn-sm" disabled={!name.trim()}>
          {tr("Add")}
        </button>
      </form>

      {open.length === 0 && done.length === 0 && <p className="muted">{tr("The list is empty. Add items or use the suggestions below.")}</p>}

      {CAT_ORDER.map((cat) => {
        const list = open.filter((i) => i.cat === cat);
        if (!list.length) return null;
        return (
          <section key={cat} className="shop-cat">
            <h2>
              <span aria-hidden>{shopCatEmoji(cat)}</span> {tr(SHOP_CATS[cat])}
            </h2>
            <ul>
              {list.map((i) => (
                <li key={i.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() => {
                        haptic();
                        updateFamily((st) => updateShop(st, i.id, { done: true }));
                      }}
                    />
                    <span className="food-pic sm" aria-hidden>
                      {shopEmoji(i.name, i.cat)}
                    </span>
                    <span>
                      <b>{i.name}</b>
                      {i.qty && <span className="muted"> · {i.qty}</span>}
                      {i.why && <small className="muted">{tr(i.why)}</small>}
                    </span>
                  </label>
                  <button type="button" className="shop-del" aria-label={tr("Remove {name}", { name: i.name })} onClick={() => updateFamily((st) => updateShop(st, i.id, { gone: true }))}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {open.length > 0 && (
        <button type="button" className="btn shop-send" onClick={send}>
          {tr("Send the list on WhatsApp")}
        </button>
      )}

      {done.length > 0 && (
        <section className="shop-cat shop-done">
          <h2>{tr("In the bag ({n})", { n: done.length })}</h2>
          <ul>
            {done.map((i) => (
              <li key={i.id}>
                <label>
                  <input type="checkbox" checked onChange={() => updateFamily((st) => updateShop(st, i.id, { done: false }))} />
                  <span>
                    <b>{i.name}</b>
                    {i.qty && <span className="muted"> · {i.qty}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateFamily(clearDone)}>
            {tr("Clear ticked items")}
          </button>
        </section>
      )}

      {s.members.length > 0 && ideas.length > 0 && (
        <section className="card shop-ideas">
          <h2>
            <Icon3D name="sparkle" size={26} /> {tr("Suggested for your family this week")}
          </h2>
          <p className="muted small">{tr("Based on everyone's diet and health. Amounts are for a week.")}</p>
          <ul>
            {ideas.map((x) => (
              <li key={x.name}>
                <span>
                  <b>{tr(x.name)}</b> <span className="muted">· {x.qty}</span>
                  <small className="muted">{tr(x.why)}</small>
                </span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateFamily((st) => addShop(st, tr(x.name), { qty: x.qty, why: x.why, cat: x.cat }))}>
                  + {tr("Add")}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-sm" onClick={addAll}>
            {tr("Add all {n}", { n: ideas.length })}
          </button>
        </section>
      )}

      {s.members.length === 0 && (
        <p>
          <Link href="/family?new=1" className="btn btn-sm">
            {tr("Create your first profile")}
          </Link>{" "}
          <span className="muted small">{tr("to get suggestions that fit your family.")}</span>
        </p>
      )}
    </div>
  );
}
