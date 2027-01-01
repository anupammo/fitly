"use client";
// Country, state, district, block, town and PIN code. A PIN code or "Use my location" fills the rest.
import { useState } from "react";
import type { Region } from "@/lib/family";
import { COUNTRIES, guessCountry, INDIA_STATES } from "@/lib/regions";
import { cleanRegion, detectRegion, lookupPin, type PinPlace } from "@/lib/location";
import { t as tr, useLang } from "@/lib/i18n";

export default function LocationForm({
  initial, onSave, onCancel, saveLabel = "Save location", idPrefix = "loc",
}: { initial?: Region; onSave: (r: Region) => void; onCancel?: () => void; saveLabel?: string; idPrefix?: string }) {
  useLang();
  const [draft, setDraft] = useState<Region>(initial ?? { country: guessCountry() });
  const [busy, setBusy] = useState<"gps" | "pin" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [places, setPlaces] = useState<PinPlace[]>([]);
  const india = draft.country === "India";
  const set = (patch: Partial<Region>) => setDraft((d) => ({ ...d, ...patch }));
  const id = (k: string) => `${idPrefix}-${k}`;

  const usePlace = (p: PinPlace) =>
    set({ state: p.state && p.state in INDIA_STATES ? p.state : draft.state, district: p.district ?? draft.district, block: p.block ?? draft.block, city: p.name });

  const findPin = async (pin: string) => {
    setErr(null);
    setPlaces([]);
    if (!/^[1-9]\d{5}$/.test(pin)) return;
    setBusy("pin");
    try {
      const found = await lookupPin(pin);
      if (!found.length) setErr(tr("No post office found for this PIN code. Fill in the details below."));
      else {
        // Fill state, district and block now; the town is picked from the list when there are several.
        const first = found[0];
        set({ state: first.state && first.state in INDIA_STATES ? first.state : draft.state, district: first.district, block: first.block, city: found.length === 1 ? first.name : draft.city });
        if (found.length > 1) setPlaces(found.slice(0, 12));
      }
    } catch {
      setErr(tr("Couldn't look up the PIN code right now. Fill in the details below."));
    } finally {
      setBusy(null);
    }
  };

  const gps = async () => {
    setErr(null);
    if (!("geolocation" in navigator)) return setErr(tr("This phone can't share its location. Pick your state below."));
    setBusy("gps");
    try {
      const r = await detectRegion();
      if (r) setDraft({ ...draft, ...Object.fromEntries(Object.entries(r).filter(([, v]) => v)) } as Region);
      else setErr(tr("Couldn't find your state. Pick it below."));
    } catch {
      setErr(tr("Location is off or was not allowed. Pick your state below."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <form
      className="loc-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(cleanRegion(draft));
      }}
    >
      <button type="button" className="btn btn-ghost btn-sm" onClick={gps} disabled={busy !== null}>
        📍 {busy === "gps" ? tr("Finding you…") : tr("Use my location")}
      </button>
      {err && <p className="form-error" role="alert">{err}</p>}

      <label htmlFor={id("country")}>
        <span className="small">{tr("Country")}</span>
        <select id={id("country")} value={draft.country} onChange={(e) => (setDraft({ country: e.target.value }), setPlaces([]))}>
          {Object.keys(COUNTRIES).map((c) => (
            <option key={c} value={c}>{tr(c)}</option>
          ))}
        </select>
      </label>

      {india && (
        <label htmlFor={id("pin")}>
          <span className="small">{tr("PIN code")}</span>
          <input
            id={id("pin")}
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            placeholder="700001"
            value={draft.pin ?? ""}
            onChange={(e) => {
              const pin = e.target.value.replace(/\D/g, "").slice(0, 6);
              set({ pin });
              if (pin.length === 6) void findPin(pin);
            }}
          />
          <span className="muted small">{busy === "pin" ? tr("Looking up…") : tr("Fills in state, district and block for you.")}</span>
        </label>
      )}

      {places.length > 1 && (
        <fieldset className="loc-places">
          <legend className="small">{tr("Pick your area")}</legend>
          <div className="loc-chips">
            {places.map((p) => (
              <button type="button" key={p.name} className={`chip${draft.city === p.name ? " on" : ""}`} aria-pressed={draft.city === p.name} onClick={() => usePlace(p)}>
                {p.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="loc-grid">
        <label htmlFor={id("state")}>
          <span className="small">{tr(india ? "State" : "State or province")}</span>
          {india ? (
            <select id={id("state")} value={draft.state ?? ""} onChange={(e) => set({ state: e.target.value || undefined })} required>
              <option value="">{tr("Choose your state")}</option>
              {Object.keys(INDIA_STATES).map((x) => (
                <option key={x} value={x}>{tr(x)}</option>
              ))}
            </select>
          ) : (
            <input id={id("state")} value={draft.state ?? ""} maxLength={50} onChange={(e) => set({ state: e.target.value })} />
          )}
        </label>
        {india && (
          <>
            <label htmlFor={id("district")}>
              <span className="small">{tr("District")}</span>
              <input id={id("district")} value={draft.district ?? ""} maxLength={50} autoComplete="address-level2" onChange={(e) => set({ district: e.target.value })} />
            </label>
            <label htmlFor={id("block")}>
              <span className="small">{tr("Block, tehsil or taluk (optional)")}</span>
              <input id={id("block")} value={draft.block ?? ""} maxLength={50} onChange={(e) => set({ block: e.target.value })} />
            </label>
          </>
        )}
        <label htmlFor={id("city")}>
          <span className="small">{tr(india ? "City, town or village" : "City or town (optional)")}</span>
          <input id={id("city")} value={draft.city ?? ""} maxLength={40} autoComplete="address-level3" onChange={(e) => set({ city: e.target.value })} />
        </label>
      </div>

      <p className="muted small">
        {tr("Fitly saves only these area names, never your exact position or street address. PIN codes are looked up with India Post data, and “Use my location” with BigDataCloud.")}
      </p>
      <div className="row" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="submit" className="btn" disabled={india && !draft.state}>
          {tr(saveLabel)}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {tr("Cancel")}
          </button>
        )}
      </div>
    </form>
  );
}
