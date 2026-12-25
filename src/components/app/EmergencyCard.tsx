"use client";
// Emergency card: the few facts a stranger, paramedic or doctor needs in the first minutes.
// Shown on the health file, shared as a picture (lock screen), text (WhatsApp, SMS) or printed as
// a wallet card. Only the fields the person ticks are on it. The QR code holds the text itself,
// so it works without the internet and nothing is uploaded.
import { useEffect, useState } from "react";
import type { Member } from "@/lib/family";
import { localIso } from "@/lib/family";
import {
  BLOOD_GROUPS, CARD_FIELDS, MAX_CONTACTS, cardFacts, cardText, cleanMedical, conditionList, withMedical,
  type BloodGroup, type CardField, type Contact, type Medical,
} from "@/lib/medical";
import { emergencyImage } from "@/lib/emergencyImage";
import { fx, haptic, updateFamily } from "@/lib/useFamily";
import { locale, t as tr, useLang } from "@/lib/i18n";

export default function EmergencyCard({ member, edit, onEdit }: { member: Member; edit: boolean | null; onEdit: (v: boolean) => void }) {
  useLang();
  const md = member.medical ?? {};
  const empty = !md.blood && !md.contacts?.length && !md.allergies;
  // Open for editing until the first save; afterwards only when asked.
  const editing = edit ?? empty;
  const setEditing = onEdit;
  const [qr, setQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const today = localIso();
  const facts = cardFacts(member, today, tr);
  const text = cardText(member, facts, tr);

  useEffect(() => {
    let live = true;
    void import("qrcode").then((q) => q.toDataURL(text, { margin: 1, width: 360, errorCorrectionLevel: "L" })).then((u) => live && setQr(u)).catch(() => live && setQr(null));
    return () => {
      live = false;
    };
  }, [text]);

  const picture = async () => {
    const updated = md.updatedAt ? tr("Updated {date}", { date: new Date(md.updatedAt).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" }) }) : "";
    return emergencyImage(member, facts, text, { title: tr("EMERGENCY INFO"), scan: tr("Scan with any phone camera to read this card"), updated });
  };
  const fileName = `fitly-emergency-${member.name.replace(/[^\p{L}\d]+/gu, "-").toLowerCase()}.png`;

  const sharePicture = async () => {
    setBusy(true);
    try {
      const blob = await picture();
      if (!blob) return;
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: tr("{name}'s emergency card", { name: member.name }) }).catch(() => {});
      } else download(blob);
    } finally {
      setBusy(false);
    }
  };
  const savePicture = async () => {
    setBusy(true);
    try {
      const blob = await picture();
      if (blob) download(blob);
      fx({ kind: "toast", text: tr("Saved. Set it as your lock-screen wallpaper so anyone can see it without unlocking.") });
    } finally {
      setBusy(false);
    }
  };
  const download = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  const shareText = async () => {
    if (navigator.share) {
      await navigator.share({ text }).catch(() => {});
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const copy = async () => {
    await navigator.clipboard?.writeText(text).catch(() => {});
    fx({ kind: "toast", text: tr("Copied") });
  };

  return (
    <section className="ice" id="emergency" aria-labelledby="ice-title">
      <div className="ice-card" data-print>
        <div className="ice-band">
          <h2 id="ice-title">✚ {tr("Emergency card")}</h2>
          {md.blood && !md.hide?.includes("blood") && (
            <span className="ice-blood" aria-label={tr("Blood group {g}", { g: md.blood })}>
              <small>{tr("Blood")}</small>
              {md.blood}
            </span>
          )}
        </div>
        <div className="ice-body">
          <p className="ice-name">{member.name}</p>
          {facts.length <= 1 ? (
            <p className="muted">{tr("Add a blood group, allergies and who to call. It takes a minute and can save time in an emergency.")}</p>
          ) : (
            <dl className="ice-facts">
              {facts
                .filter((f) => f.key !== "blood")
                .map((f, i) => (
                  <div key={`${f.key}-${i}`} className={`ice-fact ice-${f.key}`}>
                    <dt>{f.label}</dt>
                    <dd>{f.phone ? <a href={`tel:${f.phone.replace(/[^\d+]/g, "")}`}>{f.value}</a> : f.value}</dd>
                  </div>
                ))}
            </dl>
          )}
          {qr && facts.length > 1 && (
            <div className="ice-qr">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={tr("QR code with this card's text")} width={120} height={120} />
              <small className="muted">{tr("Scan with any phone camera to read this card")}</small>
            </div>
          )}
        </div>
      </div>

      {facts.length > 1 && !editing && (
        <div className="ice-actions">
          <button type="button" className="btn" disabled={busy} onClick={sharePicture}>
            📤 {tr("Share card")}
          </button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={savePicture}>
            📱 {tr("Lock-screen image")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={shareText}>
            💬 {tr("Send as text")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={copy}>
            📋 {tr("Copy")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => {
              document.body.classList.add("print-ice");
              window.addEventListener("afterprint", () => document.body.classList.remove("print-ice"), { once: true });
              window.print();
            }}>
            🖨️ {tr("Print wallet card")}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
            ✏️ {tr("Edit")}
          </button>
        </div>
      )}
      {editing && <EmergencyForm member={member} onDone={() => setEditing(false)} />}
      <p className="muted small">{tr("Kept on this phone and in your family's sync only. Nothing is public. The card shows only the fields you tick.")}</p>
    </section>
  );
}

const blankContact = (): Contact => ({ name: "", relation: "", phone: "" });

function EmergencyForm({ member, onDone }: { member: Member; onDone: () => void }) {
  const md = member.medical ?? {};
  const [f, setF] = useState<Medical>(() => ({ ...md, contacts: md.contacts?.length ? md.contacts : [blankContact()] }));
  const [noAllergy, setNoAllergy] = useState(md.allergies === "None known");
  const set = <K extends keyof Medical>(k: K, v: Medical[K]) => setF((x) => ({ ...x, [k]: v }));
  const contacts = f.contacts ?? [];
  const setContact = (i: number, k: keyof Contact, v: string) => set("contacts", contacts.map((c, j) => (j === i ? { ...c, [k]: v } : c)));
  const hidden = new Set(f.hide ?? []);
  const toggleHide = (k: CardField) => set("hide", hidden.has(k) ? [...hidden].filter((x) => x !== k) : [...hidden, k]);
  const badPhone = contacts.some((c) => c.phone && c.phone.replace(/\D/g, "").length < 6);

  const save = () => {
    const clean = cleanMedical({ ...f, allergies: noAllergy ? "None known" : f.allergies });
    haptic(10);
    updateFamily((s) => withMedical(s, member.id, (old) => ({ ...clean, entries: old.entries, readings: old.readings })));
    fx({ kind: "toast", text: tr("Emergency card saved ✅") });
    onDone();
  };

  return (
    <form
      className="card ice-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="field">
        <span className="label">{tr("Blood group")}</span>
        <div className="chips" role="group" aria-label={tr("Blood group")}>
          {BLOOD_GROUPS.map((g) => (
            <button type="button" key={g} aria-pressed={f.blood === g} onClick={() => set("blood", f.blood === g ? undefined : (g as BloodGroup))}>
              {g}
            </button>
          ))}
        </div>
        <small className="muted">{tr("Not sure? It's on old blood test reports, or ask for an ABO test at any lab.")}</small>
      </div>

      <div className="field">
        <label htmlFor="ice-allergy">{tr("Allergies (medicines, food, insects)")}</label>
        <input id="ice-allergy" value={noAllergy ? "" : f.allergies ?? ""} disabled={noAllergy} placeholder={tr("e.g. Penicillin, peanuts")} onChange={(e) => set("allergies", e.target.value)} />
        <label className="check-row">
          <input type="checkbox" checked={noAllergy} onChange={(e) => setNoAllergy(e.target.checked)} /> {tr("No known allergies")}
        </label>
      </div>

      <div className="field">
        <label htmlFor="ice-cond">{tr("Other conditions")}</label>
        <input id="ice-cond" value={f.otherConditions ?? ""} placeholder={tr("e.g. Asthma, epilepsy, kidney disease")} onChange={(e) => set("otherConditions", e.target.value)} />
        {conditionList({ ...member, medical: { ...md, otherConditions: undefined } }).length > 0 && (
          <small className="muted">{tr("Already on the card: {list}", { list: conditionList({ ...member, medical: { ...md, otherConditions: undefined } }).map((c) => tr(c)).join(", ") })}</small>
        )}
      </div>

      <fieldset className="field ice-contacts">
        <legend className="label">{tr("Who to call")}</legend>
        {contacts.map((c, i) => (
          <div key={i} className="ice-contact">
            <input aria-label={tr("Name")} placeholder={tr("Name")} value={c.name} onChange={(e) => setContact(i, "name", e.target.value)} />
            <input aria-label={tr("Relation")} placeholder={tr("Relation, e.g. Wife")} value={c.relation ?? ""} onChange={(e) => setContact(i, "relation", e.target.value)} />
            <input aria-label={tr("Phone")} type="tel" inputMode="tel" placeholder="+91 98765 43210" value={c.phone} onChange={(e) => setContact(i, "phone", e.target.value)} />
            {contacts.length > 1 && (
              <button type="button" className="link-button danger" onClick={() => set("contacts", contacts.filter((_, j) => j !== i))}>
                {tr("Remove")}
              </button>
            )}
          </div>
        ))}
        {contacts.length < MAX_CONTACTS && (
          <button type="button" className="link-button" onClick={() => set("contacts", [...contacts, blankContact()])}>
            + {tr("Add another contact")}
          </button>
        )}
        {badPhone && <small className="error">{tr("Check the phone number: it needs at least 6 digits.")}</small>}
      </fieldset>

      <div className="field-row">
        <div className="field">
          <label htmlFor="ice-doc">{tr("Family doctor")}</label>
          <input id="ice-doc" value={f.doctor?.name ?? ""} placeholder={tr("Dr. name")} onChange={(e) => set("doctor", { ...f.doctor, name: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="ice-docph">{tr("Doctor's phone")}</label>
          <input id="ice-docph" type="tel" inputMode="tel" value={f.doctor?.phone ?? ""} onChange={(e) => set("doctor", { name: f.doctor?.name ?? "", phone: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ice-hosp">{tr("Preferred hospital")}</label>
        <input id="ice-hosp" value={f.hospital ?? ""} placeholder={tr("e.g. AMRI Hospital, Salt Lake")} onChange={(e) => set("hospital", e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="ice-notes">{tr("Anything else a doctor should know")}</label>
        <input id="ice-notes" value={f.notes ?? ""} placeholder={tr("e.g. Pacemaker, contact lenses, speaks only Bengali")} onChange={(e) => set("notes", e.target.value)} />
      </div>
      <label className="check-row">
        <input type="checkbox" checked={!!f.organDonor} onChange={(e) => set("organDonor", e.target.checked)} /> {tr("I have pledged to donate my organs")}
      </label>
      <p className="muted small">
        {tr("To pledge, register with the national organ donation network (NOTTO) and tell your family.")}{" "}
        <a href="https://notto.abdm.gov.in/" target="_blank" rel="noopener noreferrer">
          notto.abdm.gov.in
        </a>
      </p>

      <fieldset className="field">
        <legend className="label">{tr("Show on the card")}</legend>
        <div className="chips">
          {(Object.keys(CARD_FIELDS) as CardField[]).map((k) => (
            <button type="button" key={k} role="checkbox" aria-checked={!hidden.has(k)} onClick={() => toggleHide(k)}>
              {tr(CARD_FIELDS[k])}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="ice-actions">
        <button type="submit" className="btn" disabled={badPhone}>
          ✅ {tr("Save card")}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>
          {tr("Cancel")}
        </button>
      </div>
    </form>
  );
}
