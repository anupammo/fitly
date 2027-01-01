"use client";
// Four-step profile wizard: basics, body, lifestyle, routine. Data stays on this phone.
import { sleptHours } from "@/lib/habits";
import { useEffect, useState } from "react";
import { ACTIVITY_LEVELS, type ActivityLevel } from "@/lib/calculators";
import {
  CONDITIONS, DIETS, GOALS, RELATIONS, SPORTS, WORK_TYPES, defaultRoutine, isWorking, stageOf,
  type Condition, type Diet, type Goal, type Member, type Relation, type Routine, type Sport, type WorkType,
} from "@/lib/family";
import { cmToFtIn, cmToIn, ftInToCm, inToCm, setLengthUnit, useLengthUnit, type LengthUnit } from "@/lib/units";
import { t as tr, useLang } from "@/lib/i18n";
import Avatar, { AVATAR_COLORS } from "./Avatar";

const STEPS = ["About", "Body", "Lifestyle", "Routine"];

export default function MemberForm({ initial, year, isNew, onSave, onCancel }: { initial: Member; year: number; isNew: boolean; onSave: (m: Member) => void; onCancel: () => void }) {
  useLang();
  const [m, setM] = useState<Member>(() => ({ ...initial, routine: initial.routine ?? defaultRoutine(stageOf(year - initial.birthYear)) }));
  const unit = useLengthUnit();
  const [step, setStep] = useState(0);
  const [consent, setConsent] = useState(!isNew);
  const [guardian, setGuardian] = useState(!!initial.guardianConsentAt);
  const set = <K extends keyof Member>(k: K, v: Member[K]) => setM((x) => ({ ...x, [k]: v }));
  const setR = <K extends keyof Routine>(k: K, v: Routine[K]) =>
    setM((x) => {
      const routine = { ...(x.routine ?? defaultRoutine(stageOf(year - x.birthYear))), [k]: v };
      // Usual sleep follows the bedtime and wake-up times.
      const hrs = k === "bed" || k === "wake" ? sleptHours(routine.bed, routine.wake) : null;
      return { ...x, routine, sleepHours: hrs ?? x.sleepHours };
    });
  const r = m.routine!;
  const age = year - m.birthYear;
  const grown = stageOf(age) === "adult" || stageOf(age) === "senior";

  const num = (v: string, lo: number, hi: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
  };
  const errors = [
    !m.name.trim() && "Add a name",
    (m.birthYear < year - 110 || m.birthYear > year) && "Check the birth year",
    (m.heightCm < 50 || m.heightCm > 230) && (unit === "ft" ? "Height should be 1 ft 8 in to 7 ft 6 in" : "Height should be 50 to 230 cm"),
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
        const minor = stageOf(year - m.birthYear) === "child" || stageOf(year - m.birthYear) === "teen";
        if (!errors.length && consent && (!minor || m.relation === "self" || guardian)) {
          const at = new Date().toISOString();
          onSave({
            ...m,
            name: m.name.trim(),
            consentAt: m.consentAt ?? (isNew ? at : undefined),
            ...(minor && m.relation !== "self" ? { guardianConsentAt: m.guardianConsentAt ?? at } : {}),
          });
        }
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
          <div className="field">
            <span className="label">{tr("Measure in")}</span>
            <div className="segmented unit-toggle">
              {(["ft", "cm"] as LengthUnit[]).map((u) => (
                <button type="button" key={u} aria-pressed={unit === u} onClick={() => setLengthUnit(u)}>
                  {u === "ft" ? tr("Feet and inches") : tr("Centimetres")}
                </button>
              ))}
            </div>
          </div>
          <div className="field-row">
            <HeightField cm={m.heightCm} unit={unit} onChange={(v) => set("heightCm", v)} />
            <div className="field">
              <label htmlFor="mf-w">{isNew ? tr("Weight (kg)") : tr("Start weight (kg)")}</label>
              <input id="mf-w" inputMode="decimal" value={m.weightKg || ""} onChange={(e) => set("weightKg", num(e.target.value, 0, 400) ?? 0)} />
            </div>
          </div>
          {grown && (
            <div className="field">
              <label htmlFor="mf-waist">{unit === "ft" ? tr("Waist at the navel (inches, optional)") : tr("Waist at the navel (cm, optional)")}</label>
              <WaistInput cm={m.waistCm} unit={unit} onChange={(v) => set("waistCm", v)} />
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
              <label htmlFor="mf-sleep-bed">🌙 {tr("Usually goes to bed")}</label>
              <input id="mf-sleep-bed" type="time" value={r.bed} onChange={(e) => e.target.value && setR("bed", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="mf-sleep-wake">☀️ {tr("Usually wakes up")}</label>
              <input id="mf-sleep-wake" type="time" value={r.wake} onChange={(e) => e.target.value && setR("wake", e.target.value)} />
            </div>
          </div>
          <p className="muted small">{tr("{n} hours of sleep on a usual night", { n: m.sleepHours })}</p>
          <div className="field-row">
            <div className="field">
              <label htmlFor="mf-water">{tr("Glasses of water a day")}</label>
              <input id="mf-water" inputMode="numeric" value={m.waterGlasses || ""} onChange={(e) => set("waterGlasses", num(e.target.value, 0, 30) ?? 0)} />
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="wizard-body">
          <div className="field">
            <span className="label">{tr("Sports and workouts you do")}</span>
            <div className="chips">
              {(Object.keys(SPORTS) as Sport[]).map((k) => (
                <button type="button" key={k} aria-pressed={r.sports.includes(k)} onClick={() => {
                  const next = r.sports.includes(k) ? r.sports.filter((x) => x !== k) : [...r.sports, k];
                  setR("sports", next);
                  if (next.length && r.days === 0) setR("days", 3);
                }}>
                  {tr(SPORTS[k])}
                </button>
              ))}
            </div>
            <small className="muted">{tr("Pick all that apply, even if only on weekends. Skip if none.")}</small>
          </div>
          {r.sports.length > 0 && (
            <>
              <div className="field">
                <span className="label">{tr("Days a week")}</span>
                <div className="segmented">
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <button type="button" key={d} aria-pressed={r.days === d} onClick={() => setR("days", d)}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="label">{tr("Usually in the")}</span>
                <div className="segmented">
                  {(["morning", "evening", "varies"] as const).map((w) => (
                    <button type="button" key={w} aria-pressed={r.when === w} onClick={() => setR("when", w)}>
                      {tr(w === "morning" ? "Morning" : w === "evening" ? "Evening" : "It varies")}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          <label className="check">
            <input type="checkbox" checked={r.membership} onChange={(e) => setR("membership", e.target.checked)} />
            <span>{tr("Has a gym, yoga class, sports club or coaching membership")}</span>
          </label>
          <div className="field-row">
            <div className="field">
              <label htmlFor="mf-wake">{tr("Usual wake-up time")}</label>
              <input id="mf-wake" type="time" value={r.wake} onChange={(e) => e.target.value && setR("wake", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="mf-bed">{tr("Usual bedtime")}</label>
              <input id="mf-bed" type="time" value={r.bed} onChange={(e) => e.target.value && setR("bed", e.target.value)} />
            </div>
          </div>
          <div className="field">
            <span className="label">{tr("Work or study")}</span>
            <div className="chips">
              {(Object.keys(WORK_TYPES) as WorkType[]).map((k) => (
                <button type="button" key={k} aria-pressed={r.work === k} onClick={() => setR("work", k)}>
                  {tr(WORK_TYPES[k])}
                </button>
              ))}
            </div>
          </div>
          {(isWorking(r) || r.work === "student") && (
            <div className="field-row">
              <div className="field">
                <label htmlFor="mf-ws">{r.work === "student" ? tr("School or college starts") : tr("Work starts")}</label>
                <input id="mf-ws" type="time" value={r.workStart} onChange={(e) => e.target.value && setR("workStart", e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="mf-we">{r.work === "student" ? tr("Ends") : tr("Work ends")}</label>
                <input id="mf-we" type="time" value={r.workEnd} onChange={(e) => e.target.value && setR("workEnd", e.target.value)} />
              </div>
            </div>
          )}
          <small className="muted">{tr("Fitly times your check-in questions, desk breaks and bedtime reminder to this routine.")}</small>
          {isNew && (
            <label className="check consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                {tr(
                  "I agree to save this health information on this phone. It is uploaded only if I sign in to back up my family, and I can delete it any time.",
                )}
              </span>
            </label>
          )}
          {!grown && m.relation !== "self" && !initial.guardianConsentAt && (
            <label className="check consent">
              <input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} />
              <span>
                {tr("I am {name}'s parent or legal guardian, and I agree to Fitly keeping their health information for our family. Children never sign in themselves.", { name: m.name.trim() || tr("this child") })}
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
        <button type="submit" className="btn" disabled={step === STEPS.length - 1 && (!consent || errors.length > 0 || (!grown && m.relation !== "self" && !guardian))}>
          {step < STEPS.length - 1 ? tr("Next") : isNew ? tr("Create profile") : tr("Save")}
        </button>
      </div>
    </form>
  );
}

/** Height as feet + inches or as centimetres. Keeps what is typed until it is a valid number. */
function HeightField({ cm, unit, onChange }: { cm: number; unit: LengthUnit; onChange: (cm: number) => void }) {
  const fi = cmToFtIn(cm || 0);
  const [ft, setFt] = useState(cm ? String(fi.ft) : "");
  const [inch, setInch] = useState(cm ? String(fi.inch) : "");
  const [raw, setRaw] = useState(cm ? String(cm) : "");
  useEffect(() => {
    // Refill the boxes when the unit switches.
    const x = cmToFtIn(cm || 0);
    setFt(cm ? String(x.ft) : "");
    setInch(cm ? String(x.inch) : "");
    setRaw(cm ? String(Math.round(cm)) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit]);
  if (unit === "cm")
    return (
      <div className="field">
        <label htmlFor="mf-h">{tr("Height (cm)")}</label>
        <input id="mf-h" inputMode="decimal" value={raw} onChange={(e) => {
          setRaw(e.target.value);
          const n = Number(e.target.value);
          onChange(Number.isFinite(n) && n > 0 && n <= 300 ? n : 0);
        }} />
      </div>
    );
  const update = (f: string, i: string) => {
    setFt(f);
    setInch(i);
    const nf = Number(f);
    const ni = Number(i || 0);
    onChange(Number.isFinite(nf) && nf > 0 && nf < 9 && Number.isFinite(ni) && ni >= 0 && ni < 12 ? ftInToCm(nf, ni) : 0);
  };
  return (
    <div className="field">
      <span className="label">{tr("Height")}</span>
      <div className="ftin">
        <input inputMode="numeric" aria-label={tr("Feet")} value={ft} onChange={(e) => update(e.target.value, inch)} />
        <span>{tr("ft")}</span>
        <input inputMode="numeric" aria-label={tr("Inches")} value={inch} onChange={(e) => update(ft, e.target.value)} />
        <span>{tr("in")}</span>
      </div>
      {cm > 0 && <small className="muted">{Math.round(cm)} cm</small>}
    </div>
  );
}

function WaistInput({ cm, unit, onChange }: { cm: number | null; unit: LengthUnit; onChange: (cm: number | null) => void }) {
  const show = (v: number | null) => (v ? String(unit === "ft" ? cmToIn(v) : Math.round(v)) : "");
  const [raw, setRaw] = useState(show(cm));
  useEffect(() => {
    setRaw(show(cm));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit]);
  return (
    <input
      id="mf-waist"
      inputMode="decimal"
      value={raw}
      placeholder={tr("Skip if unsure")}
      onChange={(e) => {
        setRaw(e.target.value);
        const n = Number(e.target.value);
        const v = unit === "ft" ? inToCm(n) : n;
        onChange(e.target.value && Number.isFinite(n) && v >= 30 && v <= 250 ? v : null);
      }}
    />
  );
}
