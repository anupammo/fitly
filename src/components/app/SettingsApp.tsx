"use client";
// One place for everything about you: profile, language, verified contact numbers,
// where everyone in the family lives, social profiles, and your data.
import { useEffect, useState } from "react";
import Link from "next/link";
import { LANGS, setLang, t as tr, useLang, type Lang } from "@/lib/i18n";
import { fx, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { localIso, mainMember, type Member, type Region } from "@/lib/family";
import { regionLabel } from "@/lib/regions";
import { useSync } from "@/lib/sync";
import { DIAL_CODES, maskPhone, SOCIALS, type SettingsView, type SocialNetwork } from "@/lib/settings";
import { checkCode, forgetSettings, getSettings, saveSettings, sendCode } from "@/lib/userSettings";
import { GoogleButton } from "./AccountApp";
import Avatar from "./Avatar";
import RegionCard from "./RegionCard";
import LocationForm from "./LocationForm";

const splitPhone = (e164: string | null): { dial: string; local: string } => {
  if (!e164) return { dial: "+91", local: "" };
  const d = [...DIAL_CODES].sort((a, b) => b.code.length - a.code.length).find((c) => e164.startsWith(c.code));
  return d ? { dial: d.code, local: e164.slice(d.code.length) } : { dial: "+91", local: e164.replace(/^\+/, "") };
};

function Status({ ok }: { ok: boolean }) {
  return <span className={`verify-pill ${ok ? "ok" : "todo"}`}>{ok ? `✓ ${tr("Verified")}` : tr("Not verified")}</span>;
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="settings-section card" id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      {intro && <p className="muted small">{intro}</p>}
      {children}
    </section>
  );
}

// ---------- Language ----------
function LanguagePicker({ signedIn }: { signedIn: boolean }) {
  const lang = useLang();
  const pick = (l: Lang) => {
    setLang(l);
    if (signedIn) void saveSettings({ lang: l });
  };
  return (
    <div className="segmented lang-seg" role="radiogroup" aria-label={tr("Language")}>
      {(Object.keys(LANGS) as Lang[]).map((l) => (
        <button key={l} type="button" role="radio" aria-checked={lang === l} className={lang === l ? "on" : ""} lang={LANGS[l].tag} onClick={() => pick(l)}>
          {LANGS[l].label}
        </button>
      ))}
    </div>
  );
}

// ---------- One phone number with its verification ----------
function NumberField({
  kind, value, verified, available, onSave,
}: { kind: "sms" | "whatsapp"; value: string | null; verified: boolean; available: boolean; onSave: (dial: string, local: string) => Promise<string | null> }) {
  const start = splitPhone(value);
  const [dial, setDial] = useState(start.dial);
  const [local, setLocal] = useState(start.local);
  const [editing, setEditing] = useState(!value);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const label = kind === "sms" ? tr("Mobile number") : tr("WhatsApp number");
  const id = `num-${kind}`;

  const save = async () => {
    setBusy(true);
    setMsg(null);
    const err = await onSave(dial, local);
    setBusy(false);
    if (err) return setMsg({ text: tr(err), bad: true });
    setEditing(false);
    setCodeSent(false);
  };

  const send = async () => {
    setBusy(true);
    setMsg(null);
    const r = await sendCode(kind);
    setBusy(false);
    if (!r.ok) return setMsg({ text: tr(r.error), bad: true });
    setCodeSent(true);
    setMsg({ text: tr(kind === "sms" ? "We sent a code by SMS. It's valid for 10 minutes." : "We sent a code on WhatsApp. It's valid for 10 minutes.") });
  };

  const check = async () => {
    setBusy(true);
    const r = await checkCode(kind, code);
    setBusy(false);
    if (!r.ok) return setMsg({ text: tr(r.error), bad: true });
    setCodeSent(false);
    setCode("");
    setMsg({ text: tr("Number verified.") });
    fx({ kind: "xp", amount: 20, label: tr("Number verified") });
    await onSave(dial, local); // reload the saved view
  };

  if (editing)
    return (
      <div className="num-field">
        <label htmlFor={id}>
          <span className="small">{label}</span>
        </label>
        <div className="num-row">
          <select aria-label={tr("Country code")} value={dial} onChange={(e) => setDial(e.target.value)}>
            {DIAL_CODES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} {tr(c.name)}
              </option>
            ))}
          </select>
          <input id={id} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" value={local} maxLength={16} onChange={(e) => setLocal(e.target.value)} />
        </div>
        {msg && <p className={msg.bad ? "form-error" : "notice"} role={msg.bad ? "alert" : "status"}>{msg.text}</p>}
        <div className="row-gap">
          <button type="button" className="btn btn-sm" disabled={busy || local.replace(/\D/g, "").length < 6} onClick={save}>
            {busy ? tr("Saving…") : tr("Save number")}
          </button>
          {value && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => (setEditing(false), setMsg(null))}>
              {tr("Cancel")}
            </button>
          )}
        </div>
      </div>
    );

  return (
    <div className="num-field">
      <div className="num-show">
        <span>
          <span className="small muted">{label}</span>
          <b>{maskPhone(value)}</b>
        </span>
        <Status ok={verified} />
      </div>
      {!verified &&
        (available ? (
          codeSent ? (
            <div className="num-row">
              <input
                aria-label={tr("Code")}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                maxLength={10}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
              <button type="button" className="btn btn-sm" disabled={busy || code.length < 4} onClick={check}>
                {tr("Verify")}
              </button>
            </div>
          ) : (
            <button type="button" className={`btn btn-sm${kind === "whatsapp" ? " btn-whatsapp" : ""}`} disabled={busy} onClick={send}>
              {busy ? tr("Sending…") : tr(kind === "sms" ? "Send code by SMS" : "Send code on WhatsApp")}
            </button>
          )
        ) : (
          <p className="muted small">{tr("Number checks by code are being set up. Your number is saved and you can verify it soon.")}</p>
        ))}
      {codeSent && (
        <button type="button" className="link-button small" disabled={busy} onClick={send}>
          {tr("Send a new code")}
        </button>
      )}
      {msg && <p className={msg.bad ? "form-error" : "notice"} role={msg.bad ? "alert" : "status"}>{msg.text}</p>}
      <button type="button" className="link-button small" onClick={() => (setEditing(true), setMsg(null))}>
        {tr("Change number")}
      </button>
    </div>
  );
}

