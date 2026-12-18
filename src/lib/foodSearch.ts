// Forgiving food search: "daal", "dhal" and "dal" match; so do "sabji" and "sabzi", "aloo
// bhaja" and "Aloo Fry", "cha" and "tea". Searches English, Hindi and Bengali names.
import type { Food } from "@/data/foods";

const GROUPS = [
  ["dal", "daal", "dhal", "dhaal", "lentil", "lentils"],
  ["sabzi", "sabji", "subzi", "subji", "tarkari", "torkari", "bhaji", "curry"],
  ["fry", "fried", "bhaja", "bhaji"],
  ["aloo", "alu", "potato", "batata"],
  ["tea", "chai", "cha"],
  ["coffee", "kofi"],
  ["egg", "anda", "dim", "deem"],
  ["fish", "machh", "mach", "macher", "machli", "machhli"],
  ["chicken", "murgi", "murgir", "murg"],
  ["mutton", "mangsho", "goat", "meat"],
  ["rice", "bhat", "chawal", "bhaat"],
  ["roti", "chapati", "chapatti", "ruti"],
  ["brinjal", "baingan", "begun", "eggplant"],
  ["cauliflower", "gobi", "phulkopi", "fulkopi", "phool"],
  ["cabbage", "bandhakopi", "bandhgobi"],
  ["spinach", "palak", "saag", "shak", "sag"],
  ["okra", "bhindi", "dherosh", "dherosh", "ladyfinger"],
  ["lemon", "nimbu", "lebu", "lime"],
  ["curd", "dahi", "doi", "yogurt", "yoghurt"],
  ["milk", "doodh", "dudh"],
  ["paneer", "cottage", "chhena", "chana"],
  ["peas", "matar", "motor"],
  ["pumpkin", "kaddu", "kumro"],
  ["bread", "pauruti", "toast"],
  ["sweet", "mishti", "mithai"],
].map((g) => g.map((w) => norm(w)));

/** Lower-case and smooth out common spelling variants of Indian words in English letters. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/aa/g, "a")
    .replace(/ee|ii/g, "i")
    .replace(/oo|uu/g, "u")
    .replace(/z/g, "j")
    .replace(/w/g, "v")
    .replace(/ph/g, "f")
    .replace(/([bcdgjkpst])h/g, "$1")
    .trim();
}

const hay = new WeakMap<Food, string>();
const haystack = (f: Food) => {
  let h = hay.get(f);
  if (!h) {
    h = ` ${norm([f.name, f.hindi, f.bengali ?? "", f.slug.replace(/-/g, " ")].join(" "))} `;
    hay.set(f, h);
  }
  return h;
};

/** How well a food matches the query: 0 for no match; higher is better. */
export function foodScore(f: Food, query: string): number {
  const words = norm(query).split(" ").filter(Boolean);
  if (!words.length) return 0;
  const h = haystack(f);
  let score = 0;
  for (const w of words) {
    const alts = GROUPS.find((g) => g.includes(w)) ?? [w];
    let best = 0;
    for (const a of alts) {
      if (h.includes(` ${a} `)) best = Math.max(best, a === w ? 4 : 3);
      else if (h.includes(` ${a}`)) best = Math.max(best, a === w ? 3 : 2);
      else if (a.length > 2 && h.includes(a)) best = Math.max(best, 1);
    }
    if (!best) return 0;
    score += best;
  }
  // Prefer matches in the name itself and shorter names.
  if (norm(f.name).startsWith(words[0])) score += 2;
  return score - f.name.length / 100;
}

export function searchFoods(query: string, list: readonly Food[], limit = 8): Food[] {
  if (norm(query).length < 2) return [];
  return list
    .map((f) => [f, foodScore(f, query)] as const)
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([f]) => f);
}
