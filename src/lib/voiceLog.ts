// Turns a spoken or typed sentence ("do roti aur dal khayi", "দুটো রুটি আর ভাত", "2 glasses of water")
// into food entries and water glasses. Runs on the phone with no AI: aliases for the Indian food list
// in English, Hinglish, Hindi and Bengali, number words in all three, and serving words to skip.
import { FOODS } from "@/data/foods";
import { GLASS_ML } from "./water";

export type VoiceFood = { slug: string; qty: number };
export type VoiceResult = { foods: VoiceFood[]; water: number };

const EXTRA: Record<string, string[]> = {
  "sattu-drink": ["sattu", "sattu sharbat", "sattu ka sharbat", "सत्तू", "ছাতু", "chhatu", "chatu"],
  "sattu-namkeen": ["namak sattu", "salty sattu", "sattu with lemon", "नमक वाला सत्तू", "নুন ছাতু"],
  "sattu-meetha": ["sweet sattu", "sattu with gud", "gud sattu", "गुड़ सत्तू", "মিষ্টি ছাতু"],
  "sattu-milk": ["sattu milk", "sattu shake", "doodh sattu", "दूध सत्तू"],
  "litti-chokha": ["litti", "लिट्टी", "লিট্টি"],
  roti: ["chapati", "chapatti", "chapathi", "roti", "rotis", "ruti", "रोटि", "রুটি"],
  "plain-paratha": ["paratha", "parantha", "porota", "পরোটা", "पराठा", "पराँठा"],
  puri: ["poori", "luchi", "লুচি", "पूड़ी"],
  "white-rice": ["rice", "chawal", "chaawal", "chaval", "bhaat", "bhat", "ভাত", "चावल"],
  "dal-tadka": ["dal", "daal", "dhal", "ডাল", "दाल"],
  "moong-dal": ["moong dal", "mung dal", "মুগ ডাল"],
  chole: ["chana", "chhole", "chole", "ছোলা", "चना"],
  "mixed-veg": ["sabzi", "sabji", "subzi", "subji", "vegetable", "vegetables", "veg curry", "tarkari", "torkari", "सब्ज़ी", "सब्जी", "তরকারি", "সবজি"],
  curd: ["dahi", "doi", "yogurt", "curd", "দই", "दही"],
  "toned-milk": ["milk", "doodh", "dudh", "দুধ", "दूध"],
  "masala-chai": ["chai", "tea", "cha", "চা", "चाय"],
  "filter-coffee": ["coffee", "kofi", "কফি", "कॉफ़ी", "कॉफी"],
  "boiled-egg": ["egg", "eggs", "anda", "ande", "dim", "ডিম", "अंडा", "अंडे"],
  omelette: ["omelette", "omelet", "omlet", "amlet", "ওমলেট", "आमलेट"],
  banana: ["banana", "bananas", "kela", "kele", "kola", "কলা", "केला", "केले"],
  apple: ["apple", "apples", "seb", "আপেল", "सेब"],
  mango: ["mango", "mangoes", "aam", "আম", "आम"],
  papaya: ["papaya", "papita", "পেঁপে", "पपीता"],
  guava: ["guava", "amrood", "amrud", "peyara", "পেয়ারা", "अमरूद"],
  "fish-curry": ["fish", "machli", "machhli", "maach", "mach", "মাছ", "मछली"],
  "chicken-curry": ["chicken", "murgi", "মুরগি", "চিকেন", "चिकन"],
  "mutton-curry": ["mutton", "mangsho", "মাংস", "মটন", "मटन"],
  "egg-curry": ["egg curry", "anda curry", "dimer jhol", "ডিমের ঝোল", "अंडा करी"],
  khichdi: ["khichdi", "khichri", "khichuri", "খিচুড়ি", "खिचड़ी"],
  rasgulla: ["rasgulla", "rosogolla", "roshogolla", "রসগোল্লা", "रसगुल्ला"],
  samosa: ["samosa", "samosas", "singara", "shingara", "সিঙ্গারা", "समोसा", "समोसे"],
  pakora: ["pakora", "pakoda", "pakode", "pakore", "পকোড়া", "पकौड़ा", "पकोड़े"],
  "plain-dosa": ["dosa", "dosai", "ডোসা", "डोसा"],
  idli: ["idli", "idlis", "ইডলি", "इडली"],
  almonds: ["almond", "almonds", "badam", "বাদাম", "बादाम"],
  "roasted-peanuts": ["peanut", "peanuts", "moongfali", "mungfali", "chinabadam", "চিনাবাদাম", "मूंगफली"],
  "coconut-water": ["coconut water", "nariyal pani", "nariyal paani", "daab", "ডাব", "ডাবের জল", "नारियल पानी"],
  "sweet-lassi": ["lassi", "লস্যি", "लस्सी"],
  chaas: ["buttermilk", "chaas", "chhach", "chhaas", "ghol", "ঘোল", "छाछ"],
  kheer: ["kheer", "payesh", "payas", "পায়েস", "खीर"],
  jalebi: ["jalebi", "jilipi", "জিলিপি", "जलेबी"],
  "sprouts-salad": ["sprouts", "ankurit"],
  paneer: ["paneer", "chhana", "ছানা", "पनीर"],
  "roasted-makhana": ["makhana", "makhane", "phool makhana", "মাখানা", "मखाना"],
  "gulab-jamun": ["gulab jamun", "pantua", "পান্তুয়া", "गुलाब जामुन"],
  "pani-puri": ["pani puri", "paani puri", "golgappa", "golgappe", "phuchka", "fuchka", "ফুচকা", "गोलगप्पे", "गोलगप्पा"],
  "instant-noodles": ["noodles", "maggi", "ম্যাগি", "मैगी"],
  upma: ["upma", "উপমা"],
  poha: ["poha", "chire", "chira", "চিঁড়ে", "पोहा"],
};

