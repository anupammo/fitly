// One shopping list for the whole family. Lives in FamilyState.shopping so it syncs to every phone;
// removed items stay as short-lived tombstones so a sync never brings them back.
import type { FamilyState, Member } from "./family"; // types only: family.ts imports this file

export type ShopCat = "veg" | "fruit" | "grains" | "dal" | "dairy" | "protein" | "nuts" | "other";
export const SHOP_CATS: Record<ShopCat, string> = {
  veg: "Vegetables",
  fruit: "Fruit",
  grains: "Grains and atta",
  dal: "Dal and pulses",
  dairy: "Milk and dairy",
  protein: "Eggs, fish and meat",
  nuts: "Nuts and seeds",
  other: "Other",
};
export const CAT_ORDER: ShopCat[] = ["veg", "fruit", "grains", "dal", "dairy", "protein", "nuts", "other"];

export type ShopItem = {
  id: string;
  name: string;
  qty?: string;
  cat: ShopCat;
  done: boolean;
  /** ISO time of the last change; the newer side wins when two phones edit the same item. */
  at: string;
  /** Set when removed; remembered for a year so an offline phone cannot bring it back. */
  gone?: boolean;
  /** Who it's for (member names), shown under suggested items. */
  why?: string;
};

const WORDS: [ShopCat, RegExp][] = [
  ["veg", /onion|tomato|potato|aloo|pyaz|palak|spinach|bhindi|gobi|cabbage|carrot|beans|peas|lauki|karela|brinjal|baingan|cucumber|capsicum|methi|garlic|ginger|chilli|coriander|veg|sabzi|পেঁয়াজ|আলু|টমেটো|सब्ज़ी|प्याज़|आलू|टमाटर/i],
  ["fruit", /banana|apple|mango|papaya|guava|orange|fruit|kela|seb|aam|grapes|pomegranate|anar|केला|सेब|কলা|আপেল|ফল|फल/i],
  ["grains", /atta|rice|chawal|oats|millet|ragi|jowar|bajra|poha|suji|rava|bread|daliya|আটা|চাল|आटा|चावल/i],
  ["dal", /dal|daal|moong|toor|arhar|masoor|chana|rajma|besan|sprouts|ডাল|दाल|चना|राजमा/i],
  ["dairy", /milk|curd|dahi|paneer|butter|ghee|cheese|দুধ|দই|दूध|दही|पनीर/i],
  ["protein", /egg|anda|chicken|fish|mutton|meat|prawn|ডিম|মাছ|মাংস|अंडा|मछली|चिकन/i],
  ["nuts", /almond|badam|peanut|walnut|cashew|kaju|seeds|flax|makhana|बादाम|মাখানা|বাদাম/i],
];

export const guessCat = (name: string): ShopCat => WORDS.find(([, re]) => re.test(name))?.[0] ?? "other";

export const newShopId = () => Math.random().toString(36).slice(2, 10);

/** Items still on the list (tombstones hidden). */
export const shopItems = (s: FamilyState) => (s.shopping ?? []).filter((i) => !i.gone);

export function addShop(s: FamilyState, name: string, opts: { qty?: string; why?: string; cat?: ShopCat } = {}, now = new Date().toISOString()): FamilyState {
  const { qty, why } = opts;
  const clean = name.trim().slice(0, 60);
  if (!clean) return s;
  const list = s.shopping ?? [];
  const same = list.find((i) => !i.gone && i.name.toLowerCase() === clean.toLowerCase());
  if (same) return { ...s, shopping: list.map((i) => (i === same ? { ...i, done: false, qty: qty || i.qty, at: now } : i)) };
  return { ...s, shopping: [...list, { id: newShopId(), name: clean, qty: qty?.trim().slice(0, 20) || undefined, cat: opts.cat ?? guessCat(clean), done: false, at: now, why }] };
}

export const updateShop = (s: FamilyState, id: string, patch: Partial<ShopItem>, now = new Date().toISOString()): FamilyState => ({
  ...s,
  shopping: (s.shopping ?? []).map((i) => (i.id === id ? { ...i, ...patch, at: now } : i)),
});