// ---------- Contact ----------
function Contact({ view, setView }: { view: SettingsView; setView: (v: SettingsView) => void }) {
  const save = async (patch: Record<string, unknown>) => {
    const r = await saveSettings(patch);
    if (!r.ok) return r.error;
    setView(r.data);
    return null;
  };
  return (
    <>
      <div className="num-show">
        <span>
          <span className="small muted">{tr("Email")}</span>
          <b>{view.email}</b>
        </span>
        <Status ok={view.emailVerified} />
      </div>
      <p className="muted small">{tr(view.emailVerified ? "Verified by your Google sign-in." : "This email will be verified the next time you sign in with Google.")}</p>

      <NumberField key={`p${view.phone}${view.phoneVerified}`} kind="sms" value={view.phone} verified={view.phoneVerified} available={view.verifyAvailable} onSave={(dial, local) => save({ phone: local, dial })} />

      <label className="check-row">
        <input type="checkbox" checked={view.whatsappSame} onChange={(e) => void save({ whatsappSame: e.target.checked })} />
        <span>{tr("I use WhatsApp on this mobile number")}</span>
      </label>
      {view.whatsappSame ? (
        view.phone && (
          <div className="num-field">
            <div className="num-show">
              <span>
                <span className="small muted">{tr("WhatsApp number")}</span>
                <b>{maskPhone(view.phone)}</b>
              </span>
              <Status ok={view.whatsappVerified} />
            </div>
            {!view.whatsappVerified && <WhatsAppCheck available={view.verifyAvailable} onDone={() => void getSettings().then((r) => r.ok && setView(r.data))} />}
          </div>
        )
      ) : (
        <NumberField key={`w${view.whatsapp}${view.whatsappVerified}`} kind="whatsapp" value={view.whatsapp} verified={view.whatsappVerified} available={view.verifyAvailable} onSave={(dial, local) => save({ whatsapp: local, whatsappDial: dial })} />
      )}
      <p className="muted small">{tr("Your numbers are private to your account. Your family can't see them, and Fitly never shares or sells them.")}</p>
    </>
  );
}

