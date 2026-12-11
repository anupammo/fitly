"use client";
// Where the family lives: country, state and city, for local food, weather and festival tips.
import { useState } from "react";
import type { Region } from "@/lib/family";
import { COUNTRIES, guessCountry, INDIA_STATES, matchState, regionLabel, regionLang, regionTips } from "@/lib/regions";
import { getLang, setLang, t as tr, useLang } from "@/lib/i18n";
import { fx, updateFamily, useFamily } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";

const LANG_NAME = { hi: "हिंदी", bn: "বাংলা" } as const;

/** Ask the browser for the position, then a free reverse-geocoding service for the state. */
async function detect(): Promise<Region | null> {
  const pos = await new Promise<GeolocationPosition>((ok, fail) =>
    navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600_000 }),
  );
  const { latitude, longitude } = pos.coords;
  const res = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude.toFixed(3)}&longitude=${longitude.toFixed(3)}&localityLanguage=en`,
  );
  if (!res.ok) return null;
  const j = (await res.json()) as { countryName?: string; principalSubdivision?: string; city?: string; locality?: string };
  const country = j.countryName && j.countryName in COUNTRIES ? j.countryName : j.countryName === "India" ? "India" : "Other";
  const state = country === "India" ? matchState(j.principalSubdivision) : j.principalSubdivision || undefined;
  const city = (j.city || j.locality || "").slice(0, 40) || undefined;
  return { country, state, city };
}

export default function RegionCard({ compact = false, onDone }: { compact?: boolean; onDone?: () => void }) {
  useLang();
  const s = useFamily();
  const saved = s.region;
  const [editing, setEditing] = useState(!saved);
  const [draft, setDraft] = useState<Region>(saved ?? { country: guessCountry() });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [suggest, setSuggest] = useState<"hi" | "bn" | null>(null);

  const save = (r: Region) => {
    const clean: Region = { country: r.country, state: r.state?.trim() || undefined, city: r.city?.trim().slice(0, 40) || undefined };
    onDone?.(); // first, so a parent that hides this card once a region exists keeps it for now
    updateFamily((st) => ({ ...st, region: clean }));
    setEditing(false);
    fx({ kind: "xp", amount: 10, label: tr("Local tips unlocked") });
    const l = regionLang(clean);
    if (l && getLang() !== l) setSuggest(l);
  };

  const useLocation = async () => {
    setErr(null);
    if (!("geolocation" in navigator)) return setErr(tr("This phone can't share its location. Pick your state below."));
    setBusy(true);
    try {
      const r = await detect();
      if (r) setDraft(r);
      else setErr(tr("Couldn't find your state. Pick it below."));
    } catch {
      setErr(tr("Location is off or was not allowed. Pick your state below."));
    } finally {
      setBusy(false);
    }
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

  const india = draft.country === "India";
  return (
    <section className={compact ? "engage-card" : "card region-card"} id="region">
      {compact && <Icon3D name="target" size={40} />}
      <div className="region-form">
        <div>
          <h3>{tr("Where does your family live?")}</h3>
          <p className="muted small">{tr("Get tips for your weather, local food and festivals. Only the state and city are saved.")}</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={useLocation} disabled={busy}>
          📍 {busy ? tr("Finding you…") : tr("Use my location")}
        </button>
        {err && <p className="form-error">{err}</p>}
        <label>
          <span className="small">{tr("Country")}</span>
          <select value={draft.country} onChange={(e) => setDraft({ country: e.target.value })}>
            {Object.keys(COUNTRIES).map((c) => (
              <option key={c} value={c}>
                {tr(c)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="small">{tr(india ? "State" : "State or province")}</span>
          {india ? (
            <select value={draft.state ?? ""} onChange={(e) => setDraft({ ...draft, state: e.target.value || undefined })}>
              <option value="">{tr("Choose your state")}</option>
              {Object.keys(INDIA_STATES).map((x) => (
                <option key={x} value={x}>
                  {tr(x)}
                </option>
              ))}
            </select>
          ) : (
            <input value={draft.state ?? ""} maxLength={40} onChange={(e) => setDraft({ ...draft, state: e.target.value })} />
          )}
        </label>
        <label>
          <span className="small">{tr("City or town (optional)")}</span>
          <input value={draft.city ?? ""} maxLength={40} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
        </label>
        <p className="muted small">{tr("“Use my location” asks your phone for its position and looks up the state with BigDataCloud. Fitly never stores your exact location.")}</p>
        <div className="row" style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn" disabled={india && !draft.state} onClick={() => save(draft)}>
            {tr("Save location")}
          </button>
          {saved && (
            <button type="button" className="btn btn-ghost" onClick={() => (setDraft(saved), setEditing(false))}>
              {tr("Cancel")}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
