"use client";
// "Finish setting up" meter: a ring with the steps left. Shown on Settings and the returning-user home.
// Steps finished for the first time are stored in the family (XP once each, "All set" badge at 100%).
import Link from "next/link";
import { useEffect, useState } from "react";
import { updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { useSync } from "@/lib/sync";
import { pushWanted } from "@/lib/pushClient";
import { useT } from "@/lib/i18n";
import { newlyDone, SETUP_XP, setupItems } from "@/lib/setup";
import { ProgressRing } from "./Rings";
import Icon3D from "@/components/Icon3D";

function langChosen() {
  try {
    return Boolean(localStorage.getItem("fitly:lang"));
  } catch {
    return false;
  }
}

export default function SetupMeter({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const s = useFamily();
  const hydrated = useHydrated();
  const sync = useSync();
  const [env, setEnv] = useState({ lang: false, push: false });
  useEffect(() => setEnv({ lang: langChosen(), push: pushWanted() }), [s.savedAt]);

  const items = setupItems(s, { signedIn: Boolean(sync.user), langChosen: env.lang, pushOn: env.push });
  const fresh = hydrated && s.members.length > 0 && sync.phase !== "loading" ? newlyDone(s, items) : [];
  const freshKey = fresh.join(",");
  useEffect(() => {
    if (!freshKey) return;
    const add = freshKey.split(",");
    updateFamily((st) => ({ ...st, setup: [...new Set([...(st.setup ?? []), ...add])].sort() }));
  }, [freshKey]);

  if (!hydrated || s.members.length === 0) return null;
  const done = items.filter((i) => i.done).length;
  const left = items.filter((i) => !i.done);
  if (compact && left.length === 0) return null;
  const pct = done / items.length;

  return (
    <div className={`setup-meter card${compact ? " compact" : ""}`}>
      <div className="setup-head">
        <ProgressRing value={pct} size={compact ? 52 : 64} stroke={6}>
          <b>{Math.round(pct * 100)}%</b>
        </ProgressRing>
        <span>
          <h3>{left.length ? t("Finish setting up") : t("All set!")}</h3>
          <p className="muted small">
            {left.length ? t("{n} steps left · +{xp} XP each", { n: left.length, xp: SETUP_XP }) : t("Every step done. You earned the All set badge.")}
          </p>
        </span>
      </div>
      {left.length > 0 && (
        <ul className="setup-list">
          {(compact ? left.slice(0, 2) : items).map((i) => (
            <li key={i.id} className={i.done ? "done" : ""}>
              <Link href={i.href}>
                <Icon3D name={i.icon} size={28} />
                <span>
                  <b>{t(i.title)}</b>
                  <span className="muted small">{t(i.text)}</span>
                </span>
                <span className="setup-tick" aria-label={i.done ? t("Done") : t("To do")}>{i.done ? "✓" : "›"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
