// A person's health file: emergency details (blood group, allergies, contacts…), a history of
// diagnoses, check-ups, tests and visits, and home readings (BP, sugar, pulse…).
// Stored on the profile (`member.medical`) so it travels with the family sync. History entries and
// readings carry their own `at` stamp and merge one by one, so two phones never drop each other's.
import { CONDITIONS, ageOf, newId, type FamilyState, type Member } from "./family";

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type Contact = { name: string; relation?: string; phone: string };

export type EntryKind = "diagnosis" | "checkup" | "test" | "visit" | "vaccine" | "surgery";
export const ENTRY_KINDS: Record<EntryKind, { label: string; emoji: string }> = {
  diagnosis: { label: "Diagnosis", emoji: "🩺" },
  checkup: { label: "Check-up", emoji: "✅" },
  test: { label: "Test result", emoji: "🧪" },
  visit: { label: "Doctor visit", emoji: "👩‍⚕️" },
  vaccine: { label: "Vaccine", emoji: "💉" },
  surgery: { label: "Surgery or procedure", emoji: "🏥" },
};

export type HealthEntry = {
  id: string;
  kind: EntryKind;
  date: string; // YYYY-MM-DD
  title: string;
  /** The routine check-up this answers (see lib/checkups.ts). */
  checkup?: string;
  result?: string;
  doctor?: string;
  notes?: string;
  /** Diagnoses: still being treated, or over. */
  status?: "active" | "resolved";
  /** Photos or PDFs of the report (see lib/healthFiles.ts). */
  files?: FileRef[];
  at: string; // last change, ISO
  gone?: boolean; // deleted
};

/** A report photo or PDF: the bytes live on the phone and in the family's cloud (app/api/files). */
export type FileRef = { id: string; name: string; mime: string; size: number; at: string; cloud?: boolean };
export const FILE_ID = /^f[a-z0-9]{6,24}$/;
const MIMES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export function cleanFiles(v: unknown): FileRef[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = v
    .filter((f) => f && typeof f.id === "string" && FILE_ID.test(f.id) && MIMES.includes(f.mime) && typeof f.size === "number")
    .slice(0, 10)
    .map((f) => ({ id: f.id, name: String(f.name ?? "").slice(0, 80), mime: f.mime, size: f.size, at: String(f.at ?? ""), ...(f.cloud ? { cloud: true } : {}) }));
  return out.length ? out : undefined;
}

export type ReadingKind = "bp" | "sugar" | "pulse" | "spo2" | "temp" | "waist";
export type Reading = {
  id: string;
  kind: ReadingKind;
  date: string;
  time?: string;
  a: number; // systolic, sugar mg/dL, pulse bpm, SpO2 %, temperature °F, waist cm
  b?: number; // diastolic
  tag?: "fasting" | "after" | "random";
  at: string;
  gone?: boolean;
};

export type CardField = "age" | "blood" | "allergies" | "conditions" | "meds" | "contacts" | "doctor" | "hospital" | "donor" | "notes";
export const CARD_FIELDS: Record<CardField, string> = {
  age: "Age and sex",
  blood: "Blood group",
  allergies: "Allergies",
  conditions: "Health conditions",
  meds: "Current medicines",
  contacts: "Emergency contacts",
  doctor: "Doctor",
  hospital: "Preferred hospital",
  donor: "Organ donor",
  notes: "Other notes",
};

export type Lifestyle = {
  smoke?: "never" | "quit" | "yes";
  alcohol?: "never" | "sometimes" | "often";
  /** Close family (parents, brothers, sisters) with these. */
  family?: ("diabetes" | "heart" | "bp" | "cancer" | "thyroid")[];
};

export type Medical = {
  blood?: BloodGroup;
  allergies?: string;
  /** Conditions beyond the profile's pick list (asthma, epilepsy, kidney…). */
  otherConditions?: string;
  contacts?: Contact[];
  doctor?: { name: string; phone?: string };
  hospital?: string;
  organDonor?: boolean;
  bloodDonor?: boolean;
  /** Pacemaker, implants, lenses, "speaks only Bengali"… */
  notes?: string;
  /** Fields left off the emergency card. */
  hide?: CardField[];
  lifestyle?: Lifestyle;
  updatedAt?: string;
  entries?: HealthEntry[];
  readings?: Reading[];
};

export const MAX_CONTACTS = 3;
export const MAX_ENTRIES = 300;
export const MAX_READINGS = 600;

const text = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
const isoDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Keeps +, digits, spaces and dashes; needs 6 to 15 digits. */
export function cleanPhone(v: unknown): string {
  const s = text(v, 24).replace(/[^\d+\s-]/g, "");
  const digits = s.replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 15 ? s.trim() : "";
}

