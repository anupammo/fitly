"use client";
// Blood donation: register as a donor, ask for blood for a patient, and answer requests from your
// city. Phone numbers are only shared between a requester and the donors who offer to help.
// Organ donation: pledge through the national registry (NOTTO); Fitly only shows the pledge.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ageOf, currentWeight, isPregnant, localIso, mainMember } from "@/lib/family";
import { BLOOD_GROUPS, withMedical, type BloodGroup } from "@/lib/medical";
import { CITY_SUGGESTIONS, donorEligibility, gapDays } from "@/lib/donate";
import { useSync } from "@/lib/sync";
import { fx, haptic, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { locale, t as tr, useLang } from "@/lib/i18n";
import { GoogleButton } from "./AccountApp";

type Helper = { name: string; group: string; phone: string; at: string };
type MyReq = { id: string; patient: string; group: string; units: number; city: string; hospital: string; note: string | null; neededBy: string; status: string; donorsNear: number; helpers: Helper[] };
type Near = { id: string; patient: string; group: string; units: number; city: string; hospital: string; phone: string; note: string | null; neededBy: string; helped: boolean };
type Donor = { name: string; group: BloodGroup; city: string; phone: string; available: boolean; lastDonated: string | null };
type Data = { donor: Donor | null; myRequests: MyReq[]; nearby: Near[]; donors: number; today: string };

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" });

async function call(body: object): Promise<{ ok?: boolean; error?: string; notified?: number }> {
  const r = await fetch("/api/donate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json().catch(() => ({ error: tr("Could not reach Fitly. Check your internet.") }));
}

export default function DonateApp() {
  useLang();
  const sync = useSync();
  const ready = useHydrated();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/donate", { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      setData(await r.json());
      setErr(null);
    } catch {
      setErr(tr("Could not reach Fitly. Check your internet."));
    }
  }, []);
  const signedIn = sync.phase === "synced" || sync.phase === "syncing" || (sync.phase === "error" && !!sync.user);
  useEffect(() => {
    if (signedIn) void load();
  }, [signedIn, load]);
  if (!ready) return null;

  return (
    <div className="donate">
      <header>
        <p className="eyebrow">{tr("Help each other")}</p>
        <h1>🩸 {tr("Blood and organ donation")}</h1>
        <p className="muted">{tr("One donation can save up to 3 lives. Find donors in your city when someone needs blood, and be there when others do.")}</p>
      </header>
      {!signedIn ? (
        <section className="card health-sec">
          <p>{tr("Sign in so donors and families can reach each other safely. Your phone number is only shared with the people you choose to help, or who offer to help you.")}</p>
          {sync.phase !== "unavailable" && sync.phase !== "loading" && <GoogleButton next="/donate" />}
        </section>
      ) : !data ? (
        <p className="muted">{err ?? tr("Loading…")}</p>
      ) : (
        <>
          <NeedBlood data={data} reload={load} />
          <BeDonor data={data} reload={load} />
        </>
      )}
      <Organs />
      <section className="card health-sec donate-safety">
        <h2 className="card-title">🛡️ {tr("Stay safe")}</h2>
        <ul>
          <li>{tr("Blood is never sold. Never pay a donor or anyone who promises blood for money.")}</li>
          <li>{tr("Donate only at a licensed blood bank or hospital, never at home.")}</li>
          <li>{tr("Check stock at government blood banks on e-RaktKosh, or call 104.")}</li>
          <li>{tr("Report a request that looks fake. After 3 reports it is hidden.")}</li>
        </ul>
        <a className="link-button" href="https://eraktkosh.mohfw.gov.in/BLDAHIMS/bloodbank/stockAvailability.cnt" target="_blank" rel="noopener noreferrer">
          {tr("Find blood bank stock (e-RaktKosh)")} ↗
        </a>
      </section>
    </div>
  );
}

