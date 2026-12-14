"use client";
// "Say what you ate": speech to text on the phone (Web Speech API in English, Hindi or Bengali),
// parsed by lib/voiceLog against the Indian food list. People check the items before adding.
// Where the browser has no speech recognition the same box takes typed text.
import { useEffect, useRef, useState } from "react";
import { FOODS } from "@/data/foods";
import { t, useLang } from "@/lib/i18n";
import { parseVoiceLog, speechLang, type VoiceResult } from "@/lib/voiceLog";
import { waterVolume } from "@/lib/water";
import { foodEmoji } from "@/data/emoji";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

const recognitionCtor = (): RecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const foodName = (slug: string, lang: string) => {
  const f = FOODS.find((x) => x.slug === slug);
  if (!f) return slug;
  return lang === "hi" ? f.hindi : f.name;
};

export default function VoiceLog({ onAdd }: { onAdd: (r: VoiceResult) => void }) {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canSpeak, setCanSpeak] = useState(false);
  const [result, setResult] = useState<VoiceResult>({ foods: [], water: 0 });
  const rec = useRef<Recognition | null>(null);

  useEffect(() => setCanSpeak(Boolean(recognitionCtor())), []);
  useEffect(() => setResult(parseVoiceLog(text)), [text]);
  useEffect(() => () => rec.current?.stop(), []);

  const listen = () => {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    setError(null);
    const r = new Ctor();
    r.lang = speechLang(lang);
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => setText(Array.from(e.results, (x) => x[0].transcript).join(" "));
    r.onerror = (e) => setError(e.error === "not-allowed" || e.error === "service-not-allowed" ? t("Allow the microphone to speak, or type instead.") : t("Didn't catch that. Try again or type it."));
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };
  const stop = () => rec.current?.stop();

  const change = (slug: string, d: number) =>
    setResult((r) => ({ ...r, foods: r.foods.map((f) => (f.slug === slug ? { ...f, qty: Math.max(0, Math.round((f.qty + d) * 2) / 2) } : f)).filter((f) => f.qty > 0) }));
  const has = result.foods.length > 0 || result.water > 0;

  const add = () => {
    onAdd(result);
    setText("");
    setOpen(false);
  };

  if (!open)
    return (
      <button type="button" className="btn btn-ghost btn-sm voice-open" onClick={() => setOpen(true)}>
        <span aria-hidden>🎙️</span> {t(canSpeak ? "Say what you ate" : "Type what you ate")}
      </button>
    );

  return (
    <div className="voice-log">
      <div className="voice-row">
        {canSpeak && (
          <button type="button" className={`voice-mic${listening ? " on" : ""}`} onClick={listening ? stop : listen} aria-pressed={listening} aria-label={listening ? t("Stop listening") : t("Speak")}>
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
              <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        )}
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("e.g. 2 roti, 1 katori dal and a glass of water")}
          aria-label={t("What you ate")}
          autoFocus={!canSpeak}
        />
      </div>
      <p className="muted small" aria-live="polite">
        {listening ? t("Listening… speak in English, Hindi or Bengali.") : error ?? (canSpeak ? t("Tap the mic and say it, or type.") : t("Type foods and amounts in English, Hindi or Bengali."))}
      </p>
      {text && !has && !listening && <p className="small">{t("No foods found. Try names like roti, dal, rice, egg or water.")}</p>}
      {has && (
        <ul className="voice-items">
          {result.foods.map((f) => (
            <li key={f.slug}>
              <span>
                <span aria-hidden>{(() => { const x = FOODS.find((y) => y.slug === f.slug); return x ? foodEmoji(x) : "🍽️"; })()}</span> {foodName(f.slug, lang)}
              </span>
              <span className="voice-qty">
                <button type="button" onClick={() => change(f.slug, -0.5)} aria-label={t("Less")}>−</button>
                <b>{f.qty}</b>
                <button type="button" onClick={() => change(f.slug, 0.5)} aria-label={t("More")}>+</button>
              </span>
            </li>
          ))}
          {result.water > 0 && (
            <li>
              <span>{t("Water")}</span>
              <span className="voice-qty">
                <button type="button" onClick={() => setResult((r) => ({ ...r, water: Math.max(0, r.water - 1) }))} aria-label={t("Less")}>−</button>
                <b>{result.water}</b>
                <button type="button" onClick={() => setResult((r) => ({ ...r, water: r.water + 1 }))} aria-label={t("More")}>+</button>
                <small className="muted">{waterVolume(result.water)}</small>
              </span>
            </li>
          )}
        </ul>
      )}
      <div className="row-gap">
        <button type="button" className="btn btn-sm" disabled={!has} onClick={add}>
          {t("Add these")}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => (stop(), setOpen(false))}>
          {t("Cancel")}
        </button>
      </div>
    </div>
  );
}