export const clearDone = (s: FamilyState, now = new Date().toISOString()): FamilyState => ({
  ...s,
  shopping: (s.shopping ?? []).map((i) => (i.done && !i.gone ? { ...i, gone: true, at: now } : i)),
});

/** Merge two phones' lists by id: the newer change wins; old tombstones are dropped. */
export function mergeShopping(a: ShopItem[] = [], b: ShopItem[] = [], now = new Date()): ShopItem[] | undefined {
  const by = new Map<string, ShopItem>();
  for (const i of [...a, ...b]) {
    const prev = by.get(i.id);
    if (!prev || i.at > prev.at) by.set(i.id, i);
  }
  // Removed items are remembered for a year, so a phone that was offline for weeks cannot bring
  // them back. The newest 200 are kept.
  const cutoff = new Date(now.getTime() - 365 * 86400000).toISOString();
  const out = [...by.values()].filter((i) => !(i.gone && i.at < cutoff)).sort((x, y) => x.at.localeCompare(y.at)).slice(-200);
  return out.length ? out : undefined;
}

/** Weekly staples for this family, sized by head count and shaped by diet and health conditions. */
export type Suggestion = { name: string; qty: string; why: string; cat: ShopCat };
export function suggestions(members: Member[]): Suggestion[] {
  if (!members.length) return [];
  const n = members.length;
  const names = (list: Member[]) => list.map((m) => m.name).join(", ");
  const nonveg = members.filter((m) => m.diet === "nonveg");
  const eggs = members.filter((m) => m.diet !== "veg");
  const sugar = members.filter((m) => m.conditions.includes("diabetes") || m.conditions.includes("pcos"));
  const bp = members.filter((m) => m.conditions.includes("bp") || m.conditions.includes("heart"));
  const kg = (perHead: number) => `${Math.max(0.5, Math.round(perHead * n * 2) / 2)} kg`;
  const out: Omit<Suggestion, "cat">[] = [
    { name: "Atta (whole wheat)", qty: kg(0.7), why: "Everyone" },
    { name: "Moong dal", qty: kg(0.25), why: "Protein for everyone" },
    { name: "Seasonal green vegetables", qty: kg(1), why: "Half the plate at lunch and dinner" },
    { name: "Seasonal fruit", qty: `${n * 5} pieces`, why: "One fruit a day each" },
    { name: "Curd (dahi)", qty: `${Math.max(1, Math.ceil(n / 2))} kg`, why: "Gut health" },
    { name: "Roasted chana or peanuts", qty: `${Math.max(250, n * 100)} g`, why: "Healthy snacks" },
  ];
  if (eggs.length) out.push({ name: "Eggs", qty: `${eggs.length * 6}`, why: names(eggs) });
  if (nonveg.length) out.push({ name: "Fish or chicken", qty: kg(0.4), why: names(nonveg) });
  if (members.every((m) => m.diet === "veg")) out.push({ name: "Paneer or tofu", qty: `${Math.max(200, n * 100)} g`, why: "Protein for a veg family" });
  if (sugar.length) out.push({ name: "Millets (ragi, jowar or bajra)", qty: "1 kg", why: names(sugar) });
  if (sugar.length) out.push({ name: "Oats", qty: "500 g", why: names(sugar) });
  if (bp.length) out.push({ name: "Bananas and leafy greens (potassium)", qty: "1 dozen", why: names(bp) });
  if (members.some((m) => m.conditions.includes("pregnant"))) out.push({ name: "Milk", qty: "7 L", why: names(members.filter((m) => m.conditions.includes("pregnant"))) });
  return out.map((x) => ({ ...x, cat: guessCat(x.name) }));
}

/** Plain text for WhatsApp: grouped by section, ticked items left out. */
export function shopText(items: ShopItem[], tr: (s: string) => string, title: string): string {
  const open = items.filter((i) => !i.done && !i.gone);
  const lines = [title];
  for (const cat of CAT_ORDER) {
    const inCat = open.filter((i) => i.cat === cat);
    if (!inCat.length) continue;
    lines.push("", `*${tr(SHOP_CATS[cat])}*`);
    for (const i of inCat) lines.push(`• ${i.name}${i.qty ? ` – ${i.qty}` : ""}`);
  }
  return lines.join("\n");
}
