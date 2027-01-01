"use client";
// Filling in an address without typing it: from a PIN code (India Post data) or the phone's position.
import type { Region } from "./family";
import { COUNTRIES, matchState } from "./regions";

export type PinPlace = { name: string; block?: string; district?: string; state?: string };

const tidy = (v: unknown, max = 50) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s && s.toUpperCase() !== "NA" ? s.slice(0, max) : undefined;
};

/** Post offices for a 6-digit Indian PIN code, from the free India Post lookup. Empty when unknown. */
export async function lookupPin(pin: string): Promise<PinPlace[]> {
  if (!/^[1-9]\d{5}$/.test(pin)) return [];
  const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
  if (!res.ok) throw new Error("lookup failed");
  const j = (await res.json()) as { Status?: string; PostOffice?: Record<string, unknown>[] | null }[];
  const offices = j?.[0]?.Status === "Success" ? j[0].PostOffice ?? [] : [];
  const seen = new Set<string>();
  return offices
    .map((o) => ({ name: tidy(o.Name) ?? "", block: tidy(o.Block), district: tidy(o.District), state: matchState(tidy(o.State)) ?? tidy(o.State) }))
    .filter((p) => p.name && !seen.has(p.name) && seen.add(p.name));
}

/** The phone's position turned into country, state, district, block and town (BigDataCloud, free). */
export async function detectRegion(): Promise<Region | null> {
  const pos = await new Promise<GeolocationPosition>((ok, fail) =>
    navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600_000 }),
  );
  const { latitude, longitude } = pos.coords;
  const res = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude.toFixed(3)}&longitude=${longitude.toFixed(3)}&localityLanguage=en`,
  );
  if (!res.ok) return null;
  type Admin = { name?: string; adminLevel?: number; order?: number };
  const j = (await res.json()) as {
    countryName?: string; principalSubdivision?: string; city?: string; locality?: string; postcode?: string;
    localityInfo?: { administrative?: Admin[] };
  };
  const country = j.countryName && j.countryName in COUNTRIES ? j.countryName : "Other";
  const india = country === "India";
  const admin = j.localityInfo?.administrative ?? [];
  const level = (n: number) => tidy(admin.find((a) => a.adminLevel === n)?.name?.replace(/ (district|tehsil|taluk|subdivision)$/i, ""));
  return {
    country,
    state: india ? matchState(j.principalSubdivision) : tidy(j.principalSubdivision),
    district: india ? level(5) : undefined,
    block: india ? level(6) : undefined,
    city: tidy(j.city || j.locality, 40),
    pin: india && /^[1-9]\d{5}$/.test(j.postcode ?? "") ? j.postcode : undefined,
  };
}

/** Trim every field and drop the empty ones. */
export function cleanRegion(r: Region): Region {
  const out: Region = { country: r.country };
  for (const k of ["state", "district", "block", "city"] as const) {
    const v = r[k]?.trim().slice(0, k === "city" ? 40 : 50);
    if (v) out[k] = v;
  }
  if (r.country === "India" && r.pin && /^[1-9]\d{5}$/.test(r.pin.trim())) out.pin = r.pin.trim();
  return out;
}
