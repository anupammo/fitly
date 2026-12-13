// A picture for every food, so pickers and the meal log read at a glance.
import type { Food } from "./foods";

const BY_SLUG: Record<string, string> = {
  roti: "🫓", phulka: "🫓", "plain-paratha": "🫓", "aloo-paratha": "🫓", puri: "🫓", naan: "🫓", bhatura: "🫓", thepla: "🫓",
  "white-rice": "🍚", "brown-rice": "🍚", "jeera-rice": "🍚", "veg-biryani": "🍛", "chicken-biryani": "🍛", khichdi: "🍲", "curd-rice": "🍚", "lemon-rice": "🍋",
  poha: "🍛", upma: "🥣", idli: "🍥", "plain-dosa": "🥞", "masala-dosa": "🥞", "medu-vada": "🍩", uttapam: "🥞", dhokla: "🟨", "besan-chilla": "🥞",
  "boiled-egg": "🥚", omelette: "🍳", dalia: "🥣", "ragi-porridge": "🥣", "oats-milk": "🥣", pesarattu: "🥞",
  curd: "🥛", "toned-milk": "🥛", chaas: "🥛", "sweet-lassi": "🥤",
  sambar: "🍲", "coconut-chutney": "🥥", "dal-tadka": "🍲", "moong-dal": "🍲", "dal-makhani": "🍲", rajma: "🫘", chole: "🫘", kadhi: "🍲", rasam: "🍲",
  "palak-paneer": "🥬", "paneer-butter-masala": "🧀", "aloo-gobi": "🥔", "bhindi-masala": "🫛", "mixed-veg": "🥕",
  "butter-chicken": "🍗", "chicken-curry": "🍗", "fish-curry": "🐟", "egg-curry": "🥚", "mutton-curry": "🍖",
  "rohu-jhol": "🐟", hilsa: "🐟", "pomfret-fry": "🐠", "fish-fry": "🐟", "small-fish": "🐟", "prawn-curry": "🦐", "tandoori-chicken": "🍗", "chicken-stew": "🍲", keema: "🍖", "egg-bhurji": "🍳",
  "masala-chai": "☕", "filter-coffee": "☕", "milk-coffee": "☕", "black-coffee": "☕", "chai-no-sugar": "🍵", "green-tea": "🍵", "coconut-water": "🥥", "sugarcane-juice": "🧃",
  "nimbu-pani": "🍋", "haldi-doodh": "🥛", "sattu-drink": "🥤", "orange-juice": "🧃", "mosambi-juice": "🧃", "soft-drink": "🥤",
  banana: "🍌", apple: "🍎", mango: "🥭", papaya: "🧡", guava: "🍐", orange: "🍊", mosambi: "🍋", pomegranate: "🔴", watermelon: "🍉", grapes: "🍇", pineapple: "🍍",
  amla: "🟢", chikoo: "🟤", jamun: "🟣", pear: "🍐", litchi: "🍒", dates: "🌴",
  walnuts: "🌰", cashews: "🥜", raisins: "🍇", "flax-seeds": "🌾", "til-seeds": "🌾", "roasted-peanuts": "🥜", almonds: "🌰", "roasted-chana": "🫘", "roasted-makhana": "🍿",
  paneer: "🧀", tofu: "🧈", "grilled-chicken-breast": "🍗", "sprouts-salad": "🌱", "soya-chunks": "🫘",
  samosa: "🥟", pakora: "🧆", "pav-bhaji": "🍞", "vada-pav": "🍔", "pani-puri": "🫧", "bhel-puri": "🥗", "instant-noodles": "🍜", muri: "🍚",
  "gulab-jamun": "🍮", jalebi: "🍥", rasgulla: "⚪", kheer: "🍮", "besan-ladoo": "🟡", "mishti-doi": "🍮",
  cucumber: "🥒", onion: "🧅", tomato: "🍅", carrot: "🥕", beetroot: "🫜", radish: "🥕", cabbage: "🥬", kachumber: "🥗", "sweet-corn": "🌽", "sweet-potato": "🍠",
  "palak-sabzi": "🥬", "lauki-sabzi": "🥒", "karela-sabzi": "🥒", "baingan-bharta": "🍆", "sarson-saag": "🥬", shukto: "🥘", "aloo-posto": "🥔",
  "drumstick-sabzi": "🌿", "lal-shak": "🥬", "methi-sabzi": "🌿",
};

const BY_CATEGORY: Record<string, string> = {
  Breads: "🫓", Rice: "🍚", Breakfast: "🍳", Dairy: "🥛", "Dal & Curry": "🍲", Drinks: "🥤", "Fish & Meat": "🍗", Fruits: "🍎",
  "Nuts & Seeds": "🥜", Protein: "💪", Snacks: "🍿", Sweets: "🍮", "Vegetables & Salad": "🥗",
};

export const foodEmoji = (f: Pick<Food, "slug" | "category">) => BY_SLUG[f.slug] ?? BY_CATEGORY[f.category] ?? "🍽️";
export const categoryEmoji = (c: string) => BY_CATEGORY[c] ?? "🍽️";
