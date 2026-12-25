// When fruits and vegetables are in season across India (months 1-12), for "in season now"
// suggestions. Anything not listed is easy to find all year (potato, onion, banana, papaya…).
// Peaks vary a few weeks by region; these are the common market months.
const W = [11, 12, 1, 2]; // winter
const S = [3, 4, 5, 6]; // summer
const M = [7, 8, 9, 10]; // monsoon and after

export const SEASON: Record<string, number[]> = {
  // Winter vegetables and fruit
  cauliflower: [10, ...W, 3], cabbage: [10, ...W, 3], carrot: [...W, 3], "green-peas": W, radish: [...W, 3], beetroot: [...W, 3],
  "methi-sabzi": [10, ...W, 3], "sarson-saag": W, "palak-sabzi": [10, ...W, 3], "sweet-potato": [10, ...W],
  orange: W, guava: [8, 9, 10, ...W], amla: [10, ...W], "custard-apple": [8, 9, 10, 11], apple: [8, 9, 10, 11, 12], pear: [7, 8, 9, 10],
  grapes: [1, 2, 3, 4], chikoo: [11, 12, 1, 2, 3], strawberry: [12, 1, 2, 3], "french-beans": [10, ...W],
  // Summer
  mango: [4, 5, 6, 7], watermelon: S, muskmelon: S, litchi: [5, 6], jackfruit: [4, 5, 6, 7], "lauki-sabzi": [3, 4, 5, 6, 7, 8, 9],
  "karela-sabzi": [3, 4, 5, 6, 7, 8, 9], "bhindi-masala": [3, 4, 5, 6, 7, 8, 9, 10], cucumber: [3, 4, 5, 6, 7, 8, 9], "drumstick-sabzi": [2, 3, 4, 5],
  "sattu-drink": S, "sattu-namkeen": S, "coconut-water": [3, 4, 5, 6, 7, 8, 9, 10], "sugarcane-juice": S, chaas: [...S, 7, 8, 9], pineapple: [5, 6, 7, 8, 9],
  // Monsoon
  jamun: [6, 7], "sweet-corn": M, pomegranate: [8, 9, 10, 11, 12, 1, 2], hilsa: [6, 7, 8, 9],
};

export const inSeason = (slug: string, month: number) => !SEASON[slug] || SEASON[slug].includes(month);
/** In its peak months (only for foods that have a season). */
export const peakNow = (slug: string, month: number) => !!SEASON[slug]?.includes(month);

export const seasonName = (month: number) => (W.includes(month) ? "Winter" : S.includes(month) ? "Summer" : "Monsoon");