/** Verify the WhatsApp number when it's the same as the mobile number. */
function WhatsAppCheck({ available, onDone }: { available: boolean; onDone: () => void }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  if (!available) return null;
  return (
    <>
      {sent ? (
        <div className="num-row">
          <input aria-label={tr("Code")} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          <button
            type="button"
            className="btn btn-sm"
            disabled={busy || code.length < 4}
            onClick={async () => {
              setBusy(true);
              const r = await checkCode("whatsapp", code);
              setBusy(false);
              if (!r.ok) return setMsg({ text: tr(r.error), bad: true });
              fx({ kind: "xp", amount: 20, label: tr("Number verified") });
              onDone();
            }}
          >
            {tr("Verify")}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-sm btn-whatsapp"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await sendCode("whatsapp");
            setBusy(false);
            if (!r.ok) return setMsg({ text: tr(r.error), bad: true });
            setSent(true);
            setMsg({ text: tr("We sent a code on WhatsApp. It's valid for 10 minutes.") });
          }}
        >
          {busy ? tr("Sending…") : tr("Send code on WhatsApp")}
        </button>
      )}
      {msg && <p className={msg.bad ? "form-error" : "notice"} role={msg.bad ? "alert" : "status"}>{msg.text}</p>}
    </>
  );
}

// ---------- Social profiles ----------
function SocialLinks({ view, setView }: { view: SettingsView; setView: (v: SettingsView) => void }) {
  const [draft, setDraft] = useState<Record<string, string>>(() => ({ ...view.socials }));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const nets = Object.keys(SOCIALS) as SocialNetwork[];
  const changed = nets.some((n) => (draft[n] ?? "") !== (view.socials[n] ?? ""));
  return (
    <form
      className="social-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        const r = await saveSettings({ socials: Object.fromEntries(nets.map((n) => [n, draft[n] ?? ""])) });
        setBusy(false);
        if (!r.ok) return setMsg({ text: tr(r.error), bad: true });
        setView(r.data);
        setDraft({ ...r.data.socials });
        setMsg({ text: tr("Saved.") });
      }}
    >
      {nets.map((n) => (
        <label key={n} htmlFor={`soc-${n}`} className="social-row">
          <span className="small">{SOCIALS[n].label}</span>
          <span className="social-input">
            <input id={`soc-${n}`} value={draft[n] ?? ""} placeholder={SOCIALS[n].hint} maxLength={120} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setDraft({ ...draft, [n]: e.target.value })} />
            {view.socials[n] && (
              <a href={SOCIALS[n].url(view.socials[n]!)} target="_blank" rel="noopener noreferrer" className="link-button small">
                {tr("Open")}
              </a>
            )}
          </span>
        </label>
      ))}
      <p className="muted small">{tr("Paste a profile link or type your username. These stay private to your account.")}</p>
      {msg && <p className={msg.bad ? "form-error" : "notice"} role={msg.bad ? "alert" : "status"}>{msg.text}</p>}
      <button type="submit" className="btn btn-sm" disabled={busy || !changed}>
        {busy ? tr("Saving…") : tr("Save social profiles")}
      </button>
    </form>
  );
}