/** The emergency details typed by the user, trimmed and checked. Keeps entries and readings. */
export function cleanMedical(x: Partial<Medical>, now = new Date().toISOString()): Medical {
  const out: Medical = { ...x };
  out.blood = BLOOD_GROUPS.includes(x.blood as BloodGroup) ? x.blood : undefined;
  for (const k of ["allergies", "otherConditions", "notes", "hospital"] as const) out[k] = text(x[k], k === "notes" ? 200 : 120) || undefined;
  out.contacts = (x.contacts ?? [])
    .map((c) => ({ name: text(c?.name, 40), relation: text(c?.relation, 20) || undefined, phone: cleanPhone(c?.phone) }))
    .filter((c) => c.name && c.phone)
    .slice(0, MAX_CONTACTS);
  const dn = text(x.doctor?.name, 50);
  out.doctor = dn ? { name: dn, phone: cleanPhone(x.doctor?.phone) || undefined } : undefined;
  out.organDonor = x.organDonor ? true : undefined;
  out.bloodDonor = x.bloodDonor ? true : undefined;
  out.hide = (x.hide ?? []).filter((f) => f in CARD_FIELDS);
  out.updatedAt = now;
  for (const k of Object.keys(out) as (keyof Medical)[]) if (out[k] === undefined || (Array.isArray(out[k]) && !(out[k] as unknown[]).length && k !== "entries" && k !== "readings")) delete out[k];
  return out;
}

export function cleanEntry(x: Partial<HealthEntry>, now = new Date().toISOString()): HealthEntry | null {
  const title = text(x.title, 80);
  if (!title || !isoDate(x.date) || !x.kind || !(x.kind in ENTRY_KINDS)) return null;
  const e: HealthEntry = { id: x.id || newId(), kind: x.kind, date: x.date, title, at: now };
  const r = text(x.result, 80);
  if (r) e.result = r;
  const d = text(x.doctor, 60);
  if (d) e.doctor = d;
  const n = text(x.notes, 300);
  if (n) e.notes = n;
  if (x.checkup) e.checkup = text(x.checkup, 30);
  if (x.kind === "diagnosis") e.status = x.status === "resolved" ? "resolved" : "active";
  const files = cleanFiles(x.files);
  if (files) e.files = files;
  return e;
}

const RANGE: Record<ReadingKind, [number, number]> = { bp: [50, 260], sugar: [20, 700], pulse: [25, 250], spo2: [50, 100], temp: [90, 110], waist: [30, 200] };
export function cleanReading(x: Partial<Reading>, now = new Date().toISOString()): Reading | null {
  if (!x.kind || !(x.kind in RANGE) || !isoDate(x.date)) return null;
  const [lo, hi] = RANGE[x.kind];
  const a = Number(x.a);
  if (!Number.isFinite(a) || a < lo || a > hi) return null;
  const r: Reading = { id: x.id || newId(), kind: x.kind, date: x.date, a: Math.round(a * 10) / 10, at: now };
  if (x.kind === "bp") {
    const b = Number(x.b);
    if (!Number.isFinite(b) || b < 30 || b > 160 || b >= a) return null;
    r.b = Math.round(b);
  }
  if (x.kind === "sugar") r.tag = x.tag === "fasting" || x.tag === "after" ? x.tag : "random";
  if (typeof x.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)) r.time = x.time;
  return r;
}

/** Live (not deleted) entries, newest first. */
export const liveHistory = (m: Member) => (m.medical?.entries ?? []).filter((e) => !e.gone).sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
export const liveReadings = (m: Member, kind?: ReadingKind) =>
  (m.medical?.readings ?? []).filter((r) => !r.gone && (!kind || r.kind === kind)).sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? "").localeCompare(a.time ?? "") || b.at.localeCompare(a.at));

/** Replaces one profile's health file through a function. */
export function withMedical(s: FamilyState, mid: string, f: (md: Medical) => Medical): FamilyState {
  return { ...s, members: s.members.map((m) => (m.id === mid ? { ...m, medical: f(m.medical ?? {}) } : m)) };
}

function upsert<T extends { id: string; at: string }>(list: T[] | undefined, item: T, max: number): T[] {
  const rest = (list ?? []).filter((x) => x.id !== item.id);
  const all = [...rest, item];
  // Over the cap, the oldest deletions go first, then the oldest items.
  all.sort((a, b) => Number(!!(a as { gone?: boolean }).gone) - Number(!!(b as { gone?: boolean }).gone) || b.at.localeCompare(a.at));
  return all.slice(0, max);
}
export const saveEntry = (s: FamilyState, mid: string, e: HealthEntry) => withMedical(s, mid, (md) => ({ ...md, entries: upsert(md.entries, e, MAX_ENTRIES) }));
export const saveReading = (s: FamilyState, mid: string, r: Reading) => withMedical(s, mid, (md) => ({ ...md, readings: upsert(md.readings, r, MAX_READINGS) }));
export const dropEntry = (s: FamilyState, mid: string, id: string, now = new Date().toISOString()) =>
  withMedical(s, mid, (md) => ({ ...md, entries: (md.entries ?? []).map((e) => (e.id === id ? { id, kind: e.kind, date: e.date, title: "", at: now, gone: true } : e)) }));
