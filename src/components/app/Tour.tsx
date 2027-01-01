"use client";
// A 4-card tour the first time someone reaches Today. Skippable; shown once per phone.
import { useDialog } from "@/lib/useDialog";
import { useEffect, useState } from "react";
import Link from "next/link";
import { t as tr, useLang } from "@/lib/i18n";

const KEY = "fitly:tour:v1";
const CARDS: { emoji: string; title: string; text: string; href?: string; cta?: string }[] = [
  { emoji: "✅", title: "Tick your day", text: "Your checklist is made for your age, goal and health. Tap a card for choices and tips; tap ✓ or + when done. Every tick earns XP." },
  { emoji: "🍛", title: "Log meals in one tap", text: "Add breakfast, lunch, dinner and drinks with their calories, vitamins and minerals. Save your usual meals, then tap \"Had my usual\"." },
  { emoji: "🔔", title: "Reminders that fit your day", text: "Allow notifications and Fitly reminds you about water, meals, medicines and bedtime at your times.", href: "/reminders", cta: "Set reminders" },
  { emoji: "👨‍👩‍👧", title: "Bring your family", text: "Add everyone at home, or sign in and invite them so each person ticks on their own phone.", href: "/family", cta: "Open Family" },
];

export default function Tour() {
  useLang();
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setI(0);
    } catch {}
  }, []);
  const done = () => {
    try {
      localStorage.setItem(KEY, new Date().toISOString());
    } catch {}
    setI(null);
  };
  const dlg = useDialog(done, i !== null);
  if (i === null) return null;
  const c = CARDS[i];
  return (
    <div className="sheet-backdrop tour" role="presentation">
      <div ref={dlg} className="sheet tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title">
        <p className="tour-emoji" aria-hidden>
          {c.emoji}
        </p>
        <h2 id="tour-title">{tr(c.title)}</h2>
        <p>{tr(c.text)}</p>
        <div className="tour-dots" aria-label={tr("Step {n} of {total}", { n: i + 1, total: CARDS.length })}>
          {CARDS.map((_, k) => (
            <i key={k} className={k === i ? "on" : undefined} />
          ))}
        </div>
        <div className="tour-actions">
          <button type="button" className="btn btn-ghost" onClick={done}>
            {tr("Skip")}
          </button>
          {c.href && (
            <Link href={c.href} className="btn btn-ghost" onClick={done}>
              {tr(c.cta!)}
            </Link>
          )}
          <button type="button" className="btn" autoFocus onClick={() => (i < CARDS.length - 1 ? setI(i + 1) : done())}>
            {i < CARDS.length - 1 ? tr("Next") : tr("Let's start")}
          </button>
        </div>
      </div>
    </div>
  );
}
