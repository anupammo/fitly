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
  "nimbu-pani": "🍋", "haldi-doodh": "🥛", "sattu-drink": "🥤", "sattu-namkeen": "🍋", "sattu-meetha": "🥤", "sattu-milk": "🥛", "sattu-paratha": "🫓", "litti-chokha": "🧆", "orange-juice": "🧃", "mosambi-juice": "🧃", "soft-drink": "🥤",
  banana: "🍌", apple: "🍎", mango: "🥭", papaya: "🧡", guava: "🍐", orange: "🍊", mosambi: "🍋", pomegranate: "🔴", watermelon: "🍉", grapes: "🍇", pineapple: "🍍",
  amla: "🟢", chikoo: "🟤", jamun: "🟣", pear: "🍐", litchi: "🍒", dates: "🌴",
  walnuts: "🌰", cashews: "🥜", raisins: "🍇", "flax-seeds": "🌾", "til-seeds": "🌾", "roasted-peanuts": "🥜", almonds: "🌰", "roasted-chana": "🫘", "roasted-makhana": "🍿",
  paneer: "🧀", tofu: "🧈", "grilled-chicken-breast": "🍗", "sprouts-salad": "🌱", "soya-chunks": "🫘",
  samosa: "🥟", pakora: "🧆", "pav-bhaji": "🍞", "vada-pav": "🍔", "pani-puri": "🫧", "bhel-puri": "🥗", "instant-noodles": "🍜", muri: "🍚",
  "gulab-jamun": "🍮", jalebi: "🍥", rasgulla: "⚪", kheer: "🍮", "besan-ladoo": "🟡", "mishti-doi": "🍮",
  potato: "🥔", cauliflower: "🥦", "green-peas": "🫛", brinjal: "🍆", pumpkin: "🎃", "french-beans": "🫛", capsicum: "🫑", lemon: "🍋",
  jackfruit: "🍈", muskmelon: "🍈", "custard-apple": "🍏", coconut: "🥥", "black-tea": "🍵", "lemon-tea": "🍋", "masoor-dal": "🍲", "chana-dal": "🍲", "dal-fry": "🍲", "urad-dal": "🍲", "aloo-fry": "🍟", "aloo-sabzi": "🥔", "dum-aloo": "🥔", "mixed-veg-fry": "🥘", "begun-bhaja": "🍆", "cabbage-sabzi": "🥬", "parwal-sabzi": "🥒", "bhindi-fry": "🫛", "gobi-sabzi": "🥦", "matar-paneer": "🧀", "veg-pulao": "🍚", "brown-bread": "🍞", raita: "🥒", papad: "🫓", "ginger-tea": "☕", "chicken-kosha": "🍗", sugar: "🍬", jaggery: "🟫",
  cucumber: "🥒", onion: "🧅", tomato: "🍅", carrot: "🥕", beetroot: "🟣", radish: "🥕", cabbage: "🥬", kachumber: "🥗", "sweet-corn": "🌽", "sweet-potato": "🍠",
  "palak-sabzi": "🥬", "lauki-sabzi": "🥒", "karela-sabzi": "🥒", "baingan-bharta": "🍆", "sarson-saag": "🥬", shukto: "🥘", "aloo-posto": "🥔",
  "drumstick-sabzi": "🌿", "lal-shak": "🥬", "methi-sabzi": "🌿",
};

const BY_CATEGORY: Record<string, string> = {
  Breads: "🫓", Rice: "🍚", Breakfast: "🍳", Dairy: "🥛", "Dal & Curry": "🍲", Drinks: "🥤", "Fish & Meat": "🍗", Fruits: "🍎",
  "Nuts & Seeds": "🥜", Protein: "💪", Snacks: "🍿", Sweets: "🍮", "Vegetables & Salad": "🥗",
};

export const foodEmoji = (f: Pick<Food, "slug" | "category">) => BY_SLUG[f.slug] ?? BY_CATEGORY[f.category] ?? "🍽️";
export const categoryEmoji = (c: string) => BY_CATEGORY[c] ?? "🍽️";

/** A picture for each nutrient and reason tag ("Vitamin C", "Refuels after sport"). */
const TAGS: Record<string, string> = {
  "Vitamin C": "🍊", "Vitamin A": "🥕", Iron: "🩸", Calcium: "🦴", Potassium: "🍌", Folate: "🌿", Fibre: "🥬", Protein: "💪",
  Carbs: "🌾", Fat: "🧈", Calories: "🔥", "Refuels after sport": "⚡",
};
export const tagEmoji = (label: string) => TAGS[label] ?? "";

const SHOP_WORDS: [RegExp, string][] = [
  [/atta|wheat|flour|maida|suji|rava/i, "🌾"], [/rice|chawal|poha/i, "🍚"], [/millet|ragi|bajra|jowar|oats|dalia/i, "🌾"],
  [/dal|lentil|chana|rajma|moong|masoor|toor|urad|sattu|besan/i, "🫘"], [/milk|doodh/i, "🥛"], [/curd|dahi|yogh?urt|lassi|chaas/i, "🥛"],
  [/paneer|cheese/i, "🧀"], [/butter|ghee/i, "🧈"], [/egg|anda/i, "🥚"], [/fish|machh|rohu|hilsa/i, "🐟"], [/prawn|shrimp/i, "🦐"],
  [/chicken|mutton|meat/i, "🍗"], [/tofu|soya/i, "🫘"], [/oil/i, "🫗"], [/salt|namak/i, "🧂"], [/sugar|jaggery|gud/i, "🍯"],
  [/tea|chai/i, "🍵"], [/coffee/i, "☕"], [/onion|pyaz/i, "🧅"], [/tomato/i, "🍅"], [/potato|aloo/i, "🥔"], [/garlic/i, "🧄"],
  [/ginger|adrak/i, "🫚"], [/chill?i|mirch/i, "🌶️"], [/carrot|gajar/i, "🥕"], [/cucumber|kheera/i, "🥒"], [/corn|bhutta/i, "🌽"],
  [/brinjal|baingan|eggplant/i, "🍆"], [/spinach|palak|saag|shak|methi|green|leaf/i, "🥬"], [/lemon|nimbu|lime/i, "🍋"],
  [/banana|kela/i, "🍌"], [/apple|seb/i, "🍎"], [/mango|aam/i, "🥭"], [/orange|santra|mosambi/i, "🍊"], [/grape/i, "🍇"],
  [/papaya|guava|amrood/i, "🍐"], [/watermelon/i, "🍉"], [/coconut|nariyal/i, "🥥"], [/peanut|groundnut|cashew|almond|badam|walnut|nut/i, "🥜"],
  [/seed|til|flax|chia/i, "🌻"], [/bread|pav/i, "🍞"], [/fruit/i, "🍎"], [/vegetable|sabzi/i, "🥬"], [/spice|masala|haldi|jeera/i, "🧂"],
];
const SHOP_CAT: Record<string, string> = { veg: "🥬", fruit: "🍎", grains: "🌾", dal: "🫘", dairy: "🥛", protein: "🥚", nuts: "🥜", other: "🛒" };
/** A picture for a shopping-list item, from its words, else its aisle. */
export const shopEmoji = (name: string, cat: string) => SHOP_WORDS.find(([re]) => re.test(name))?.[1] ?? SHOP_CAT[cat] ?? "🛒";
export const shopCatEmoji = (cat: string) => SHOP_CAT[cat] ?? "🛒";
