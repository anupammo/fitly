// Where the family lives, and the local food, weather and festival tips that follow from it.
import type { Region } from "./family";

type Climate = "hot" | "humid" | "cold" | "mixed";
type Staple = "rice" | "wheat" | "mixed";
type Info = { climate: Climate; staple: Staple; fish?: boolean; lang?: "hi" | "bn" };

const HI = "hi" as const;
const BN = "bn" as const;

/** States and union territories of India. */
export const INDIA_STATES: Record<string, Info> = {
  "Andaman and Nicobar Islands": { climate: "humid", staple: "rice", fish: true },
  "Andhra Pradesh": { climate: "hot", staple: "rice", fish: true },
  "Arunachal Pradesh": { climate: "cold", staple: "rice" },
  Assam: { climate: "humid", staple: "rice", fish: true, lang: BN },
  Bihar: { climate: "mixed", staple: "mixed", lang: HI },
  Chandigarh: { climate: "mixed", staple: "wheat", lang: HI },
  Chhattisgarh: { climate: "hot", staple: "rice", lang: HI },
  "Dadra and Nagar Haveli and Daman and Diu": { climate: "humid", staple: "mixed", fish: true },
  Delhi: { climate: "mixed", staple: "wheat", lang: HI },
  Goa: { climate: "humid", staple: "rice", fish: true },
  Gujarat: { climate: "hot", staple: "wheat" },
  Haryana: { climate: "mixed", staple: "wheat", lang: HI },
  "Himachal Pradesh": { climate: "cold", staple: "wheat", lang: HI },
  "Jammu and Kashmir": { climate: "cold", staple: "rice" },
  Jharkhand: { climate: "mixed", staple: "rice", lang: HI },
  Karnataka: { climate: "mixed", staple: "rice" },
  Kerala: { climate: "humid", staple: "rice", fish: true },
  Ladakh: { climate: "cold", staple: "wheat" },
  Lakshadweep: { climate: "humid", staple: "rice", fish: true },
  "Madhya Pradesh": { climate: "hot", staple: "wheat", lang: HI },
  Maharashtra: { climate: "hot", staple: "mixed" },
  Manipur: { climate: "mixed", staple: "rice", fish: true },
  Meghalaya: { climate: "humid", staple: "rice" },
  Mizoram: { climate: "mixed", staple: "rice" },
  Nagaland: { climate: "mixed", staple: "rice" },
  Odisha: { climate: "humid", staple: "rice", fish: true },
  Puducherry: { climate: "humid", staple: "rice", fish: true },
  Punjab: { climate: "mixed", staple: "wheat" },
  Rajasthan: { climate: "hot", staple: "wheat", lang: HI },
  Sikkim: { climate: "cold", staple: "rice" },
  "Tamil Nadu": { climate: "hot", staple: "rice", fish: true },
  Telangana: { climate: "hot", staple: "rice" },
  Tripura: { climate: "humid", staple: "rice", fish: true, lang: BN },
  "Uttar Pradesh": { climate: "mixed", staple: "wheat", lang: HI },
  Uttarakhand: { climate: "cold", staple: "wheat", lang: HI },
  "West Bengal": { climate: "humid", staple: "rice", fish: true, lang: BN },
};

/** Countries offered in the picker. Anything else is "Other". */
export const COUNTRIES: Record<string, Info | null> = {
  India: null, // per state
  Bangladesh: { climate: "humid", staple: "rice", fish: true, lang: BN },
  Nepal: { climate: "mixed", staple: "rice", lang: HI },
  "Sri Lanka": { climate: "humid", staple: "rice", fish: true },
  "United Arab Emirates": { climate: "hot", staple: "mixed" },
  "Saudi Arabia": { climate: "hot", staple: "mixed" },
  Qatar: { climate: "hot", staple: "mixed" },
  Oman: { climate: "hot", staple: "mixed" },
  Kuwait: { climate: "hot", staple: "mixed" },
  Singapore: { climate: "humid", staple: "rice" },
  Malaysia: { climate: "humid", staple: "rice" },
  "United Kingdom": { climate: "cold", staple: "mixed" },
  "United States": { climate: "mixed", staple: "mixed" },
  Canada: { climate: "cold", staple: "mixed" },
  Australia: { climate: "mixed", staple: "mixed" },
  Other: { climate: "mixed", staple: "mixed" },
};

export const regionInfo = (r?: Region | null): Info | null => {
  if (!r?.country) return null;
  if (r.country === "India") return (r.state && INDIA_STATES[r.state]) || null;
  return COUNTRIES[r.country] ?? COUNTRIES.Other;
};

/** The app language most people in this region read, if we have it. */
export const regionLang = (r?: Region | null) => regionInfo(r)?.lang ?? null;

