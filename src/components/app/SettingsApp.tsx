"use client";
// One place for everything about you: profile, language, verified contact numbers,
// where everyone in the family lives, social profiles, and your data.
import { useEffect, useState } from "react";
import Link from "next/link";
import { LANGS, setLang, t as tr, useLang, type Lang } from "@/lib/i18n";
import { fx, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import { localIso, mainMember, type Member, type Region } from "@/lib/family";
import { regionLabel } from "@/lib/regions";
import { setMyProfile, useSync } from "@/lib/sync";
import { detectSocial, DIAL_CODES, formatPhone, SOCIALS, type SettingsView, type SocialNetwork } from "@/lib/settings";
import { checkCode, forgetSettings, getSettings, saveSettings, sendCode } from "@/lib/userSettings";
import { GoogleButton } from "./AccountApp";
import Avatar from "./Avatar";
import SetupMeter from "./SetupMeter";
import DeleteAccount from "./DeleteAccount";
import { usePeople } from "@/lib/people";
import BackupCard from "./BackupCard";
import { ANALYTICS_OFF } from "@/components/SiteAnalytics";
import { countWarn } from "@/lib/warnStats";
import { useAlertPrefs } from "./AlertWatcher";
import { ALERT_LEVELS, buzz, PATTERNS, playTone, ring, setAlertPrefs, TONES, type AlertLevel, type Pattern, type Tone } from "@/lib/alerts";
import RegionCard from "./RegionCard";
import LocationForm from "./LocationForm";
import Icon3D from "@/components/Icon3D";
import type { IconName } from "@/lib/family";

/** Brand marks for the social networks, drawn in each brand's colour. */
const SOCIAL_GLYPH: Record<SocialNetwork, { color: string; path: string }> = {
  instagram: { color: "#e1306c", path: "M12 7.4A4.6 4.6 0 1 0 12 16.6 4.6 4.6 0 0 0 12 7.4Zm0 7.6a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm4.8-8.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM12 3c-2.4 0-2.7 0-3.7.1-3.6.2-5 1.6-5.2 5.2C3 9.3 3 9.6 3 12s0 2.7.1 3.7c.2 3.6 1.6 5 5.2 5.2 1 .1 1.3.1 3.7.1s2.7 0 3.7-.1c3.6-.2 5-1.6 5.2-5.2.1-1 .1-1.3.1-3.7s0-2.7-.1-3.7c-.2-3.6-1.6-5-5.2-5.2C14.7 3 14.4 3 12 3Zm0 1.6c2.4 0 2.6 0 3.6.1 2.5.1 3.6 1.3 3.7 3.7.1 1 .1 1.2.1 3.6s0 2.6-.1 3.6c-.1 2.4-1.3 3.6-3.7 3.7-1 .1-1.2.1-3.6.1s-2.6 0-3.6-.1c-2.5-.1-3.6-1.3-3.7-3.7-.1-1-.1-1.2-.1-3.6s0-2.6.1-3.6C4.8 6 6 4.8 8.4 4.7c1-.1 1.2-.1 3.6-.1Z" },
  facebook: { color: "#1877f2", path: "M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12Z" },
  x: { color: "currentColor", path: "M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" },
  youtube: { color: "#ff0000", path: "M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15V9l5.8 3-5.8 3Z" },
  linkedin: { color: "#0a66c2", path: "M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6c.5-.9 1.6-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.5v6.2ZM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2ZM7.1 20.5H3.5V9h3.6v11.5ZM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0Z" },
};
function SocialGlyph({ net }: { net: SocialNetwork }) {
  const g = SOCIAL_GLYPH[net];
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="social-glyph">
      <path fill={g.color} d={g.path} />
    </svg>
  );
}

const splitPhone = (e164: string | null): { dial: string; local: string } => {
  if (!e164) return { dial: "+91", local: "" };
  const d = [...DIAL_CODES].sort((a, b) => b.code.length - a.code.length).find((c) => e164.startsWith(c.code));
  return d ? { dial: d.code, local: e164.slice(d.code.length) } : { dial: "+91", local: e164.replace(/^\+/, "") };
};