const WATER = ["water", "pani", "paani", "jal", "jol", "পানি", "জল", "पानी", "जल"];
const LITRE = ["litre", "liter", "litres", "liters", "l", "লিটার", "लीटर"];
const ML = ["ml", "মিলি", "मिली"];

const NUM: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: 0.5, couple: 2,
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10,
  aadha: 0.5, adha: 0.5, aadhi: 0.5, dedh: 1.5, derh: 1.5, dhai: 2.5, arai: 2.5, duto: 2, dui: 2, ekta: 1, tinte: 3, charte: 4,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, आधा: 0.5, आधी: 0.5, डेढ़: 1.5, ढाई: 2.5,
  এক: 1, একটা: 1, একটি: 1, দুই: 2, দুটো: 2, দুটি: 2, তিন: 3, তিনটে: 3, তিনটি: 3, চার: 4, চারটে: 4, পাঁচ: 5, ছয়: 6, সাত: 7, আট: 8, নয়: 9, দশ: 10, আধা: 0.5, হাফ: 0.5, দেড়: 1.5, আড়াই: 2.5,
};
/** Serving words that can sit between the number and the food ("2 katori dal"). */
const UNIT = new Set([
  "katori", "katoris", "bowl", "bowls", "plate", "plates", "piece", "pieces", "cup", "cups", "glass", "glasses", "gilas", "slice", "slices", "spoon", "spoons", "of",
  "कटोरी", "प्लेट", "कप", "गिलास", "पीस", "टुकड़ा", "बाटी", "বাটি", "প্লেট", "কাপ", "গ্লাস", "পিস", "টুকরো", "টো", "টি", "টা", "টে",
]);

