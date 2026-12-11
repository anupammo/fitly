"use client";
// Three-step profile wizard: basics, body, lifestyle. Data stays on this phone.
import { useState } from "react";
import { ACTIVITY_LEVELS, type ActivityLevel } from "@/lib/calculators";
import { CONDITIONS, DIETS, GOALS, RELATIONS, stageOf, type Condition, type Diet, type Goal, type Member, type Relation } from "@/lib/family";
import { t as tr, useLang } from "@/lib/i18n";
import Avatar, { AVATAR_COLORS } from "./Avatar";

const STEPS = ["About", "Body", "Lifestyle"];

export default function MemberForm({ initial, year, isNew, onSave, onCancel }: { initial: Member; year: number; isNew: boolean; onSave: (m: Member) => void; onCancel: () => void }) {
  useLang();
  const [m, setM] = useState<Member>(initial);
  const [step, setStep] = useState(0);
  const [consent, setConsent] = useState(!isNew);
  const set = <K extends keyof Member>(k: K, v: Member[K]) => setM((x) => ({ ...x, [k]: v }));
  const age = year - m.birthYear;
  const grown = stageOf(age) === "adult" || stageOf(age) === "senior";

  const num = (v: string, lo: number, hi: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
  };
  const errors = [
    !m.name.trim() && "Add a name",
    (m.birthYear < year - 110 || m.birthYear > year) && "Check the birth year",
    (m.heightCm < 50 || m.heightCm > 230) && "Height should be 50 to 230 cm",
    (m.weightKg < 3 || m.weightKg > 300) && "Weight should be 3 to 300 kg",
  ].filter(Boolean) as string[];
  const stepErrors = step === 0 ? errors.slice(0, 2) : step === 1 ? errors.slice(2) : [];

  const toggleCondition = (c: Condition) => set("conditions", m.conditions.includes(c) ? m.conditions.filter((x) => x !== c) : [...m.conditions, c]);

  return (
    <form
      className="wizard"
      onSubmit={(e) => {
        e.preventDefault();
        if (step < STEPS.length - 1) {
          if (!stepErrors.length) setStep(step + 1);
          return;
        }
        if (!errors.length && consent) onSave({ ...m, name: m.name.trim() });
      }}
    >
      <div className="wizard-head">
        <Avatar member={m} year={year} size={72} />
        <div>
          <h2>{isNew ? tr("New profile") : tr("Edit {name}", { name: initial.name })}</h2>
          <ol className="steps" aria-label={tr("Steps")}>
            {STEPS.map((s, i) => (
              <li key={s} className={i === step ? "is-current" : i < step ? "is-done" : undefined}>
                <button type="button" onClick={() => (i < step || !stepErrors.length) && setStep(i)}>
                  {tr(s)}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {step === 0 && (
        <div className="wizard-body">
          <div className="field">
            <label htmlFor="mf-name">{tr("Name")}</label>
            <input id="mf-name" value={m.name} maxLength={30} autoComplete="off" placeholder={tr("e.g. Asha")} onChange={(e) => set("name", e.target.value)} autoFocus={isNew} />
          </div>
          <div className="field">
            <label htmlFor="mf-rel">{tr("Relation to you")}</label>
            <select id="mf-rel" value={m.relation} onChange={(e) => set("relation", e.target.value as Relation)}>
              {Object.entries(RELATIONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {tr(v)}
                </option>
              ))}
            </select>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="mf-year">{tr("Birth year")}</label>
              <input id="mf-year" inputMode="numeric" value={m.birthYear || ""} onChange={(e) => set("birthYear", num(e.target.value, 0, 3000) ?? 0)} />
              <small className="muted">{age >= 0 && age < 120 ? tr("Age {n}", { n: age }) : ""}</small>
            </div>
            <div className="field">
              <span className="label">{tr("Sex")}</span>
              <div className="segmented">
                {(["female", "male"] as const).map((s) => (
                  <button type="button" key={s} aria-pressed={m.sex === s} onClick={() => set("sex", s)}>
                    {s === "female" ? tr("Female") : tr("Male")}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="field">
            <span className="label">{tr("Avatar colour")}</span>
            <div className="swatches">
              {AVATAR_COLORS.map((c, i) => (
                <button type="button" key={i} aria-label={tr("Colour {n}", { n: i + 1 })} aria-pressed={m.avatar === i} style={{ background: `linear-gradient(135deg, ${c[0]}, ${c[1]})` }} onClick={() => set("avatar", i)} />
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="wizard-body">
          <div className="field-row">
            <div className="field">
              <label htmlFor="mf-h">{tr("Height (cm)")}</label>
              <input id="mf-h" inputMode="decimal" value={m.heightCm || ""} onChange={(e) => set("heightCm", num(e.target.value, 0, 300) ?? 0)} />
              <small className="muted">{m.heightCm > 0 ? `${Math.floor(m.heightCm / 30.48)} ft ${Math.round((m.heightCm / 2.54) % 12)} in` : ""}</small>
            </div>
            <div className="field">
              <label htmlFor="mf-w">{isNew ? tr("Weight (kg)") : tr("Start weight (kg)")}</label>
              <input id="mf-w" inputMode="decimal" value={m.weightKg || ""} onChange={(e) => set("weightKg", num(e.target.value, 0, 400) ?? 0)} />
            </div>
          </div>
          {grown && (
            <div className="field">
              <label htmlFor="mf-waist">{tr("Waist at the navel (cm, optional)")}</label>
              <input id="mf-waist" inputMode="decimal" value={m.waistCm ?? ""} placeholder={tr("Skip if unsure")} onChange={(e) => set("waistCm", num(e.target.value, 30, 250))} />
            </div>
          )}
          <div className="field">
            <label htmlFor="mf-act">{tr("How active?")}</label>
            <select id="mf-act" value={m.activity} onChange={(e) => set("activity", e.target.value as ActivityLevel)}>
              {Object.entries(ACTIVITY_LEVELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {tr(v.label)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="wizard-body">
          {grown && (
            <div className="field">
              <span className="label">{tr("Main goal")}</span>
              <div className="chips">
                {Object.entries(GOALS).map(([k, v]) => (
                  <button type="button" key={k} aria-pressed={m.goal === k} onClick={() => set("goal", k as Goal)}>
                    {tr(v)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="field">
            <span className="label">{tr("Diet")}</span>
            <div className="segmented">
              {Object.entries(DIETS).map(([k, v]) => (
                <button type="button" key={k} aria-pressed={m.diet === k} onClick={() => set("diet", k as Diet)}>
                  {tr(v)}
                </button>
              ))}
            </div>
          </div>
          {grown && (
            <div className="field">
              <span className="label">{tr("Health conditions (optional)")}</span>
              <div className="chips">
                {Object.entries(CONDITIONS)
                  .filter(([k]) => k !== "pregnant" && k !== "pcos" ? true : m.sex === "female")
                  .map(([k, v]) => (
                    <button type="button" key={k} aria-pressed={m.conditions.includes(k as Condition)} onClick={() => toggleCondition(k as Condition)}>
                      {tr(v)}
                    </button>
                  ))}
              </div>
              <small className="muted">{tr("Used only to add reminders and care tips. Fitly never changes medicines.")}</small>
            </div>
          )}
          <div className="field-row">
            <div className="field">
              <label htmlFor="mf-sleep">{tr("Sleep on a usual night (hours)")}</label>
              <input id="mf-sleep" inputMode="decimal" value={m.sleepHours || ""} onChange={(e) => set("sleepHours", num(e.target.value, 0, 16) ?? 0)} />
            </div>
            <div className="field">
              <label htmlFor="mf-water">{tr("Glasses of water a day")}</label>
              <input id="mf-water" inputMode="numeric" value={m.waterGlasses || ""} onChange={(e) => set("waterGlasses", num(e.target.value, 0, 30) ?? 0)} />
            </div>
          </div>
          {isNew && (
            <label className="check consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                {tr(
                  "I agree to save this health information on this phone. It is uploaded only if I sign in to back up my family, and I can delete it any time.",
                )}
                {stageOf(age) !== "adult" && stageOf(age) !== "senior" ? ` ${tr("I am this child's parent or guardian.")}` : ""}
              </span>
            </label>
          )}
        </div>
      )}

      {stepErrors.length > 0 && <p className="form-error">{stepErrors.map((x) => tr(x)).join(" · ")}</p>}

      <div className="wizard-foot">
        <button type="button" className="btn ghost" onClick={step === 0 ? onCancel : () => setStep(step - 1)}>
          {step === 0 ? tr("Cancel") : tr("Back")}
        </button>
        <button type="submit" className="btn" disabled={step === STEPS.length - 1 && (!consent || errors.length > 0)}>
          {step < STEPS.length - 1 ? tr("Next") : isNew ? tr("Create profile") : tr("Save")}
        </button>
      </div>
    </form>
  );
}