function Status({ ok }: { ok: boolean }) {
  return <span className={`verify-pill ${ok ? "ok" : "todo"}`}>{ok ? `✓ ${tr("Verified")}` : tr("Not verified")}</span>;
}

function Section({ id, icon, title, intro, children }: { id: string; icon: IconName; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="settings-section card" id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="settings-h">
        <Icon3D name={icon} size={34} />
        {title}
      </h2>
      {intro && <p className="muted small">{intro}</p>}
      {children}
    </section>
  );
}

// ---------- Alerts ----------
function AlertSettings() {
  const p = useAlertPrefs();
  const test = () => {
    ring(p);
    if (!p.sound && !p.vibrate) fx({ kind: "toast", text: tr("Sound and vibration are both off.") });
  };
  return (
    <div className="alert-settings-form">
      <div className="radio-cards">
        {(Object.keys(ALERT_LEVELS) as AlertLevel[]).map((k) => (
          <label key={k} className={p.level === k ? "is-on" : undefined}>
            <input type="radio" name="alert-level" checked={p.level === k} onChange={() => { setAlertPrefs({ level: k }); countWarn(`level-${k}`); }} />
            <b>{tr(ALERT_LEVELS[k].label)}</b>
            <span className="muted small">{tr(ALERT_LEVELS[k].detail)}</span>
          </label>
        ))}
      </div>
      <label className="toggle-row">
        <input type="checkbox" checked={p.sound} onChange={(e) => setAlertPrefs({ sound: e.target.checked })} />
        <span>{tr("Play a sound")}</span>
      </label>
      {p.sound && (
        <div className="chips">
          {(Object.keys(TONES) as Tone[]).map((k) => (
            <button key={k} type="button" aria-pressed={p.tone === k} onClick={() => { setAlertPrefs({ tone: k }); playTone(k); }}>
              {tr(TONES[k])}
            </button>
          ))}
        </div>
      )}
      <label className="toggle-row">
        <input type="checkbox" checked={p.vibrate} onChange={(e) => setAlertPrefs({ vibrate: e.target.checked })} />
        <span>{tr("Vibrate")}</span>
      </label>
      {p.vibrate && (
        <div className="chips">
          {(Object.keys(PATTERNS) as Pattern[]).map((k) => (
            <button key={k} type="button" aria-pressed={p.pattern === k} onClick={() => { setAlertPrefs({ pattern: k }); buzz(k); }}>
              {tr(PATTERNS[k].label)}
            </button>
          ))}
        </div>
      )}
      <div className="quiet-row">
        <span>{tr("Quiet hours")}</span>
        <input type="time" value={p.quietFrom} onChange={(e) => setAlertPrefs({ quietFrom: e.target.value })} aria-label={tr("Quiet from")} />
        <span>{tr("to")}</span>
        <input type="time" value={p.quietTo} onChange={(e) => setAlertPrefs({ quietTo: e.target.value })} aria-label={tr("Quiet until")} />
      </div>
      <div className="row-gap">
        <button type="button" className="btn btn-ghost btn-sm" onClick={test}>
          {tr("Test the alert")}
        </button>
        <Link href="/reminders" className="btn btn-ghost btn-sm">
          {tr("Reminder times")}
        </Link>
      </div>
      <p className="muted small">{tr("Saved on this phone. Notifications when Fitly is closed use your phone's notification sound; the tone plays when Fitly is open.")}</p>
    </div>
  );
}