const DIGITS: Record<string, string> = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9", "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[०-९০-৯]/g, (d) => DIGITS[d] ?? d)
    .replace(/(\d)([a-zऀ-৿])/g, "$1 $2") // "2roti" → "2 roti", "500ml" → "500 ml"
    .replace(/[^\p{L}\p{M}\d.\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

type Alias = { words: string[]; slug: string };
let ALIASES: Alias[] | null = null;
function aliases(): Alias[] {
  if (ALIASES) return ALIASES;
  const out: Alias[] = [];
  const add = (slug: string, phrase: string) => {
    const words = tokens(phrase);
    if (words.length) out.push({ words, slug });
  };
  for (const f of FOODS) {
    add(f.slug, f.name.replace(/\(.*\)/, ""));
    const inner = f.name.match(/\(([^)]+)\)/)?.[1];
    if (inner && !/,/.test(inner)) add(f.slug, inner);
    add(f.slug, f.hindi);
    if (f.bengali) add(f.slug, f.bengali);
    add(f.slug, f.slug.replace(/-/g, " "));
  }
  for (const [slug, list] of Object.entries(EXTRA)) if (FOODS.some((f) => f.slug === slug)) for (const p of list) add(slug, p);
  // Longest phrases first, so "pani puri" wins over "pani" and "egg curry" over "egg".
  ALIASES = out.sort((a, b) => b.words.length - a.words.length || b.words.join(" ").length - a.words.join(" ").length);
  return ALIASES;
}

const latin = (w: string) => /^[a-z]+$/.test(w);
/** One spoken word against one alias word: plurals in English, case endings in Hindi and Bengali ("ডালের", "रोटियां"). */
function same(spoken: string, alias: string): boolean {
  if (spoken === alias) return true;
  if (latin(alias)) return alias.length >= 3 && (spoken === `${alias}s` || spoken === `${alias}es`);
  return alias.length >= 3 && spoken.startsWith(alias) && spoken.length - alias.length <= 3;
}

function numberAt(w: string | undefined): number | null {
  if (!w) return null;
  if (/^\d+(\.\d+)?$/.test(w)) return Number(w);
  return NUM[w] ?? null;
}

/** The quantity said just before position i, skipping serving words ("do katori", "2 glasses of"). */
function qtyBefore(ws: string[], i: number, used: Set<number>): { qty: number; unit: string | null } {
  let unit: string | null = null;
  for (let j = i - 1, steps = 0; j >= 0 && steps < 3; j--, steps++) {
    if (used.has(j)) break;
    const w = ws[j];
    const n = numberAt(w);
    if (n !== null) {
      used.add(j);
      return { qty: n, unit };
    }
    if (LITRE.includes(w) || ML.includes(w)) {
      unit = w; // the measure wins over filler words like "of"
      continue;
    }
    if (UNIT.has(w)) {
      unit ??= w;
      continue;
    }
    break;
  }
  return { qty: 1, unit };
}

export function parseVoiceLog(text: string): VoiceResult {
  const ws = tokens(text);
  const used = new Set<number>();
  const foods = new Map<string, number>();
  let water = 0;
  const list = aliases();

  for (let i = 0; i < ws.length; i++) {
    if (used.has(i)) continue;
    const hit = list.find((a) => a.words.every((w, k) => i + k < ws.length && !used.has(i + k) && same(ws[i + k], w)));
    if (hit) {
      for (let k = 0; k < hit.words.length; k++) used.add(i + k);
      const { qty } = qtyBefore(ws, i, used);
      foods.set(hit.slug, (foods.get(hit.slug) ?? 0) + qty);
      i += hit.words.length - 1;
      continue;
    }
    if (WATER.some((w) => same(ws[i], w))) {
      used.add(i);
      const { qty, unit } = qtyBefore(ws, i, used);
      const glasses = unit && LITRE.includes(unit) ? (qty * 1000) / GLASS_ML : unit && ML.includes(unit) ? qty / GLASS_ML : qty;
      water += Math.max(1, Math.round(glasses));
    }
  }
  return { foods: [...foods].map(([slug, qty]) => ({ slug, qty: Math.min(20, qty) })), water: Math.min(20, water) };
}

/** Speech recognition language for the app language. */
export const speechLang = (lang: string) => (lang === "hi" ? "hi-IN" : lang === "bn" ? "bn-IN" : "en-IN");
