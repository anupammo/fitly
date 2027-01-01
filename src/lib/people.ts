"use client";
// The Google accounts that share this family (name, email, photo), loaded once per session so
// avatars can show each linked person's current picture and profiles can be linked to the right one.
import { useSyncExternalStore } from "react";
import { familyPeople, type FamilyPerson } from "./sync";

type State = { owner: boolean; people: FamilyPerson[] } | null;
let state: State = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

export function loadPeople(force = false): Promise<void> {
  if (loading && !force) return loading;
  loading = familyPeople()
    .then((r) => {
      state = r;
      listeners.forEach((f) => f());
    })
    .catch(() => {});
  return loading;
}

export function clearPeople() {
  state = null;
  loading = null;
  listeners.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};

export function usePeople(): State {
  return useSyncExternalStore(subscribe, () => state, () => null);
}

export const personFor = (st: State, account: string | undefined) => (account ? st?.people.find((p) => p.id === account) : undefined);
