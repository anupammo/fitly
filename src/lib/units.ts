"use client";
// Height and waist in feet/inches or centimetres. Values are always stored in cm; this is
// only how they are typed and shown. The choice is remembered per phone.
import { useSyncExternalStore } from "react";

export type LengthUnit = "ft" | "cm";
const KEY = "fitly:units";
const listeners = new Set<() => void>();

function read(): LengthUnit {
  try {
    return localStorage.getItem(KEY) === "cm" ? "cm" : "ft";
  } catch {
    return "ft";
  }
}

export function setLengthUnit(u: LengthUnit) {
  try {
    localStorage.setItem(KEY, u);
  } catch {}
  listeners.forEach((l) => l());
}

export function useLengthUnit(): LengthUnit {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    read,
    () => "ft",
  );
}

export const CM_PER_IN = 2.54;

/** 160 cm -> { ft: 5, inch: 3 } (rounded to the nearest inch). */
export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const total = Math.round(cm / CM_PER_IN);
  return { ft: Math.floor(total / 12), inch: total % 12 };
}

export const ftInToCm = (ft: number, inch: number) => Math.round((ft * 12 + inch) * CM_PER_IN * 10) / 10;
export const cmToIn = (cm: number) => Math.round((cm / CM_PER_IN) * 10) / 10;
export const inToCm = (inch: number) => Math.round(inch * CM_PER_IN * 10) / 10;

export function formatHeight(cm: number, unit: LengthUnit): string {
  if (unit === "cm") return `${Math.round(cm)} cm`;
  const { ft, inch } = cmToFtIn(cm);
  return `${ft} ft ${inch} in`;
}

export const formatWaist = (cm: number, unit: LengthUnit) => (unit === "cm" ? `${Math.round(cm)} cm` : `${cmToIn(cm)} in`);
