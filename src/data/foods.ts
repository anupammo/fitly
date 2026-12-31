// Indian food nutrition seed data, per typical home serving.
import { BENGALI, MICROS, type Micros } from "./micros";
import { VERIFIED } from "./verified";

// STATUS: approximate values compiled for the MVP. Every row must be verified by the
// dietitian panel against IFCT 2017 (NIN); checked rows are listed in ./verified.ts
// (workflow: docs/handoff/food-check.csv and scripts/food-check.mjs).

export type Diet = "veg" | "egg" | "nonveg";

export type Food = {
  slug: string;
  name: string;
  hindi: string;
  category: string;
  serving: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  diet: Diet;
  verified: boolean;
  /** Bengali name, when known. */
  bengali?: string;
  /** Approximate vitamins and minerals per serving, when known. */
  micros?: Micros;
};

type Row = [string, string, string, string, string, number, number, number, number, number, number, Diet];

const rows: Row[] = [
  // slug, name, hindi, category, serving, grams, kcal, protein, carbs, fat, fiber, diet
  ["roti", "Roti (Chapati)", "रोटी", "Breads", "1 medium", 40, 112, 3.5, 20, 2.5, 3, "veg"],
  ["phulka", "Phulka", "फुलका", "Breads", "1 piece", 30, 80, 2.6, 16, 0.5, 2.5, "veg"],
  ["plain-paratha", "Plain Paratha", "सादा पराठा", "Breads", "1 piece", 60, 220, 4.5, 29, 9.5, 3, "veg"],
  ["aloo-paratha", "Aloo Paratha", "आलू पराठा", "Breads", "1 piece", 100, 290, 6, 40, 11.5, 4, "veg"],
  ["sattu-paratha", "Sattu Paratha", "सत्तू पराठा", "Breads", "1 piece", 100, 260, 9, 38, 8, 6, "veg"],
  ["litti-chokha", "Litti Chokha", "लिट्टी चोखा", "Breads", "2 litti + chokha", 250, 420, 13, 60, 14, 10, "veg"],
  ["puri", "Puri", "पूरी", "Breads", "1 piece", 25, 100, 1.7, 11, 5.5, 0.6, "veg"],
  ["naan", "Naan", "नान", "Breads", "1 piece", 90, 260, 8, 45, 5, 2, "veg"],
  ["bhatura", "Bhatura", "भटूरा", "Breads", "1 piece", 80, 300, 6, 38, 14, 1.5, "veg"],
  ["thepla", "Methi Thepla", "मेथी थेपला", "Breads", "1 piece", 40, 120, 3, 15, 5.5, 2, "veg"],

  ["white-rice", "Cooked White Rice", "चावल", "Rice", "1 katori", 150, 195, 4, 43, 0.4, 0.6, "veg"],
  ["brown-rice", "Cooked Brown Rice", "ब्राउन राइस", "Rice", "1 katori", 150, 165, 3.8, 34.5, 1.3, 2.7, "veg"],
  ["jeera-rice", "Jeera Rice", "जीरा राइस", "Rice", "1 katori", 150, 230, 4, 42, 5, 1, "veg"],
  ["veg-biryani", "Veg Biryani", "वेज बिरयानी", "Rice", "1 plate", 250, 400, 9, 60, 13, 4, "veg"],
  ["chicken-biryani", "Chicken Biryani", "चिकन बिरयानी", "Rice", "1 plate", 300, 500, 24, 60, 17, 3, "nonveg"],
  ["khichdi", "Moong Dal Khichdi", "खिचड़ी", "Rice", "1 bowl", 200, 230, 8, 38, 5, 4, "veg"],
  ["curd-rice", "Curd Rice", "दही चावल", "Rice", "1 bowl", 200, 280, 8, 42, 8, 1, "veg"],
  ["lemon-rice", "Lemon Rice", "लेमन राइस", "Rice", "1 bowl", 200, 320, 5, 52, 10, 2, "veg"],

  ["poha", "Poha", "पोहा", "Breakfast", "1 plate", 150, 250, 5, 42, 7, 2, "veg"],
  ["upma", "Upma", "उपमा", "Breakfast", "1 plate", 150, 250, 6, 38, 8, 3, "veg"],
  ["idli", "Idli", "इडली", "Breakfast", "1 piece", 40, 58, 2, 12, 0.2, 0.5, "veg"],
  ["plain-dosa", "Plain Dosa", "सादा डोसा", "Breakfast", "1 piece", 80, 133, 3.5, 22, 3.7, 1, "veg"],
  ["masala-dosa", "Masala Dosa", "मसाला डोसा", "Breakfast", "1 piece", 175, 390, 7, 55, 16, 4, "veg"],
  ["medu-vada", "Medu Vada", "मेदु वड़ा", "Breakfast", "1 piece", 50, 145, 4.5, 14, 8, 2, "veg"],
  ["uttapam", "Onion Uttapam", "उत्तपम", "Breakfast", "1 piece", 120, 210, 6, 34, 5.5, 2, "veg"],
  ["dhokla", "Khaman Dhokla", "ढोकला", "Breakfast", "2 pieces", 80, 130, 5, 20, 3.5, 1.5, "veg"],
  ["besan-chilla", "Besan Chilla", "बेसन चीला", "Breakfast", "1 piece", 80, 160, 7, 17, 7, 3, "veg"],
  ["boiled-egg", "Boiled Egg", "उबला अंडा", "Breakfast", "1 egg", 50, 78, 6.3, 0.6, 5.3, 0, "egg"],
  ["omelette", "Masala Omelette", "ऑमलेट", "Breakfast", "2 eggs", 120, 200, 13, 2, 15, 0.5, "egg"],

  ["sambar", "Sambar", "सांभर", "Dal & Curry", "1 katori", 150, 130, 6, 18, 4, 4, "veg"],
  ["coconut-chutney", "Coconut Chutney", "नारियल चटनी", "Dal & Curry", "2 tbsp", 30, 70, 0.8, 2.5, 6.5, 1.5, "veg"],
  ["dal-tadka", "Dal Tadka (Toor)", "दाल तड़का", "Dal & Curry", "1 katori", 150, 150, 8, 20, 4.5, 4, "veg"],
  ["moong-dal", "Yellow Moong Dal", "मूंग दाल", "Dal & Curry", "1 katori", 150, 120, 8, 17, 2.5, 3, "veg"],
  ["dal-makhani", "Dal Makhani", "दाल मखनी", "Dal & Curry", "1 katori", 150, 260, 9, 24, 14, 6, "veg"],
  ["rajma", "Rajma Curry", "राजमा", "Dal & Curry", "1 katori", 150, 190, 9, 26, 5.5, 7, "veg"],
  ["chole", "Chole (Chickpea Curry)", "छोले", "Dal & Curry", "1 katori", 150, 210, 9, 28, 7, 7, "veg"],
  ["kadhi", "Kadhi", "कढ़ी", "Dal & Curry", "1 katori", 150, 140, 5, 12, 8, 1, "veg"],
  ["palak-paneer", "Palak Paneer", "पालक पनीर", "Dal & Curry", "1 katori", 150, 240, 11, 9, 18, 3, "veg"],
  ["paneer-butter-masala", "Paneer Butter Masala", "पनीर बटर मसाला", "Dal & Curry", "1 katori", 150, 330, 12, 12, 26, 2, "veg"],
  ["aloo-gobi", "Aloo Gobi", "आलू गोभी", "Dal & Curry", "1 katori", 150, 140, 3.5, 16, 7, 4, "veg"],
  ["bhindi-masala", "Bhindi Masala", "भिंडी मसाला", "Dal & Curry", "1 katori", 150, 130, 3, 12, 8, 5, "veg"],
  ["mixed-veg", "Mixed Veg Curry", "मिक्स वेज", "Dal & Curry", "1 katori", 150, 140, 3.5, 15, 7.5, 4, "veg"],
  ["butter-chicken", "Butter Chicken", "बटर चिकन", "Dal & Curry", "1 katori", 150, 340, 24, 9, 23, 1, "nonveg"],
  ["chicken-curry", "Chicken Curry", "चिकन करी", "Dal & Curry", "1 katori", 150, 250, 22, 6, 15, 1, "nonveg"],
  ["fish-curry", "Fish Curry", "मछली करी", "Dal & Curry", "1 katori", 150, 200, 20, 5, 11, 1, "nonveg"],
  ["egg-curry", "Egg Curry", "अंडा करी", "Dal & Curry", "2 eggs with gravy", 200, 260, 14, 8, 19, 1, "egg"],
  ["mutton-curry", "Mutton Curry", "मटन करी", "Dal & Curry", "1 katori", 150, 300, 22, 5, 21, 1, "nonveg"],

  ["paneer", "Paneer", "पनीर", "Protein", "100 g", 100, 265, 18.3, 1.2, 20.8, 0, "veg"],
  ["tofu", "Tofu (firm)", "टोफू", "Protein", "100 g", 100, 120, 13, 2, 7, 1, "veg"],
  ["grilled-chicken-breast", "Grilled Chicken Breast", "ग्रिल्ड चिकन", "Protein", "100 g", 100, 165, 31, 0, 3.6, 0, "nonveg"],
  ["sprouts-salad", "Moong Sprouts Salad", "अंकुरित मूंग", "Protein", "1 bowl", 100, 60, 5, 10, 0.5, 3, "veg"],
  ["roasted-peanuts", "Roasted Peanuts", "मूंगफली", "Protein", "1 handful", 30, 170, 7.5, 5, 14, 2.5, "veg"],
  ["almonds", "Almonds", "बादाम", "Protein", "10 pieces", 14, 82, 3, 3, 7, 1.7, "veg"],
  ["curd", "Curd (Dahi)", "दही", "Dairy", "1 katori", 100, 60, 3.1, 4.7, 3.3, 0, "veg"],
  ["toned-milk", "Toned Milk", "दूध", "Dairy", "1 glass", 250, 145, 7.5, 12, 7.5, 0, "veg"],
  ["chaas", "Buttermilk (Chaas)", "छाछ", "Dairy", "1 glass", 250, 40, 2, 3, 1.5, 0, "veg"],
  ["sweet-lassi", "Sweet Lassi", "मीठी लस्सी", "Dairy", "1 glass", 250, 190, 6, 32, 4.5, 0, "veg"],

  ["samosa", "Samosa", "समोसा", "Snacks", "1 piece", 100, 260, 4, 30, 14, 2.5, "veg"],
  ["pakora", "Onion Pakora", "प्याज़ पकोड़ा", "Snacks", "4 pieces", 80, 240, 5, 20, 16, 2, "veg"],
  ["pav-bhaji", "Pav Bhaji", "पाव भाजी", "Snacks", "1 plate (2 pav)", 300, 450, 11, 62, 18, 7, "veg"],
  ["vada-pav", "Vada Pav", "वड़ा पाव", "Snacks", "1 piece", 150, 300, 7, 42, 12, 3, "veg"],
  ["pani-puri", "Pani Puri", "पानी पूरी", "Snacks", "6 pieces", 90, 180, 3.5, 28, 6, 2, "veg"],
  ["bhel-puri", "Bhel Puri", "भेल पूरी", "Snacks", "1 plate", 100, 200, 5, 32, 6, 3, "veg"],
  ["instant-noodles", "Instant Noodles", "इंस्टेंट नूडल्स", "Snacks", "1 pack (70 g)", 70, 310, 7, 44, 12, 2, "veg"],
  ["roasted-makhana", "Roasted Makhana", "मखाना", "Snacks", "1 bowl", 30, 110, 3, 20, 1.5, 2, "veg"],

  ["gulab-jamun", "Gulab Jamun", "गुलाब जामुन", "Sweets", "1 piece", 40, 150, 2, 22, 6, 0.3, "veg"],
  ["jalebi", "Jalebi", "जलेबी", "Sweets", "2 pieces", 50, 190, 1, 30, 7.5, 0.2, "veg"],
  ["rasgulla", "Rasgulla", "रसगुल्ला", "Sweets", "1 piece", 50, 105, 2, 22, 1, 0, "veg"],
  ["kheer", "Rice Kheer", "खीर", "Sweets", "1 katori", 150, 220, 6, 32, 7.5, 0.5, "veg"],
  ["besan-ladoo", "Besan Ladoo", "बेसन लड्डू", "Sweets", "1 piece", 40, 190, 3.5, 20, 11, 1, "veg"],

  ["banana", "Banana", "केला", "Fruits", "1 medium", 118, 105, 1.3, 27, 0.4, 3.1, "veg"],
  ["apple", "Apple", "सेब", "Fruits", "1 medium", 180, 95, 0.5, 25, 0.3, 4.4, "veg"],
  ["mango", "Mango", "आम", "Fruits", "1 cup sliced", 165, 99, 1.4, 25, 0.6, 2.6, "veg"],
  ["papaya", "Papaya", "पपीता", "Fruits", "1 cup", 145, 62, 0.7, 16, 0.4, 2.5, "veg"],
  ["guava", "Guava", "अमरूद", "Fruits", "1 medium", 100, 68, 2.6, 14, 1, 5.4, "veg"],

  ["masala-chai", "Masala Chai (milk, sugar)", "मसाला चाय", "Drinks", "1 cup", 150, 80, 2, 12, 2.5, 0, "veg"],
  ["filter-coffee", "Filter Coffee (milk, sugar)", "फ़िल्टर कॉफ़ी", "Drinks", "1 cup", 150, 95, 3, 13, 3.5, 0, "veg"],
  ["coconut-water", "Coconut Water", "नारियल पानी", "Drinks", "1 glass", 250, 48, 1.8, 9, 0.5, 2.6, "veg"],
  ["sugarcane-juice", "Sugarcane Juice", "गन्ने का रस", "Drinks", "1 glass", 250, 180, 0.5, 45, 0.2, 0, "veg"],

  ["cucumber", "Cucumber", "खीरा", "Vegetables & Salad", "1 cup sliced", 120, 20, 0.8, 4.4, 0.1, 0.6, "veg"],
  ["onion", "Onion", "प्याज़", "Vegetables & Salad", "1 medium", 110, 44, 1.2, 10.3, 0.1, 1.9, "veg"],
  ["tomato", "Tomato", "टमाटर", "Vegetables & Salad", "1 medium", 120, 22, 1.1, 4.7, 0.2, 1.4, "veg"],
  ["carrot", "Carrot", "गाजर", "Vegetables & Salad", "1 medium", 70, 29, 0.7, 6.7, 0.2, 2, "veg"],
  ["beetroot", "Beetroot", "चुकंदर", "Vegetables & Salad", "half cup", 80, 35, 1.3, 7.6, 0.1, 2.2, "veg"],
  ["radish", "Radish (Mooli)", "मूली", "Vegetables & Salad", "1 cup sliced", 100, 16, 0.7, 3.4, 0.1, 1.6, "veg"],
  ["cabbage", "Cabbage", "पत्ता गोभी", "Vegetables & Salad", "1 cup shredded", 90, 22, 1.1, 5.2, 0.1, 2.3, "veg"],
  ["kachumber", "Kachumber Salad", "कचूमर सलाद", "Vegetables & Salad", "1 bowl", 150, 38, 1.4, 7.5, 0.3, 2, "veg"],
  ["sweet-corn", "Sweet Corn (Bhutta)", "भुट्टा", "Vegetables & Salad", "1 cob", 100, 96, 3.4, 21, 1.5, 2.4, "veg"],
  ["sweet-potato", "Boiled Sweet Potato", "शकरकंद", "Vegetables & Salad", "1 medium", 130, 112, 2, 26, 0.1, 3.9, "veg"],
  ["palak-sabzi", "Palak (Spinach) Sabzi", "पालक की सब्ज़ी", "Vegetables & Salad", "1 katori", 150, 90, 4, 8, 5, 3.5, "veg"],
  ["lauki-sabzi", "Lauki (Bottle Gourd) Sabzi", "लौकी की सब्ज़ी", "Vegetables & Salad", "1 katori", 150, 80, 1.5, 8, 5, 2.5, "veg"],
  ["karela-sabzi", "Karela (Bitter Gourd) Sabzi", "करेला", "Vegetables & Salad", "1 katori", 100, 90, 2, 8, 6, 3, "veg"],
  ["baingan-bharta", "Baingan Bharta", "बैंगन भर्ता", "Vegetables & Salad", "1 katori", 150, 120, 2.5, 12, 7, 5, "veg"],
  ["sarson-saag", "Sarson ka Saag", "सरसों का साग", "Vegetables & Salad", "1 katori", 150, 150, 4, 9, 11, 4, "veg"],
  ["shukto", "Shukto (Bengali mixed veg)", "शुक्तो", "Vegetables & Salad", "1 katori", 150, 120, 3, 12, 7, 4, "veg"],
  ["aloo-posto", "Aloo Posto", "आलू पोस्तो", "Vegetables & Salad", "1 katori", 150, 220, 4, 24, 12, 3, "veg"],

  ["orange", "Orange", "संतरा", "Fruits", "1 medium", 130, 62, 1.2, 15.4, 0.2, 3.1, "veg"],
  ["mosambi", "Sweet Lime (Mosambi)", "मौसंबी", "Fruits", "1 medium", 150, 65, 1, 15, 0.4, 2, "veg"],
  ["pomegranate", "Pomegranate", "अनार", "Fruits", "half cup seeds", 87, 72, 1.5, 16, 1, 3.5, "veg"],
  ["watermelon", "Watermelon", "तरबूज़", "Fruits", "1 cup", 150, 46, 0.9, 11.5, 0.2, 0.6, "veg"],
  ["grapes", "Grapes", "अंगूर", "Fruits", "1 cup", 150, 104, 1.1, 27, 0.2, 1.4, "veg"],
  ["pineapple", "Pineapple", "अनानास", "Fruits", "1 cup", 165, 82, 0.9, 21.6, 0.2, 2.3, "veg"],
  ["amla", "Amla (Indian Gooseberry)", "आंवला", "Fruits", "2 pieces", 50, 22, 0.4, 5, 0.3, 2.2, "veg"],
  ["chikoo", "Chikoo (Sapota)", "चीकू", "Fruits", "1 medium", 100, 83, 0.4, 20, 1.1, 5.3, "veg"],
  ["jamun", "Jamun", "जामुन", "Fruits", "1 cup", 100, 62, 0.7, 15.6, 0.2, 0.6, "veg"],
  ["pear", "Pear", "नाशपाती", "Fruits", "1 medium", 178, 101, 0.6, 27, 0.2, 5.5, "veg"],
  ["litchi", "Litchi", "लीची", "Fruits", "10 pieces", 100, 66, 0.8, 16.5, 0.4, 1.3, "veg"],
  ["dates", "Dates (Khajur)", "खजूर", "Fruits", "2 pieces", 16, 45, 0.4, 12, 0, 1.3, "veg"],

  ["chai-no-sugar", "Chai without sugar", "बिना चीनी की चाय", "Drinks", "1 cup", 150, 35, 1.5, 3, 1.8, 0, "veg"],
  ["green-tea", "Green Tea", "ग्रीन टी", "Drinks", "1 cup", 240, 1, 0, 0.2, 0, 0, "veg"],
  ["black-coffee", "Black Coffee", "ब्लैक कॉफ़ी", "Drinks", "1 cup", 240, 2, 0.3, 0, 0.1, 0, "veg"],
  ["nimbu-pani", "Nimbu Pani, no sugar", "नींबू पानी", "Drinks", "1 glass", 250, 10, 0.1, 2.5, 0, 0.1, "veg"],
  ["haldi-doodh", "Haldi Doodh (turmeric milk)", "हल्दी दूध", "Drinks", "1 glass", 250, 150, 7.5, 13, 7.5, 0, "veg"],
  ["sattu-drink", "Sattu Drink", "सत्तू शरबत", "Drinks", "1 glass", 250, 110, 6, 18, 1.5, 4, "veg"],
  ["sattu-namkeen", "Namkeen Sattu (salted, lemon, jeera)", "नमकीन सत्तू", "Drinks", "1 glass", 250, 120, 6.5, 19, 1.7, 5, "veg"],
  ["sattu-meetha", "Meetha Sattu with jaggery", "मीठा सत्तू (गुड़)", "Drinks", "1 glass", 265, 175, 6.5, 33, 1.7, 5, "veg"],
  ["sattu-milk", "Sattu with milk", "दूध वाला सत्तू", "Drinks", "1 glass", 240, 260, 13, 34, 7, 5, "veg"],
  ["orange-juice", "Fresh Orange Juice", "संतरे का जूस", "Drinks", "1 glass", 250, 112, 1.7, 26, 0.5, 0.5, "veg"],
  ["soft-drink", "Cola / Soft Drink", "कोल्ड ड्रिंक", "Drinks", "1 can (330 ml)", 330, 140, 0, 35, 0, 0, "veg"],

  ["dalia", "Vegetable Dalia", "दलिया", "Breakfast", "1 bowl", 200, 180, 6, 32, 3, 5, "veg"],
  ["ragi-porridge", "Ragi Porridge", "रागी दलिया", "Breakfast", "1 bowl", 200, 160, 4, 30, 2.5, 3, "veg"],
  ["oats-milk", "Oats with Milk", "ओट्स", "Breakfast", "1 bowl", 200, 200, 8, 30, 5, 4, "veg"],
  ["muri", "Muri (Puffed Rice)", "मुरमुरे", "Snacks", "1 bowl", 30, 120, 2, 26, 0.5, 0.5, "veg"],
  ["roasted-chana", "Roasted Chana", "भुने चने", "Protein", "1 handful", 30, 110, 6, 18, 2, 5, "veg"],
  ["soya-chunks", "Soya Chunks Curry", "सोया चंक्स", "Protein", "1 katori", 150, 140, 15.6, 12, 3, 4, "veg"],
  ["rasam", "Rasam", "रसम", "Dal & Curry", "1 katori", 150, 60, 2, 9, 2, 1.5, "veg"],
  // Fish, meat and seafood
  ["rohu-jhol", "Rohu Fish Curry (Macher Jhol)", "रोहू मछली करी", "Fish & Meat", "1 piece with gravy", 150, 190, 20, 5, 10, 1, "nonveg"],
  ["hilsa", "Hilsa (Ilish) Bhapa", "हिलसा मछली", "Fish & Meat", "1 piece", 100, 280, 20, 3, 21, 0.5, "nonveg"],
  ["pomfret-fry", "Pomfret Fry", "पॉम्फ्रेट फ्राई", "Fish & Meat", "1 piece", 100, 220, 19, 6, 13, 0, "nonveg"],
  ["fish-fry", "Fish Fry", "मछली फ्राई", "Fish & Meat", "1 piece", 80, 180, 16, 5, 11, 0.3, "nonveg"],
  ["small-fish", "Small Fish Curry (Mola, Puti)", "छोटी मछली करी", "Fish & Meat", "1 katori", 100, 150, 16, 4, 8, 0.5, "nonveg"],
  ["prawn-curry", "Prawn Curry", "झींगा करी", "Fish & Meat", "1 katori", 150, 210, 22, 6, 11, 1, "nonveg"],
  ["tandoori-chicken", "Tandoori Chicken", "तंदूरी चिकन", "Fish & Meat", "2 pieces", 150, 260, 34, 4, 12, 0.5, "nonveg"],
  ["chicken-stew", "Chicken Stew with Vegetables", "चिकन स्टू", "Fish & Meat", "1 bowl", 250, 230, 22, 12, 10, 3, "nonveg"],
  ["keema", "Mutton Keema", "मटन कीमा", "Fish & Meat", "1 katori", 150, 320, 24, 6, 22, 2, "nonveg"],
  ["egg-bhurji", "Egg Bhurji", "अंडा भुर्जी", "Fish & Meat", "2 eggs", 120, 200, 13, 4, 15, 1, "egg"],

  // Nuts and seeds
  ["walnuts", "Walnuts", "अखरोट", "Nuts & Seeds", "5 halves", 15, 98, 2.3, 2, 9.8, 1, "veg"],
  ["cashews", "Cashews", "काजू", "Nuts & Seeds", "10 pieces", 15, 83, 2.7, 4.5, 6.6, 0.5, "veg"],
  ["raisins", "Raisins (Kishmish)", "किशमिश", "Nuts & Seeds", "1 tbsp", 15, 45, 0.5, 12, 0, 0.6, "veg"],
  ["flax-seeds", "Flax Seeds (Alsi)", "अलसी", "Nuts & Seeds", "1 tbsp", 10, 53, 1.8, 3, 4.2, 2.7, "veg"],
  ["til-seeds", "Sesame Seeds (Til)", "तिल", "Nuts & Seeds", "1 tbsp", 10, 57, 1.8, 2.3, 5, 1.2, "veg"],

  // More local vegetables, breakfasts and drinks
  ["drumstick-sabzi", "Drumstick (Sajna) Sabzi", "सहजन की सब्ज़ी", "Vegetables & Salad", "1 katori", 150, 110, 5, 10, 6, 4, "veg"],
  ["lal-shak", "Red Amaranth (Lal Saag)", "लाल साग", "Vegetables & Salad", "1 katori", 100, 70, 3, 6, 4, 3, "veg"],
  ["methi-sabzi", "Methi Sabzi", "मेथी की सब्ज़ी", "Vegetables & Salad", "1 katori", 100, 90, 4, 8, 5, 4, "veg"],
  ["pesarattu", "Pesarattu (Moong Dosa)", "पेसरट्टू", "Breakfast", "1 piece", 100, 150, 8, 20, 4, 3, "veg"],
  ["mosambi-juice", "Fresh Mosambi Juice", "मौसमी का जूस", "Drinks", "1 glass", 250, 110, 1.5, 25, 0.5, 0.5, "veg"],
  ["milk-coffee", "Coffee with Milk", "दूध वाली कॉफ़ी", "Drinks", "1 cup", 150, 70, 3, 8, 3, 0, "veg"],
  // Everyday kitchen basics: plain vegetables, fruits, tea, and what goes into tea
  ["potato", "Potato (boiled)", "आलू", "Vegetables & Salad", "1 medium", 150, 130, 2.9, 30, 0.1, 2.6, "veg"],
  ["cauliflower", "Cauliflower", "फूलगोभी", "Vegetables & Salad", "1 cup", 100, 25, 1.9, 4, 0.3, 2, "veg"],
  ["green-peas", "Green Peas", "मटर", "Vegetables & Salad", "½ cup", 80, 65, 4.3, 11.6, 0.3, 4.5, "veg"],
  ["brinjal", "Brinjal (Baingan)", "बैंगन", "Vegetables & Salad", "1 cup", 100, 25, 1, 6, 0.2, 3, "veg"],
  ["pumpkin", "Pumpkin (Kaddu)", "कद्दू", "Vegetables & Salad", "1 cup", 100, 26, 1, 6.5, 0.1, 0.5, "veg"],
  ["french-beans", "French Beans", "बीन्स", "Vegetables & Salad", "1 cup", 100, 31, 1.8, 7, 0.2, 2.7, "veg"],
  ["capsicum", "Capsicum (Shimla Mirch)", "शिमला मिर्च", "Vegetables & Salad", "1 medium", 120, 24, 1, 5.5, 0.2, 2, "veg"],
  ["lemon", "Lemon", "नींबू", "Vegetables & Salad", "1 lemon", 58, 17, 0.6, 3, 0.2, 1.6, "veg"],
  ["jackfruit", "Jackfruit", "कटहल", "Fruits", "1 cup", 165, 157, 2.8, 38, 1, 2.5, "veg"],
  ["muskmelon", "Muskmelon (Kharbuja)", "खरबूजा", "Fruits", "1 cup", 160, 54, 1.3, 13, 0.3, 1.4, "veg"],
  ["custard-apple", "Custard Apple (Sitaphal)", "सीताफल", "Fruits", "1 medium", 100, 94, 2, 24, 0.3, 4.4, "veg"],
  ["coconut", "Fresh Coconut", "नारियल", "Fruits", "1 piece", 40, 140, 1.3, 6, 13, 3.6, "veg"],
  ["black-tea", "Black Tea (Lal Cha), no sugar", "काली चाय", "Drinks", "1 cup", 150, 2, 0, 0.5, 0, 0, "veg"],
  ["lemon-tea", "Lemon Tea, no sugar", "नींबू वाली चाय", "Drinks", "1 cup", 150, 4, 0.1, 1, 0, 0, "veg"],
  ["sugar", "Sugar", "चीनी", "Sweets", "1 tsp", 4, 16, 0, 4, 0, 0, "veg"],
  ["jaggery", "Jaggery (Gur)", "गुड़", "Sweets", "1 tsp", 6, 23, 0, 5.9, 0, 0, "veg"],
  ["mishti-doi", "Mishti Doi", "मिष्टी दोई", "Sweets", "1 katori", 100, 150, 4, 22, 4.5, 0, "veg"],
  ["masoor-dal", "Masoor Dal (Red Lentil)", "मसूर दाल", "Dal & Curry", "1 katori", 150, 150, 9, 20, 4, 4, "veg"],
  ["chana-dal", "Chana Dal", "चना दाल", "Dal & Curry", "1 katori", 150, 165, 9, 22, 4.5, 5, "veg"],
  ["dal-fry", "Dal Fry", "दाल फ्राई", "Dal & Curry", "1 katori", 150, 172, 9, 22, 5.5, 5, "veg"],
  ["urad-dal", "Urad Dal (Biulir Dal)", "उड़द दाल", "Dal & Curry", "1 katori", 150, 165, 9, 21, 5, 5, "veg"],
  ["aloo-fry", "Aloo Fry (Aloo Bhaja)", "आलू फ्राई", "Vegetables & Salad", "1 katori", 100, 190, 2.2, 22, 10.5, 2.2, "veg"],
  ["aloo-sabzi", "Aloo Sabzi (Aloo Tarkari)", "आलू की सब्ज़ी", "Vegetables & Salad", "1 katori", 150, 160, 2.5, 22, 7, 3, "veg"],
  ["dum-aloo", "Dum Aloo", "दम आलू", "Vegetables & Salad", "1 katori", 150, 200, 3, 22, 11, 3, "veg"],
  ["mixed-veg-fry", "Mixed Sabzi Fry (Chorchori)", "मिक्स सब्ज़ी फ्राई", "Vegetables & Salad", "1 katori", 150, 140, 3, 14, 8, 4, "veg"],
  ["begun-bhaja", "Begun Bhaja (Fried Brinjal)", "बैंगन फ्राई", "Vegetables & Salad", "2 slices", 80, 130, 1.2, 7, 11, 2.5, "veg"],
  ["cabbage-sabzi", "Cabbage Sabzi (Bandhakopi)", "पत्ता गोभी की सब्ज़ी", "Vegetables & Salad", "1 katori", 150, 108, 2.5, 11, 6, 3.5, "veg"],
  ["parwal-sabzi", "Parwal (Potol) Sabzi", "परवल की सब्ज़ी", "Vegetables & Salad", "1 katori", 150, 112, 2.2, 10, 7, 4, "veg"],
  ["bhindi-fry", "Bhindi Fry (Dherosh Bhaja)", "भिंडी फ्राई", "Vegetables & Salad", "1 katori", 100, 150, 2.5, 10, 11, 4, "veg"],
  ["gobi-sabzi", "Phool Gobi Sabzi (Cauliflower)", "फूल गोभी की सब्ज़ी", "Vegetables & Salad", "1 katori", 150, 120, 3.5, 11, 7, 4, "veg"],
  ["matar-paneer", "Matar Paneer", "मटर पनीर", "Dal & Curry", "1 katori", 150, 250, 11, 14, 17, 4, "veg"],
  ["veg-pulao", "Veg Pulao", "वेज पुलाव", "Rice", "1 plate", 200, 262, 5.5, 42, 8, 3, "veg"],
  ["brown-bread", "Brown Bread", "ब्राउन ब्रेड", "Breads", "2 slices", 60, 148, 5.5, 27, 2, 3.5, "veg"],
  ["raita", "Cucumber Raita", "खीरे का रायता", "Dairy", "1 katori", 100, 59, 3, 5, 3, 0.5, "veg"],
  ["papad", "Roasted Papad", "भुना पापड़", "Snacks", "1 piece", 12, 43, 3, 7, 0.3, 1.5, "veg"],
  ["ginger-tea", "Ginger Tea (Adrak Chai, milk, sugar)", "अदरक वाली चाय", "Drinks", "1 cup", 150, 70, 2, 10, 2.3, 0, "veg"],
  ["chicken-kosha", "Chicken Kosha (dry curry)", "चिकन कोषा", "Fish & Meat", "1 katori", 150, 280, 24, 6, 18, 1, "nonveg"],
];

export const FOODS: Food[] = rows.map(
  ([slug, name, hindi, category, serving, grams, kcal, protein, carbs, fat, fiber, diet]) => ({
    slug, name, hindi, category, serving, grams, kcal, protein, carbs, fat, fiber, diet, verified: slug in VERIFIED,
    ...(BENGALI[slug] ? { bengali: BENGALI[slug] } : {}),
    ...(MICROS[slug] ? { micros: MICROS[slug] } : {}),
  }),
);

export const FOOD_CATEGORIES = [...new Set(FOODS.map((f) => f.category))];

export function getFood(slug: string): Food | undefined {
  return FOODS.find((f) => f.slug === slug);
}

export function per100g(f: Food) {
  const k = 100 / f.grams;
  const r = (n: number) => Math.round(n * k * 10) / 10;
  return { kcal: Math.round(f.kcal * k), protein: r(f.protein), carbs: r(f.carbs), fat: r(f.fat), fiber: r(f.fiber) };
}
