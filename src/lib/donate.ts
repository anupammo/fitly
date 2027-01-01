// Blood donation: who can give to whom, city matching, donor eligibility and input checks, shared by
// the /donate page and its API. Rules follow India's National Blood Transfusion Council guidelines
// for whole blood: age 18 to 65, at least 45 kg, 90 days between donations (men) or 120 (women).
import { BLOOD_GROUPS, cleanPhone, type BloodGroup } from "./medical";

/** For each patient's group, the donor groups whose red cells are safe. */
export const CAN_RECEIVE_FROM: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-"],
  "O+": ["O+", "O-"],
  "A-": ["A-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "AB-": ["AB-", "A-", "B-", "O-"],
  "AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"],
};

/** Patients' groups a donor can give to. */
export const canGiveTo = (donor: BloodGroup) => BLOOD_GROUPS.filter((p) => CAN_RECEIVE_FROM[p].includes(donor));

const ALIASES: Record<string, string> = {
  calcutta: "kolkata", bangalore: "bengaluru", bombay: "mumbai", madras: "chennai", gurgaon: "gurugram", "new delhi": "delhi",
  poona: "pune", baroda: "vadodara", trivandrum: "thiruvananthapuram", cochin: "kochi", mysore: "mysuru", benares: "varanasi",
  banaras: "varanasi", allahabad: "prayagraj", vizag: "visakhapatnam", pondicherry: "puducherry", howrah: "howrah",
};
export const CITY_SUGGESTIONS = [
  "Kolkata", "Howrah", "Delhi", "Mumbai", "Bengaluru", "Chennai", "Hyderabad", "Pune", "Ahmedabad", "Jaipur", "Lucknow", "Patna",
  "Bhubaneswar", "Guwahati", "Siliguri", "Durgapur", "Asansol", "Ranchi", "Noida", "Gurugram", "Chandigarh", "Indore", "Bhopal",
  "Nagpur", "Surat", "Kochi", "Coimbatore", "Visakhapatnam", "Varanasi", "Kanpur",
];

/** Lower case, single spaces, common old names mapped to the current ones. */
export function normCity(v: unknown): string {
  const s = typeof v === "string" ? v.toLowerCase().replace(/[^\p{L}\s-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40) : "";
  return ALIASES[s] ?? s;
}
export const cityLabel = (c: string) => c.replace(/(^|\s|-)\p{L}/gu, (x) => x.toUpperCase());

export const isGroup = (v: unknown): v is BloodGroup => BLOOD_GROUPS.includes(v as BloodGroup);

export type Eligibility = { ok: boolean; reasons: string[]; nextDate?: string };

/** Whether a person may donate whole blood today. */
export function donorEligibility(p: { age: number; weightKg: number; sex?: string; lastDonated?: string | null; pregnant?: boolean }, today: string): Eligibility {
  const reasons: string[] = [];
  if (p.age < 18) reasons.push("Donors must be 18 or older.");
  if (p.age > 65) reasons.push("Donors must be 65 or younger.");
  if (p.weightKg < 45) reasons.push("Donors must weigh at least 45 kg.");
  if (p.pregnant) reasons.push("Not during pregnancy or for 6 months after delivery.");
  let nextDate: string | undefined;
  if (p.lastDonated) {
    const gap = gapDays(p.sex);
    const d = new Date(`${p.lastDonated}T12:00:00`);
    d.setDate(d.getDate() + gap);
    const next = d.toISOString().slice(0, 10);
    if (next > today) {
      nextDate = next;
      reasons.push(p.sex === "female" ? "Women wait 4 months (120 days) between donations." : "Men wait 3 months (90 days) between donations.");
    }
  }
  return { ok: !reasons.length, reasons, nextDate };
}
export const gapDays = (sex?: string) => (sex === "female" ? 120 : 90);

export type DonorInput = { name: string; group: BloodGroup; city: string; phone: string; available: boolean; lastDonated: string | null; gapDays: number };
export function cleanDonor(x: Record<string, unknown>, today: string): DonorInput | null {
  const name = typeof x.name === "string" ? x.name.replace(/\s+/g, " ").trim().split(" ")[0].slice(0, 30) : "";
  const city = normCity(x.city);
  const phone = cleanPhone(x.phone);
  if (!name || !isGroup(x.group) || city.length < 2 || !phone) return null;
  const ld = typeof x.lastDonated === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.lastDonated) && x.lastDonated <= today ? x.lastDonated : null;
  return { name, group: x.group, city, phone, available: x.available !== false, lastDonated: ld, gapDays: x.gapDays === 120 ? 120 : 90 };
}

export type RequestInput = { patient: string; group: BloodGroup; units: number; city: string; hospital: string; phone: string; note: string; neededBy: string };
export function cleanRequest(x: Record<string, unknown>, today: string): RequestInput | null {
  const t = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
  const patient = t(x.patient, 30) || "Patient";
  const hospital = t(x.hospital, 80);
  const city = normCity(x.city);
  const phone = cleanPhone(x.phone);
  const units = Math.round(Number(x.units));
  const neededBy = typeof x.neededBy === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.neededBy) ? x.neededBy : "";
  const max = new Date(`${today}T12:00:00`);
  max.setDate(max.getDate() + 14);
  if (!isGroup(x.group) || !hospital || city.length < 2 || !phone || !(units >= 1 && units <= 10) || !neededBy || neededBy < today || neededBy > max.toISOString().slice(0, 10)) return null;
  // No links or money talk in notes: the commonest scams ask for payment.
  const note = t(String(x.note ?? "").replace(/https?:\/\/\S+/gi, ""), 200);
  return { patient, group: x.group, units, city, hospital, phone, note, neededBy };
}
