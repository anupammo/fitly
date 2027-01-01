import { describe, expect, it } from "vitest";
import { parseVoiceLog } from "./voiceLog";

const f = (text: string) => {
  const r = parseVoiceLog(text);
  return { ...Object.fromEntries(r.foods.map((x) => [x.slug, x.qty])), water: r.water };
};

describe("voice log parser", () => {
  it("reads Hinglish", () => {
    expect(f("do roti aur dal khayi")).toEqual({ roti: 2, "dal-tadka": 1, water: 0 });
    expect(f("ek katori chawal, dedh katori dahi")).toEqual({ "white-rice": 1, curd: 1.5, water: 0 });
  });
  it("reads Hindi script", () => {
    expect(f("तीन रोटियां और दो गिलास पानी")).toEqual({ roti: 3, water: 2 });
  });
  it("reads Bengali", () => {
    expect(f("আমি দুটো রুটি আর ভাত খেয়েছি")).toEqual({ roti: 2, "white-rice": 1, water: 0 });
    expect(f("এক গ্লাস জল আর মাছের ঝোল")).toEqual({ "fish-curry": 1, water: 1 });
  });
  it("reads English with numbers and litres", () => {
    expect(f("2 eggs, a banana and 1 litre of water")).toEqual({ "boiled-egg": 2, banana: 1, water: 4 });
    expect(f("500ml water")).toEqual({ water: 2 });
  });
  it("prefers the longer dish name", () => {
    expect(f("pani puri and coconut water")).toEqual({ "pani-puri": 1, "coconut-water": 1, water: 0 });
    expect(f("egg curry with rice")).toEqual({ "egg-curry": 1, "white-rice": 1, water: 0 });
  });
  it("ignores sentences with no food", () => {
    expect(f("hello how are you")).toEqual({ water: 0 });
  });
});

describe("Bengali digits with classifiers", () => {
  it("reads ২টো রুটি", () => {
    expect(parseVoiceLog("২টো রুটি").foods).toEqual([{ slug: "roti", qty: 2 }]);
  });
});
