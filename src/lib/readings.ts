// What a home reading means, using common adult reference ranges. A guide for when to see a
// doctor, not a diagnosis: one high reading is not a disease, a pattern is worth a visit.
import type { Member } from "./family";
import type { Reading, ReadingKind } from "./medical";

export type Tone = "good" | "warn" | "bad";
export type Verdict = { tone: Tone; label: string; advice?: string };

export const READING_KINDS: Record<ReadingKind, { label: string; emoji: string; unit: string }> = {
  bp: { label: "Blood pressure", emoji: "🩺", unit: "mmHg" },
  sugar: { label: "Blood sugar", emoji: "🩸", unit: "mg/dL" },
  pulse: { label: "Pulse", emoji: "💓", unit: "bpm" },
  spo2: { label: "Oxygen (SpO2)", emoji: "🫁", unit: "%" },
  temp: { label: "Temperature", emoji: "🌡️", unit: "°F" },
  waist: { label: "Waist", emoji: "📏", unit: "cm" },
};

export const readingValue = (r: Reading) => (r.kind === "bp" ? `${r.a}/${r.b}` : `${r.a}`);

export function judge(r: Reading, m: Member): Verdict {
  switch (r.kind) {
    case "bp": {
      const s = r.a, d = r.b ?? 0;
      if (s >= 180 || d >= 120) return { tone: "bad", label: "Very high", advice: "Sit quietly for 5 minutes and measure again. If it stays this high, or with chest pain, breathlessness, weakness or a bad headache, go to a hospital now." };
      if (s >= 140 || d >= 90) return { tone: "bad", label: "High", advice: "Several readings this high mean high blood pressure. See a doctor." };
      if (s >= 130 || d >= 80) return { tone: "warn", label: "Raised", advice: "Cut salt, walk daily and check again this week." };
      if (s < 90 || d < 60) return { tone: "warn", label: "Low", advice: "Drink water and sit down. If you feel faint, see a doctor." };
      return { tone: "good", label: "Normal" };
    }
    case "sugar": {
      const v = r.a;
      if (v < 70) return { tone: "bad", label: "Low", advice: "Have sugar, juice or glucose now and check again in 15 minutes." };
      if (r.tag === "fasting") {
        if (v >= 126) return { tone: "bad", label: "High", advice: "Fasting sugar of 126 or more twice suggests diabetes. See a doctor." };
        if (v >= 100) return { tone: "warn", label: "Pre-diabetes range", advice: "Walk after meals, cut sweets and refined flour, and recheck in 3 months." };
        return { tone: "good", label: "Normal" };
      }
      if (v >= 300) return { tone: "bad", label: "Very high", advice: "See a doctor today, especially with thirst, vomiting or drowsiness." };
      if (v >= 200) return { tone: "bad", label: "High", advice: "This is high. See a doctor for a proper test." };
      if (r.tag === "after" && v >= 140) return { tone: "warn", label: "Raised", advice: "Two hours after a meal it should be under 140." };
      return { tone: "good", label: "Normal" };
    }
    case "pulse":
      if (r.a > 120 || r.a < 45) return { tone: "bad", label: r.a > 120 ? "Very fast" : "Very slow", advice: "At rest this needs a doctor's check, sooner with dizziness or chest pain." };
      if (r.a > 100 || r.a < 55) return { tone: "warn", label: r.a > 100 ? "Fast" : "Slow", advice: "Rest 5 minutes and measure again." };
      return { tone: "good", label: "Normal" };
    case "spo2":
      if (r.a < 92) return { tone: "bad", label: "Low", advice: "Oxygen below 92% needs a doctor now." };
      if (r.a < 95) return { tone: "warn", label: "A little low", advice: "Measure again with warm hands, sitting still. If it stays low, see a doctor." };
      return { tone: "good", label: "Normal" };
    case "temp":
      if (r.a >= 103) return { tone: "bad", label: "High fever", advice: "See a doctor today. Paracetamol, fluids and rest meanwhile." };
      if (r.a >= 100.4) return { tone: "warn", label: "Fever", advice: "Rest and drink fluids. See a doctor if it lasts more than 2 days." };
      if (r.a < 95) return { tone: "bad", label: "Too cold", advice: "Warm up and see a doctor." };
      return { tone: "good", label: "Normal" };
    case "waist": {
      // South Asian cut-offs.
      const lim = m.sex === "female" ? 80 : 90;
      if (r.a >= lim + 10) return { tone: "bad", label: "High belly fat", advice: "A large waist raises the risk of diabetes and heart disease more than weight alone." };
      if (r.a >= lim) return { tone: "warn", label: "Above the healthy limit", advice: `For Indians, aim for under ${lim} cm.` };
      return { tone: "good", label: "Healthy" };
    }
  }
}