// ---------- Anonymous page counts ----------
function AnalyticsToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    try {
      setOn(localStorage.getItem(ANALYTICS_OFF) !== "1");
    } catch {}
  }, []);
  const set = (v: boolean) => {
    setOn(v);
    try {
      if (v) localStorage.removeItem(ANALYTICS_OFF);
      else localStorage.setItem(ANALYTICS_OFF, "1");
    } catch {}
  };
  return (
    <label className="toggle-row">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
      <span>
        {tr("Count my visits anonymously")}
        <small className="muted"> {tr("Only which pages are opened and how warnings are received, with no cookies, names or health data. Helps us see what to improve.")}</small>
      </span>
    </label>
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
  justSaved,
}: { kind: "sms" | "whatsapp"; value: string | null; verified: boolean; available: boolean; onSave: (dial: string, local: string) => Promise<string | null>; justSaved?: boolean }) {
  const start = splitPhone(value);
  const [dial, setDial] = useState(start.dial);
  const [local, setLocal] = useState(start.local);
  const [editing, setEditing] = useState(!value);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(justSaved ? { text: tr("Number saved.") } : null);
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
    setMsg({ text: tr("Number saved.") });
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
        <label htmlFor={id} className="field-label">
          <Icon3D name={kind === "sms" ? "phone" : "chat"} size={22} />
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
        <Icon3D name={kind === "sms" ? "phone" : "chat"} size={32} />
        <span>
          <span className="small muted">{label}</span>
          <b>{formatPhone(value)}</b>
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
          <p className="notice small" role="status">{tr("Your number is saved. Checking it by a code sent on SMS or WhatsApp opens soon; you'll see a Verify button here.")}</p>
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
  const [saved, setSaved] = useState<"sms" | "whatsapp" | null>(null);
  const save = async (patch: Record<string, unknown>, which?: "sms" | "whatsapp") => {
    const r = await saveSettings(patch);
    if (!r.ok) return r.error;
    setSaved(which ?? null);
    setView(r.data);
    return null;
  };
  return (
    <>
      <div className="num-show">
        <Icon3D name="mail" size={32} />
        <span>
          <span className="small muted">{tr("Email")}</span>
          <b>{view.email}</b>
        </span>
        <Status ok={view.emailVerified} />
      </div>
      <p className="muted small">{tr(view.emailVerified ? "Verified by your Google sign-in." : "This email will be verified the next time you sign in with Google.")}</p>

      <NumberField key={`p${view.phone}${view.phoneVerified}`} kind="sms" value={view.phone} verified={view.phoneVerified} available={view.verifyAvailable} justSaved={saved === "sms"} onSave={(dial, local) => save({ phone: local, dial }, "sms")} />

      <label className="check-row">
        <input type="checkbox" checked={view.whatsappSame} onChange={(e) => void save({ whatsappSame: e.target.checked })} />
        <span>{tr("I use WhatsApp on this mobile number")}</span>
      </label>
      {view.whatsappSame ? (
        view.phone && (
          <div className="num-field">
            <div className="num-show">
              <Icon3D name="chat" size={32} />
              <span>
                <span className="small muted">{tr("WhatsApp number")}</span>
                <b>{formatPhone(view.phone)}</b>
              </span>
              <Status ok={view.whatsappVerified} />
            </div>
            {!view.whatsappVerified && <WhatsAppCheck available={view.verifyAvailable} onDone={() => void getSettings().then((r) => r.ok && setView(r.data))} />}
          </div>
        )
      ) : (
        <NumberField key={`w${view.whatsapp}${view.whatsappVerified}`} kind="whatsapp" value={view.whatsapp} verified={view.whatsappVerified} available={view.verifyAvailable} justSaved={saved === "whatsapp"} onSave={(dial, local) => save({ whatsapp: local, whatsappDial: dial }, "whatsapp")} />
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
  if (!available) return <p className="notice small" role="status">{tr("Your WhatsApp number is saved. Checking it by a WhatsApp code opens soon; you'll see a button here.")}</p>;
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
/** Pages that open the person's own profile (signed in), where Share → Copy link lives. */
const OPEN_PROFILE: Record<SocialNetwork, string> = {
  instagram: "https://www.instagram.com/accounts/edit/",
  facebook: "https://www.facebook.com/me",
  x: "https://x.com/home",
  youtube: "https://www.youtube.com/profile",
  linkedin: "https://www.linkedin.com/in/me/",
};
function SocialLinks({ view, setView }: { view: SettingsView; setView: (v: SettingsView) => void }) {
  const [draft, setDraft] = useState<Record<string, string>>(() => ({ ...view.socials }));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const nets = Object.keys(SOCIALS) as SocialNetwork[];
  const changed = nets.some((n) => (draft[n] ?? "") !== (view.socials[n] ?? ""));
  const connect = async (found: { network: SocialNetwork; handle: string }) => {
    const next = { ...draft, [found.network]: found.handle };
    setDraft(next);
    setBusy(true);
    const r = await saveSettings({ socials: Object.fromEntries(nets.map((n) => [n, next[n] ?? ""])) });
    setBusy(false);
    if (!r.ok) return setMsg({ text: tr(r.error), bad: true });
    setView(r.data);
    setDraft({ ...r.data.socials });
    setMsg({ text: tr("{net} connected: {handle}", { net: SOCIALS[found.network].label, handle: found.handle }) });
  };
  // A profile shared to Fitly from another app arrives as /settings?text=…&url=…
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const shared = [q.get("url"), q.get("text"), q.get("title")].filter(Boolean).join(" ");
    if (!shared) return;
    window.history.replaceState(null, "", "/settings#social");
    const found = detectSocial(shared);
    if (found) void connect(found);
    else setMsg({ text: tr("That link isn't a profile from Instagram, Facebook, X, YouTube or LinkedIn."), bad: true });
    document.getElementById("social")?.scrollIntoView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const paste = async () => {
    setMsg(null);
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      return setMsg({ text: tr("Allow Fitly to read the clipboard, or paste the link into a box below."), bad: true });
    }
    const found = detectSocial(text);
    if (found) await connect(found);
    else setMsg({ text: tr("Copy your profile link first (Profile → Share profile → Copy link), then tap Paste."), bad: true });
  };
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
      <div className="social-quick">
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void paste()}>
          {tr("Paste profile link")}
        </button>
        <span className="muted small">{tr("Fastest: in Instagram, Facebook, X, YouTube or LinkedIn open your profile, tap Share and choose Fitly (installed app). Or copy the link and tap Paste.")}</span>
        <div className="social-open">
          {nets.map((n) => (
            <a key={n} href={OPEN_PROFILE[n]} target="_blank" rel="noopener noreferrer" className="chip-link">
              <SocialGlyph net={n} /> {tr("Open {net}", { net: SOCIALS[n].label })}
            </a>
          ))}
        </div>
      </div>
      {nets.map((n) => (
        <label key={n} htmlFor={`soc-${n}`} className="social-row">
          <span className="small field-label">
            <SocialGlyph net={n} />
            {SOCIALS[n].label}
          </span>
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
              <span className="muted small mp-where">
                <Icon3D name={m.region ? "pin" : "family"} size={16} />
                {m.region ? regionLabel({ ...m.region, state: m.region.state && tr(m.region.state), country: tr(m.region.country) }) : tr("Lives at home")}
              </span>
            </span>
            <button type="button" className="link-button small" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
              {m.region ? tr("Change") : <><Icon3D name="pin" size={16} /> {tr("Lives elsewhere?")}</>}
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
  // Every hook runs before the loading return below (React needs the same hooks each render).
  const people = usePeople();

  useEffect(() => {
    if (!signedIn) return;
    void getSettings().then((r) => (r.ok ? setView(r.data) : setLoadErr(r.error)));
  }, [signedIn]);

  if (!hydrated || sync.phase === "loading") return <div className="skeleton" aria-busy="true" />;
  const linked = sync.user ? family.members.find((m) => m.account === sync.user?.id) : undefined;
  const me = linked ?? (family.members.length ? mainMember(family) : null);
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

      <SetupMeter />

      <nav className="settings-jump" aria-label={tr("Settings sections")}>
        {([["profile", "Profile", "user"], ["language", "Language", "globe"], ["contact", "Contact", "phone"], ["location", "Location", "pin"], ["social", "Social", "share"], ["alerts", "Alerts", "bell"], ["backup", "Backup", "shield"], ["privacy", "Privacy", "lock"]] as [string, string, IconName][]).map(([id, label, icon]) => (
          <a key={id} href={`#${id}`}>
            <Icon3D name={icon} size={20} />
            {tr(label)}
          </a>
        ))}
      </nav>

      <Section id="profile" icon="user" title={tr("Profile")}>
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
        {signedIn && family.members.length > 0 && (
          <div className="whoami">
            <span className="label">{tr("Which profile is you?")}</span>
            <div className="chips who">
              {family.members.map((m) => {
                const taken = Boolean(m.account && m.account !== sync.user?.id);
                const ownersOnly = m.relation === "self" && !people?.owner;
                return (
                  <button key={m.id} type="button" aria-pressed={m.id === linked?.id} disabled={taken || ownersOnly} title={ownersOnly ? tr("This is the family owner's profile") : taken ? tr("Linked to another account") : undefined} onClick={() => setMyProfile(m.id === linked?.id ? null : m.id)}>
                    <Avatar member={m} size={22} year={year} /> {m.name}
                  </button>
                );
              })}
            </div>
            <p className="muted small">{tr(sync.user?.image ? "Your Google photo shows on this profile on every phone in the family." : "Your Google account has no photo, so the drawn avatar stays.")}</p>
          </div>
        )}
        {!signedIn && sync.phase !== "unavailable" && (
          <div className="signin-box">
            <p className="small">{tr("Sign in to back up your family, verify your mobile and WhatsApp, and save your social profiles.")}</p>
            <GoogleButton next="/settings" />
          </div>
        )}
      </Section>

      <Section id="language" icon="globe" title={tr("Language")} intro={tr(signedIn ? "Saved to your account, so every phone you sign in on uses it." : "Used for every screen in the app.")}>
        <LanguagePicker signedIn={signedIn} />
      </Section>

      <Section id="contact" icon="phone" title={tr("Email, mobile and WhatsApp")} intro={tr("Verified numbers keep your account safe and let us reach you when it matters.")}>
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

      <Section id="location" icon="pin" title={tr("Where your family lives")} intro={tr("Your area gives you local weather, food and festival tips. Set a different place for anyone who lives away from home.")}>
        <RegionCard />
        <h3 className="settings-sub">{tr("Each family member")}</h3>
        <MemberPlaces />
      </Section>

      <Section id="social" icon="share" title={tr("Social profiles")} intro={tr("Link your social media so your profile is complete.")}>
        {signedIn && view ? <SocialLinks key={JSON.stringify(view.socials)} view={view} setView={setView} /> : <p className="muted small">{tr("Sign in with Google to add your social profiles.")}</p>}
      </Section>

      <Section id="alerts" icon="bell" title={tr("Alerts and warnings")} intro={tr("How firmly Fitly warns you when you fall behind on water, food, movement or medicines.")}>
        <AlertSettings />
      </Section>

      <Section id="backup" icon="shield" title={tr("Backup and restore")}>
        <BackupCard />
      </Section>

      <Section id="privacy" icon="lock" title={tr("Notifications and privacy")}>
        <ul className="settings-links">
          <li><Link href="/reminders"><Icon3D name="bell" size={26} /> {tr("Reminders and notifications")}</Link></li>
          <li><Link href="/account"><Icon3D name="shield" size={26} /> {tr("Account, backup and family sharing")}</Link></li>
          <li>
            <button type="button" className="link-button" onClick={() => void download()}>
              <Icon3D name="download" size={26} /> {tr("Download my data (readable copy for you)")}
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
                <Icon3D name="lock" size={26} /> {tr("Remove my contact details")}
              </button>
            </li>
          )}
          <li><Link href="/privacy"><Icon3D name="lock" size={26} /> {tr("How Fitly handles your data")}</Link></li>
          <li><Link href="/help"><Icon3D name="chat" size={26} /> {tr("Help and feedback")}</Link></li>
        </ul>
        <AnalyticsToggle />
        <div className="danger-zone">
          <DeleteAccount />
        </div>
      </Section>
    </div>
  );
}