// ---------- Where each member lives ----------
function MemberPlaces() {
  const s = useFamily();
  const [open, setOpen] = useState<string | null>(null);
  const year = Number(localIso().slice(0, 4));
  const setRegion = (m: Member, region: Region | undefined) => {
    updateFamily((st) => ({ ...st, members: st.members.map((x) => (x.id === m.id ? { ...x, region } : x)) }));
    setOpen(null);
  };
  if (s.members.length === 0)
    return (
      <p className="muted">
        {tr("Add your family first.")} <Link href="/family?new=1">{tr("Add a family member")}</Link>
      </p>
    );
  return (
    <ul className="member-places">
      {s.members.map((m) => (
        <li key={m.id}>
          <div className="mp-row">
            <Avatar member={m} size={36} year={year} />
            <span className="mp-text">
              <b>{m.name}</b>
              <span className="muted small">{m.region ? `📍 ${regionLabel({ ...m.region, state: m.region.state && tr(m.region.state), country: tr(m.region.country) })}` : tr("Lives at home")}</span>
            </span>
            <button type="button" className="link-button small" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
              {tr(m.region ? "Change" : "Lives elsewhere?")}
            </button>
          </div>
          {open === m.id && (
            <div className="mp-form">
              <LocationForm idPrefix={`m-${m.id}`} initial={m.region ?? s.region} onSave={(r) => setRegion(m, r)} onCancel={() => setOpen(null)} saveLabel="Save" />
              {m.region && (
                <button type="button" className="link-button small" onClick={() => setRegion(m, undefined)}>
                  {tr("Lives at home again")}
                </button>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

// ---------- Page ----------
export default function SettingsApp() {
  useLang();
  const hydrated = useHydrated();
  const sync = useSync();
  const family = useFamily();
  const [view, setView] = useState<SettingsView | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const signedIn = Boolean(sync.user);

  useEffect(() => {
    if (!signedIn) return;
    void getSettings().then((r) => (r.ok ? setView(r.data) : setLoadErr(r.error)));
  }, [signedIn]);

  if (!hydrated || sync.phase === "loading") return <div className="skeleton" aria-busy="true" />;
  const me = family.members.length ? mainMember(family) : null;
  const year = Number(localIso().slice(0, 4));

  const download = async () => {
    const extra = signedIn ? await getSettings() : null;
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), family, settings: extra?.ok ? extra.data : null }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `fitly-data-${localIso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  return (
    <div className="settings">
      <h1>{tr("Settings")}</h1>

      <nav className="settings-jump" aria-label={tr("Settings sections")}>
        {[["profile", "Profile"], ["language", "Language"], ["contact", "Contact"], ["location", "Location"], ["social", "Social"], ["privacy", "Privacy"]].map(([id, label]) => (
          <a key={id} href={`#${id}`}>{tr(label)}</a>
        ))}
      </nav>

      <Section id="profile" title={tr("Profile")}>
        <div className="profile-row">
          {sync.user?.image ? (
            <img src={sync.user.image} alt="" className="account-photo" referrerPolicy="no-referrer" />
          ) : me ? (
            <Avatar member={me} size={56} year={year} />
          ) : (
            <span className="account-photo initials">?</span>
          )}
          <span>
            <b>{me?.name || sync.user?.name || tr("You")}</b>
            {sync.user && <span className="muted small">{tr("Signed in with Google as {email}", { email: sync.user.email })}</span>}
          </span>
        </div>
        <div className="row-gap">
          {me ? (
            <Link href={`/family?edit=${me.id}`} className="btn btn-sm">
              {tr("Edit health profile")}
            </Link>
          ) : (
            <Link href="/family?new=1" className="btn btn-sm">
              {tr("Create your first profile")}
            </Link>
          )}
          <Link href="/family" className="btn btn-ghost btn-sm">
            {tr("Family profiles")}
          </Link>
        </div>
        {!signedIn && sync.phase !== "unavailable" && (
          <div className="signin-box">
            <p className="small">{tr("Sign in to back up your family, verify your mobile and WhatsApp, and save your social profiles.")}</p>
            <GoogleButton next="/settings" />
          </div>
        )}
      </Section>

      <Section id="language" title={tr("Language")} intro={tr(signedIn ? "Saved to your account, so every phone you sign in on uses it." : "Used for every screen in the app.")}>
        <LanguagePicker signedIn={signedIn} />
      </Section>

      <Section id="contact" title={tr("Email, mobile and WhatsApp")} intro={tr("Verified numbers keep your account safe and let us reach you when it matters.")}>
        {!signedIn ? (
          <p className="muted small">{tr("Sign in with Google first. Your contact details are kept with your account, not on this phone.")}</p>
        ) : view ? (
          <Contact view={view} setView={setView} />
        ) : loadErr ? (
          <p className="form-error">{tr(loadErr)}</p>
        ) : (
          <div className="skeleton" aria-busy="true" />
        )}
      </Section>

      <Section id="location" title={tr("Where your family lives")} intro={tr("Your area gives you local weather, food and festival tips. Set a different place for anyone who lives away from home.")}>
        <RegionCard />
        <h3 className="settings-sub">{tr("Each family member")}</h3>
        <MemberPlaces />
      </Section>

      <Section id="social" title={tr("Social profiles")} intro={tr("Link your social media so your profile is complete.")}>
        {signedIn && view ? <SocialLinks key={JSON.stringify(view.socials)} view={view} setView={setView} /> : <p className="muted small">{tr("Sign in with Google to add your social profiles.")}</p>}
      </Section>

      <Section id="privacy" title={tr("Notifications and privacy")}>
        <ul className="settings-links">
          <li><Link href="/reminders">⏰ {tr("Reminders and notifications")}</Link></li>
          <li><Link href="/account">☁️ {tr("Account, backup and family sharing")}</Link></li>
          <li>
            <button type="button" className="link-button" onClick={() => void download()}>
              ⬇️ {tr("Download my data")}
            </button>
          </li>
          {signedIn && view && (view.phone || Object.keys(view.socials).length > 0) && (
            <li>
              <button
                type="button"
                className="link-button danger"
                onClick={async () => {
                  if (!confirm(tr("Remove your mobile, WhatsApp and social profiles from Fitly?"))) return;
                  const r = await forgetSettings();
                  if (r.ok) setView(r.data);
                }}
              >
                🗑️ {tr("Remove my contact details")}
              </button>
            </li>
          )}
        </ul>
      </Section>
    </div>
  );
}