export const dropReading = (s: FamilyState, mid: string, id: string, now = new Date().toISOString()) =>
  withMedical(s, mid, (md) => ({ ...md, readings: (md.readings ?? []).map((r) => (r.id === id ? { id, kind: r.kind, date: r.date, a: 0, at: now, gone: true } : r)) }));

function unionById<T extends { id: string; at: string }>(a: T[] | undefined, b: T[] | undefined): T[] | undefined {
  if (!a?.length) return b;
  if (!b?.length) return a;
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) {
    const y = m.get(x.id);
    if (!y || x.at > y.at) m.set(x.id, x);
  }
  return [...m.values()];
}

/** Sync: the newer phone's emergency details; history and readings from both, one item at a time. */
export function mergeMedical(chosen: Medical | undefined, other: Medical | undefined): Medical | undefined {
  if (!other) return chosen;
  if (!chosen) return other;
  const base = (other.updatedAt ?? "") > (chosen.updatedAt ?? "") ? { ...chosen, ...pickDetails(other) } : chosen;
  const entries = unionById(chosen.entries, other.entries);
  const readings = unionById(chosen.readings, other.readings);
  return { ...base, ...(entries ? { entries } : {}), ...(readings ? { readings } : {}) };
}
function pickDetails(md: Medical): Medical {
  const { entries: _e, readings: _r, ...rest } = md;
  // Details missing on the newer side were cleared there.
  const cleared: Medical = { blood: undefined, allergies: undefined, otherConditions: undefined, contacts: undefined, doctor: undefined, hospital: undefined, organDonor: undefined, bloodDonor: undefined, notes: undefined, hide: undefined, lifestyle: undefined };
  return { ...cleared, ...rest };
}

/** Conditions for the card: the profile's pick list, active diagnoses and anything typed. */
export function conditionList(m: Member): string[] {
  const out = m.conditions.map((c) => CONDITIONS[c]);
  for (const e of liveHistory(m)) if (e.kind === "diagnosis" && e.status !== "resolved" && !out.some((x) => x.toLowerCase() === e.title.toLowerCase())) out.push(e.title);
  if (m.medical?.otherConditions) out.push(m.medical.otherConditions);
  return out;
}

export type CardFact = { key: CardField; label: string; value: string; phone?: string };

/** What the emergency card shows, in order, leaving out empty and hidden fields. Labels are English
 *  and get translated by the caller; values are the person's own words. */
export function cardFacts(m: Member, today: string, tr: (s: string, v?: Record<string, string | number>) => string = (s) => s): CardFact[] {
  const md = m.medical ?? {};
  const hide = new Set(md.hide ?? []);
  const out: CardFact[] = [];
  const add = (key: CardField, value: string | undefined, phone?: string, label = CARD_FIELDS[key]) => {
    if (value && !hide.has(key)) out.push({ key, label: tr(label), value, ...(phone ? { phone } : {}) });
  };
  add("blood", md.blood);
  add("age", tr("{n} yrs", { n: ageOf(m, today) }) + (m.sex ? ` · ${tr(m.sex === "male" ? "Male" : "Female")}` : ""), undefined, "Age");
  add("allergies", md.allergies);
  add("conditions", conditionList(m).map((c) => tr(c)).join(", "));
  add("meds", (m.meds ?? []).map((x) => (x.dose ? `${x.name} ${x.dose}` : x.name)).join(", "));
  if (!hide.has("contacts")) for (const c of md.contacts ?? []) out.push({ key: "contacts", label: c.relation ? `${tr("Call")} ${c.name} (${c.relation})` : `${tr("Call")} ${c.name}`, value: c.phone, phone: c.phone });
  if (md.doctor) add("doctor", md.doctor.phone ? `${md.doctor.name}, ${md.doctor.phone}` : md.doctor.name, md.doctor.phone);
  add("hospital", md.hospital);
  add("donor", md.organDonor ? tr("Pledged organ donor") : undefined, undefined, "Organ donor");
  add("notes", md.notes);
  return out;
}

/** Plain text of the card, for WhatsApp, SMS and the QR code (readable by any phone camera). */
export function cardText(m: Member, facts: CardFact[], tr: (s: string, v?: Record<string, string | number>) => string = (s) => s): string {
  const lines = [`🆘 ${tr("EMERGENCY INFO")}: ${m.name}`];
  for (const f of facts) lines.push(f.key === "contacts" ? `📞 ${f.label}: ${f.value}` : `${f.label}: ${f.value}`);
  lines.push(tr("Shared from Fitly. Not a medical record; confirm with a doctor."));
  return lines.join("\n");
}

/** How complete the emergency details are, for the profile nudge. */
export function emergencyGaps(m: Member): string[] {
  const md = m.medical ?? {};
  const gaps: string[] = [];
  if (!md.blood) gaps.push("Blood group");
  if (!md.contacts?.length) gaps.push("Emergency contacts");
  if (md.allergies === undefined) gaps.push("Allergies");
  return gaps;
}
