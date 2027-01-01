// Children's vaccines: India's Universal Immunisation Programme (UIP, free at government centres)
// plus vaccines the Indian Academy of Pediatrics (IAP) commonly recommends (usually paid, optional).
// Given doses are kept as health-history entries of kind "vaccine" with checkup "v:<id>".
import { addDays } from "./calculators";
import { liveHistory } from "./medical";
import type { Member } from "./family";

export type Vaccine = {
  id: string;
  name: string;
  /** Due at this age, in days from birth. */
  at: number;
  /** Who gives it: free in the government programme, or recommended by paediatricians. */
  plan: "uip" | "iap";
  /** What it protects against. */
  for: string;
  sex?: "female";
};

const W = 7;
const M = 30.44;
const Y = 365.25;
const d = (n: number) => Math.round(n);

export const VACCINES: Vaccine[] = [
  { id: "bcg", name: "BCG", at: 0, plan: "uip", for: "TB" },
  { id: "opv0", name: "OPV 0 (polio drops)", at: 0, plan: "uip", for: "Polio" },
  { id: "hepb0", name: "Hepatitis B birth dose", at: 0, plan: "uip", for: "Hepatitis B" },
  { id: "penta1", name: "Pentavalent 1", at: 6 * W, plan: "uip", for: "Diphtheria, whooping cough, tetanus, hepatitis B, Hib" },
  { id: "opv1", name: "OPV 1", at: 6 * W, plan: "uip", for: "Polio" },
  { id: "ipv1", name: "fIPV 1 (polio injection)", at: 6 * W, plan: "uip", for: "Polio" },
  { id: "rota1", name: "Rotavirus 1", at: 6 * W, plan: "uip", for: "Severe diarrhoea" },
  { id: "pcv1", name: "PCV 1", at: 6 * W, plan: "uip", for: "Pneumonia, meningitis" },
  { id: "penta2", name: "Pentavalent 2", at: 10 * W, plan: "uip", for: "Diphtheria, whooping cough, tetanus, hepatitis B, Hib" },
  { id: "opv2", name: "OPV 2", at: 10 * W, plan: "uip", for: "Polio" },
  { id: "rota2", name: "Rotavirus 2", at: 10 * W, plan: "uip", for: "Severe diarrhoea" },
  { id: "penta3", name: "Pentavalent 3", at: 14 * W, plan: "uip", for: "Diphtheria, whooping cough, tetanus, hepatitis B, Hib" },
  { id: "opv3", name: "OPV 3", at: 14 * W, plan: "uip", for: "Polio" },
  { id: "ipv2", name: "fIPV 2", at: 14 * W, plan: "uip", for: "Polio" },
  { id: "rota3", name: "Rotavirus 3", at: 14 * W, plan: "uip", for: "Severe diarrhoea" },
  { id: "pcv2", name: "PCV 2", at: 14 * W, plan: "uip", for: "Pneumonia, meningitis" },
  { id: "flu1", name: "Flu vaccine (first year: 2 doses)", at: d(6 * M), plan: "iap", for: "Influenza" },
  { id: "mr1", name: "MR 1 (measles, rubella)", at: d(9 * M), plan: "uip", for: "Measles, rubella" },
  { id: "ipv3", name: "fIPV 3", at: d(9 * M), plan: "uip", for: "Polio" },
  { id: "pcvb", name: "PCV booster", at: d(9 * M), plan: "uip", for: "Pneumonia, meningitis" },
  { id: "vita1", name: "Vitamin A (1st dose)", at: d(9 * M), plan: "uip", for: "Night blindness, infections" },
  { id: "tcv", name: "Typhoid conjugate", at: d(9 * M), plan: "iap", for: "Typhoid" },
  { id: "hepa", name: "Hepatitis A", at: d(12 * M), plan: "iap", for: "Hepatitis A (jaundice)" },
  { id: "varicella1", name: "Chickenpox 1", at: d(15 * M), plan: "iap", for: "Chickenpox" },
  { id: "mr2", name: "MR 2", at: d(16 * M), plan: "uip", for: "Measles, rubella" },
  { id: "dptb1", name: "DPT booster 1", at: d(16 * M), plan: "uip", for: "Diphtheria, whooping cough, tetanus" },
  { id: "opvb", name: "OPV booster", at: d(16 * M), plan: "uip", for: "Polio" },
  { id: "varicella2", name: "Chickenpox 2", at: d(18 * M), plan: "iap", for: "Chickenpox" },
  { id: "dptb2", name: "DPT booster 2", at: d(5 * Y), plan: "uip", for: "Diphtheria, whooping cough, tetanus" },
  { id: "hpv1", name: "HPV 1", at: d(9 * Y), plan: "iap", for: "Cervical cancer", sex: "female" },
  { id: "hpv2", name: "HPV 2 (6 months after the first)", at: d(9.5 * Y), plan: "iap", for: "Cervical cancer", sex: "female" },
  { id: "td10", name: "Td at 10 years", at: d(10 * Y), plan: "uip", for: "Tetanus, diphtheria" },
  { id: "td16", name: "Td at 16 years", at: d(16 * Y), plan: "uip", for: "Tetanus, diphtheria" },
];

export type VaxState = "done" | "overdue" | "due" | "soon" | "later";
export type VaxItem = { v: Vaccine; due: string; state: VaxState; given?: string };

/** Up to 18: the schedule is shown; older people see past doses only. */
export const VAX_MAX_AGE = 18;

/** The schedule for a child, from the full date of birth; null without one. */
export function vaccinePlan(m: Member, today: string): VaxItem[] | null {
  if (!m.birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(m.birthDate)) return null;
  const given = new Map(liveHistory(m).filter((e) => e.kind === "vaccine" && e.checkup?.startsWith("v:")).map((e) => [e.checkup!.slice(2), e.date]));
  return VACCINES.filter((v) => !v.sex || v.sex === m.sex).map((v) => {
    const due = addDays(m.birthDate!, v.at);
    const late = addDays(due, v.at < 4 * 7 ? 14 : 28);
    const g = given.get(v.id);
    const state: VaxState = g ? "done" : today > late ? "overdue" : today >= due ? "due" : due <= addDays(today, 30) ? "soon" : "later";
    return { v, due, state, ...(g ? { given: g } : {}) };
  });
}

/** Vaccines due now or overdue, for nudges. */
export const vaccinesDue = (m: Member, today: string) => (vaccinePlan(m, today) ?? []).filter((x) => x.state === "due" || x.state === "overdue");