function NeedBlood({ data, reload }: { data: Data; reload: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const active = data.myRequests.filter((r) => r.status === "open");
  return (
    <section className="card health-sec" id="need" aria-labelledby="need-title">
      <div className="health-sec-head">
        <h2 id="need-title" className="card-title">
          🆘 {tr("Need blood?")}
        </h2>
        {!open && (
          <button type="button" className="btn small-btn" onClick={() => setOpen(true)}>
            + {tr("Ask for blood")}
          </button>
        )}
      </div>
      {open && <RequestForm today={data.today} onDone={async () => { setOpen(false); await reload(); }} />}
      {!active.length && !open && <p className="muted">{tr("Post the patient's blood group, hospital and your phone. Registered donors in your city who can give that blood group see it right away.")}</p>}
      {active.map((r) => (
        <div key={r.id} className="blood-req mine">
          <div className="blood-req-head">
            <span className="blood-badge">{r.group}</span>
            <div>
              <b>
                {tr("{n} units for {name}", { n: r.units, name: r.patient })}
              </b>
              <small className="muted">
                {r.hospital}, {r.city} · {tr("by {date}", { date: day(r.neededBy) })}
              </small>
            </div>
          </div>
          <p className="small">{r.helpers.length ? tr("{n} donors offered to help. Call them:", { n: r.helpers.length }) : tr("{n} suitable donors registered in {city}. You'll be notified when someone offers to help.", { n: r.donorsNear, city: r.city })}</p>
          {r.helpers.length > 0 && (
            <ul className="helper-list">
              {r.helpers.map((h, i) => (
                <li key={i}>
                  <span className="blood-badge small">{h.group}</span> <b>{h.name}</b>
                  <a className="btn small-btn" href={tel(h.phone)}>
                    📞 {h.phone}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="link-button"
            onClick={async () => {
              if (!window.confirm(tr("Close this request? Donors will stop seeing it."))) return;
              await call({ action: "close", id: r.id });
              await reload();
            }}
          >
            {tr("Got the blood? Close request")}
          </button>
        </div>
      ))}
    </section>
  );
}

function RequestForm({ today, onDone }: { today: string; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ patient: "", group: "" as BloodGroup | "", units: "1", hospital: "", city: "", phone: "", note: "", neededBy: today });
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const max = (() => {
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  })();
  const ok = f.group && f.hospital.trim() && f.city.trim().length > 1 && f.phone.replace(/\D/g, "").length >= 6 && agree;
  const submit = async () => {
    setBusy(true);
    const r = await call({ action: "request", ...f, units: Number(f.units) });
    setBusy(false);
    if (r.error) return setMsg(r.error);
    haptic(12);
    fx({ kind: "toast", text: r.notified ? tr("Request posted. {n} donors were notified.", { n: r.notified }) : tr("Request posted. Donors in your city can see it now.") });
    await onDone();
  };
  return (
    <form
      className="entry-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) void submit();
      }}
    >
      <div className="field">
        <span className="label">{tr("Patient's blood group")}</span>
        <div className="chips">
          {BLOOD_GROUPS.map((g) => (
            <button type="button" key={g} aria-pressed={f.group === g} onClick={() => set("group", g)}>
              {g}
            </button>
          ))}
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="br-p">{tr("Patient's first name")}</label>
          <input id="br-p" value={f.patient} onChange={(e) => set("patient", e.target.value)} placeholder={tr("Optional")} />
        </div>
        <div className="field">
          <label htmlFor="br-u">{tr("Units needed")}</label>
          <input id="br-u" type="number" min={1} max={10} inputMode="numeric" value={f.units} onChange={(e) => set("units", e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="br-h">{tr("Hospital")}</label>
        <input id="br-h" value={f.hospital} onChange={(e) => set("hospital", e.target.value)} placeholder={tr("e.g. SSKM Hospital, Bhowanipore")} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="br-c">{tr("City")}</label>
          <input id="br-c" list="cities" value={f.city} onChange={(e) => set("city", e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="br-d">{tr("Needed by")}</label>
          <input id="br-d" type="date" min={today} max={max} value={f.neededBy} onChange={(e) => set("neededBy", e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="br-ph">{tr("Your phone, for donors to call")}</label>
        <input id="br-ph" type="tel" inputMode="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" />
      </div>
      <div className="field">
        <label htmlFor="br-n">{tr("Note (optional)")}</label>
        <input id="br-n" value={f.note} onChange={(e) => set("note", e.target.value)} placeholder={tr("e.g. Surgery on Friday, ask for Dr. Sen's ward")} />
      </div>
      <label className="check-row">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>{tr("Show my phone number to registered donors in this city who can give this blood group.")}</span>
      </label>
      {msg && <p className="error">{msg}</p>}
      <div className="ice-actions">
        <button type="submit" className="btn" disabled={!ok || busy}>
          🩸 {tr("Post request")}
        </button>
      </div>
      <CityList />
    </form>
  );
}

const CityList = () => (
  <datalist id="cities">
    {CITY_SUGGESTIONS.map((c) => (
      <option key={c} value={c} />
    ))}
  </datalist>
);

function BeDonor({ data, reload }: { data: Data; reload: () => Promise<void> }) {
  const s = useFamily();
  const m = mainMember(s);
  const today = localIso();
  const [edit, setEdit] = useState(false);
  const d = data.donor;
  const elig = m
    ? donorEligibility({ age: ageOf(m, today), weightKg: currentWeight(s, m), sex: m.sex, lastDonated: d?.lastDonated, pregnant: isPregnant(m) }, today)
    : null;
  return (
    <section className="card health-sec" id="donor" aria-labelledby="donor-title">
      <h2 id="donor-title" className="card-title">
        💪 {tr("Be a blood donor")}
      </h2>
      {d && !edit ? (
        <div className="donor-card">
          <span className="blood-badge">{d.group}</span>
          <div>
            <b>{d.available ? tr("You're a registered donor in {city}", { city: d.city }) : tr("You're paused as a donor")}</b>
            <small className="muted">{d.lastDonated ? tr("Last donated {date}", { date: day(d.lastDonated) }) : tr("No donation recorded yet")}</small>
            {elig && !elig.ok && elig.nextDate && <small>{tr("You can donate again from {date}.", { date: day(elig.nextDate) })}</small>}
          </div>
          <div className="ice-actions">
            <button type="button" className="btn btn-ghost small-btn" onClick={() => setEdit(true)}>
              {tr("Edit")}
            </button>
            <button
              type="button"
              className="btn btn-ghost small-btn"
              onClick={async () => {
                await call({ action: "register", ...d, available: !d.available, gapDays: gapDays(m?.sex) });
                await reload();
              }}
            >
              {d.available ? tr("Pause") : tr("Resume")}
            </button>
            <button
              type="button"
              className="btn btn-ghost small-btn"
              onClick={async () => {
                await call({ action: "register", ...d, lastDonated: today, gapDays: gapDays(m?.sex) });
                fx({ kind: "toast", text: tr("Thank you for donating! 🩸 Drink extra water today.") });
                await reload();
              }}
            >
              🩸 {tr("I donated today")}
            </button>
          </div>
        </div>
      ) : (
        <DonorForm data={data} onDone={async () => { setEdit(false); await reload(); }} elig={elig} />
      )}
      {d?.available && <Nearby list={data.nearby} reload={reload} />}
      <p className="muted small">{tr("{n} donors registered on Fitly so far.", { n: data.donors })}</p>
    </section>
  );
}

function DonorForm({ data, onDone, elig }: { data: Data; onDone: () => Promise<void>; elig: ReturnType<typeof donorEligibility> | null }) {
  const s = useFamily();
  const m = mainMember(s);
  const d = data.donor;
  const [f, setF] = useState({ name: d?.name ?? m?.name.split(" ")[0] ?? "", group: (d?.group ?? m?.medical?.blood ?? "") as BloodGroup | "", city: d?.city ?? "", phone: d?.phone ?? "", lastDonated: d?.lastDonated ?? "" });
  const [agree, setAgree] = useState(!!d);
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const ok = f.name.trim() && f.group && f.city.trim().length > 1 && f.phone.replace(/\D/g, "").length >= 6 && agree;
  const save = async () => {
    const r = await call({ action: "register", ...f, lastDonated: f.lastDonated || null, available: d?.available ?? true, gapDays: gapDays(m?.sex) });
    if (r.error) return setMsg(r.error);
    if (m && f.group) updateFamily((st) => withMedical(st, m.id, (md) => ({ ...md, blood: md.blood ?? (f.group as BloodGroup), bloodDonor: true, updatedAt: new Date().toISOString() })));
    fx({ kind: "toast", text: tr("You're registered as a blood donor. Thank you! 🩸") });
    await onDone();
  };
  return (
    <form
      className="entry-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) void save();
      }}
    >
      {elig && !elig.ok && (
        <div className="notice">
          {elig.reasons.map((r) => (
            <p key={r}>{tr(r)}</p>
          ))}
          <p className="small">{tr("You can still register; you'll be asked only when you can donate.")}</p>
        </div>
      )}
      <div className="field">
        <span className="label">{tr("Your blood group")}</span>
        <div className="chips">
          {BLOOD_GROUPS.map((g) => (
            <button type="button" key={g} aria-pressed={f.group === g} onClick={() => set("group", g)}>
              {g}
            </button>
          ))}
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="dn-n">{tr("First name")}</label>
          <input id="dn-n" value={f.name} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="dn-c">{tr("City")}</label>
          <input id="dn-c" list="cities" value={f.city} onChange={(e) => set("city", e.target.value)} />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="dn-ph">{tr("Phone")}</label>
          <input id="dn-ph" type="tel" inputMode="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" />
        </div>
        <div className="field">
          <label htmlFor="dn-ld">{tr("Last donated (if ever)")}</label>
          <input id="dn-ld" type="date" max={localIso()} value={f.lastDonated} onChange={(e) => set("lastDonated", e.target.value)} />
        </div>
      </div>
      <label className="check-row">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>{tr("I agree that my first name, blood group and phone go to a requester only when I tap \"I can donate\".")}</span>
      </label>
      {msg && <p className="error">{msg}</p>}
      <div className="ice-actions">
        <button type="submit" className="btn" disabled={!ok}>
          ✅ {d ? tr("Save") : tr("Register as donor")}
        </button>
        {d && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              if (!window.confirm(tr("Remove yourself from the donor list?"))) return;
              await call({ action: "unregister" });
              if (m) updateFamily((st) => withMedical(st, m.id, (md) => ({ ...md, bloodDonor: undefined, updatedAt: new Date().toISOString() })));
              await onDone();
            }}
          >
            {tr("Remove me")}
          </button>
        )}
      </div>
      <CityList />
    </form>
  );
}

function Nearby({ list, reload }: { list: Near[]; reload: () => Promise<void> }) {
  if (!list.length) return <p className="muted small">{tr("No open requests for your blood group in your city right now. We'll notify you when there is one.")}</p>;
  return (
    <div className="nearby">
      <h3>{tr("Requests near you")}</h3>
      {list.map((r) => (
        <div key={r.id} className="blood-req">
          <div className="blood-req-head">
            <span className="blood-badge">{r.group}</span>
            <div>
              <b>{tr("{n} units for {name}", { n: r.units, name: r.patient })}</b>
              <small className="muted">
                {r.hospital}, {r.city} · {tr("by {date}", { date: day(r.neededBy) })}
              </small>
              {r.note && <small>{r.note}</small>}
            </div>
          </div>
          <div className="ice-actions">
            {r.helped ? (
              <>
                <a className="btn small-btn" href={tel(r.phone)}>
                  📞 {tr("Call {phone}", { phone: r.phone })}
                </a>
                <button type="button" className="btn btn-ghost small-btn" onClick={async () => { await call({ action: "unhelp", id: r.id }); await reload(); }}>
                  {tr("I can't anymore")}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn small-btn"
                onClick={async () => {
                  const x = await call({ action: "help", id: r.id });
                  if (x.error) return fx({ kind: "toast", text: x.error });
                  haptic(15);
                  fx({ kind: "toast", text: tr("Thank you! The family has your number. Call them to plan the donation.") });
                  await reload();
                }}
              >
                🙋 {tr("I can donate")}
              </button>
            )}
            <button
              type="button"
              className="link-button danger"
              onClick={async () => {
                if (!window.confirm(tr("Report this request as fake or asking for money?"))) return;
                await call({ action: "report", id: r.id });
                await reload();
              }}
            >
              {tr("Report")}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Organs() {
  const s = useFamily();
  const m = mainMember(s);
  const pledged = !!m?.medical?.organDonor;
  return (
    <section className="card health-sec" id="organs" aria-labelledby="org-title">
      <h2 id="org-title" className="card-title">
        🫀 {tr("Organ donation")}
      </h2>
      <p>{tr("One donor can save up to 8 lives. In India, organs are given only through hospitals and the national network (NOTTO), never person to person.")}</p>
      <ol className="small">
        <li>{tr("Pledge online at NOTTO (it takes 5 minutes with Aadhaar).")}</li>
        <li>{tr("Tell your family: they are asked for consent at the time.")}</li>
        <li>{tr("Mark the pledge on your emergency card in Fitly.")}</li>
      </ol>
      <div className="ice-actions">
        <a className="btn" href="https://notto.abdm.gov.in/" target="_blank" rel="noopener noreferrer">
          {tr("Pledge at NOTTO")} ↗
        </a>
        {m && (
          <Link className="btn btn-ghost" href={`/health?m=${m.id}&edit=1#emergency`}>
            {pledged ? `✅ ${tr("Pledge on your card")}` : tr("Add to emergency card")}
          </Link>
        )}
      </div>
    </section>
  );
}