export const regionLabel = (r?: Region | null) =>
  r ? [r.city, r.district && r.district !== r.city ? r.district : undefined, r.state, r.country].filter(Boolean).join(", ") : "";

/** A first guess from the phone's time zone, before the user picks. */
export function guessCountry(tz = Intl.DateTimeFormat().resolvedOptions().timeZone): string {
  const map: Record<string, string> = {
    "Asia/Kolkata": "India", "Asia/Calcutta": "India", "Asia/Dhaka": "Bangladesh", "Asia/Kathmandu": "Nepal", "Asia/Colombo": "Sri Lanka",
    "Asia/Dubai": "United Arab Emirates", "Asia/Riyadh": "Saudi Arabia", "Asia/Qatar": "Qatar", "Asia/Muscat": "Oman", "Asia/Kuwait": "Kuwait",
    "Asia/Singapore": "Singapore", "Asia/Kuala_Lumpur": "Malaysia", "Europe/London": "United Kingdom",
  };
  if (map[tz]) return map[tz];
  if (tz.startsWith("America/")) return tz.includes("Toronto") || tz.includes("Vancouver") ? "Canada" : "United States";
  if (tz.startsWith("Australia/")) return "Australia";
  return "India";
}

/** Match a state name from a reverse-geocoding service to our list ("NCT of Delhi" -> "Delhi"). */
export function matchState(name: string | undefined | null): string | undefined {
  if (!name) return undefined;
  const clean = (x: string) => x.toLowerCase().replace(/&/g, "and").replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
  const want = clean(name);
  const states = Object.keys(INDIA_STATES);
  return (
    states.find((s) => clean(s) === want) ??
    states.find((s) => want.includes(clean(s))) ??
    (want.includes("orissa") ? "Odisha" : want.includes("pondicherry") ? "Puducherry" : undefined)
  );
}

/**
 * Local tips for this month. English text; the screens translate it.
 * Month is 1-12.
 */
export function regionTips(r: Region | null | undefined, month: number): string[] {
  const info = regionInfo(r);
  if (!info) return [];
  const out: string[] = [];
  const india = r?.country === "India";
  const bengal = r?.state === "West Bengal" || r?.state === "Tripura" || r?.country === "Bangladesh";

  // Season
  if (info.climate !== "cold" && month >= 4 && month <= 6) {
    out.push("Summer heat: drink 2 extra glasses of water, and add nimbu pani or chaas without sugar");
    out.push("Hot afternoons: walk early in the morning or after sunset, not between 12 and 3");
  }
  if (info.climate !== "cold" && (india || bengal) && month >= 7 && month <= 9) {
    out.push("Monsoon: drink boiled or filtered water and skip cut fruit from roadside stalls");
    out.push("Rainy day? 20 minutes indoors counts: spot jogging, squats, skipping or yoga");
  }
  if ((info.climate === "cold" || info.climate === "mixed" || info.staple === "wheat") && (month === 12 || month <= 2)) {
    out.push("Winter: get 15 minutes of morning sun for vitamin D");
    out.push("Cold days make us drink less. Keep a bottle of warm water nearby");
  }
  if (info.climate === "cold") out.push("In the hills, keep drinking water even when you don't feel thirsty");
  if (info.climate === "humid") out.push("Humid weather means more sweat: add a pinch of salt and lemon to one glass of water after a workout");

  // Food
  if (info.staple === "rice") {
    out.push("Rice is your staple: fill half the plate with vegetables and dal, and keep rice to one cup");
    out.push("Try red or brown rice, or mix in millets, twice a week");
  } else if (info.staple === "wheat") {
    out.push("Make rotis from mixed atta (wheat with jowar, bajra or ragi) for more fibre");
    out.push("Go easy on ghee on rotis and parathas: one teaspoon is enough");
  } else {
    out.push("Mix it up: alternate rice and roti, and add a millet once a week");
  }
  if (info.fish) {
    out.push("Fish 2 to 3 times a week is great for the heart. Choose curry or steamed over fried");
    out.push("Mustard or coconut oil is fine, but keep it to 3 to 4 teaspoons per person a day");
  }

  // Festivals
  if (bengal && (month === 9 || month === 10)) out.push("Pujo pandal-hopping counts as a walk! Go easy on fried snacks and sweets");
  if (india && (month === 10 || month === 11)) out.push("Festive season: enjoy sweets in small pieces, and take a walk after big meals");
  if (india && month === 1) out.push("Sankranti and Pongal treats: share the til laddoos, one is enough");
  if (india && month === 3) out.push("Holi: keep a water bottle with you, and enjoy thandai in a small cup");
  if (bengal && month === 4) out.push("Poila Boishakh: start the new year with a morning walk");
  return out;
}
