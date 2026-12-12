"use client";
// Where the family lives: country, state and city, for local food, weather and festival tips.
import { useState } from "react";
import type { Region } from "@/lib/family";
import { regionLabel, regionLang, regionTips } from "@/lib/regions";
import { cleanRegion } from "@/lib/location";
import LocationForm from "./LocationForm";
import { getLang, setLang, t as tr, useLang } from "@/lib/i18n";
import { fx, updateFamily, useFamily } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";

const LANG_NAME = { hi: "हिंदी", bn: "বাংলা" } as const;

export default function RegionCard({ compact = false, onDone }: { compact?: boolean; onDone?: () => void }) {
  useLang();
  const s = useFamily();
  const saved = s.region;
  const [editing, setEditing] = useState(!saved);
  const [suggest, setSuggest] = useState<"hi" | "bn" | null>(null);

  const save = (r: Region) => {
    const clean = cleanRegion(r);
    onDone?.(); // first, so a parent that hides this card once a region exists keeps it for now
    updateFamily((st) => ({ ...st, region: clean }));
    setEditing(false);
    fx({ kind: "xp", amount: 10, label: tr("Local tips unlocked") });
    const l = regionLang(clean);
    if (l && getLang() !== l) setSuggest(l);
  };

  const tips = regionTips(saved, new Date().getMonth() + 1).slice(0, compact ? 2 : 4);

  if (!editing && saved)
    return (
      <section className={compact ? "engage-card" : "card region-card"} id="region">
        {compact && <Icon3D name="target" size={40} />}
        <div>
          <h3>
            📍 {regionLabel({ ...saved, state: saved.state && tr(saved.state), country: tr(saved.country) })}
          </h3>
          {tips.length > 0 && (
            <ul className="region-tips">
              {tips.map((x) => (
                <li key={x}>{tr(x)}</li>
              ))}
            </ul>
          )}
          {suggest && (
            <div className="row" style={{ marginTop: 8 }}>
              <button type="button" className="btn btn-sm" lang={suggest} onClick={() => (setLang(suggest), setSuggest(null))}>
                {tr("Switch the app to {lang}", { lang: LANG_NAME[suggest] })}
              </button>
            </div>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
            {tr("Change location")}
          </button>
        </div>
      </section>
    );

  return (
    <section className={compact ? "engage-card" : "card region-card"} id="region">
      {compact && <Icon3D name="target" size={40} />}
      <div className="region-form">
        <div>
          <h3>{tr("Where does your family live?")}</h3>
          <p className="muted small">{tr("Get tips for your weather, local food and festivals.")}</p>
        </div>
        <LocationForm initial={saved} onSave={save} onCancel={saved ? () => setEditing(false) : undefined} idPrefix="region" />
      </div>
    </section>
  );
}
