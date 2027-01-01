"use client";

// Keeps the sample data in this browser, so all four parts of the app see the same bookings.
// Replaced by server queries and actions when the database exists.
import { useSyncExternalStore } from "react";
import { RuleError, sweep } from "./rules";
import { addBanners, policyDefaults, seed, seedKinds, seedLoungePairs } from "./seed";
import { dayOf } from "./time";
import type { Lounge, State } from "./types";

const KEY = "mad-beauty-demo-7";
const seedMarks: Record<string, Lounge["mark"]> = { mija: "mija", asia: "asia", nest: "nest" };
type Snapshot = { state: State; now: number };
let current: Snapshot | null = null;
const listeners = new Set<() => void>();

function publish(state: State, save: boolean) {
  current = { state, now: Date.now() };
  if (save) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Private windows can refuse storage. The demo still works until the page closes.
    }
  }
  listeners.forEach((l) => l());
}

function read(): State | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
    if (!saved) return null;
    saved.settings = { ...policyDefaults(saved.day), ...saved.settings };
    // Sample data saved before the lounges had marks
    for (const l of saved.lounges) l.mark ??= seedMarks[l.id] ?? "";
    saved.kinds ??= seedKinds();
    saved.wording ??= {};
    saved.loungePairs ??= seedLoungePairs();
    addBanners(saved);
    saved.day = dayOf(Date.now());
    return saved;
  } catch {
    return null;
  }
}

function snapshot(): Snapshot | null {
  if (!current) {
    const saved = read();
    current = { state: saved ?? seed(Date.now()), now: Date.now() };
    if (!saved) queueMicrotask(() => publish(current!.state, true));
  }
  return current;
}

/** A copy of the latest saved state, so that two open tabs never overwrite each other. */
const latest = () => read() ?? structuredClone(snapshot()!.state);

let timer = 0;
function tick() {
  const next = latest();
  publish(next, sweep(next, Date.now()));
}
const onStorage = (e: StorageEvent) => {
  if (e.key !== KEY) return;
  const saved = read();
  if (saved) publish(saved, false);
};

function subscribe(listener: () => void) {
  if (!listeners.size) {
    timer = window.setInterval(tick, 1000);
    window.addEventListener("storage", onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
    }
  };
}

/** Null on the server and during hydration. <DemoGate> waits for it. */
export const useSnapshot = () => useSyncExternalStore(subscribe, snapshot, () => null);

export function useDemo() {
  const snap = useSnapshot();
  if (!snap) throw new Error("useDemo needs a <DemoGate> above it");
  return snap;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/** Runs a rule on a copy. Nothing is saved if the rule refuses. */
export function run<T>(rule: (s: State, now: number) => T): Result<T> {
  const next = latest();
  try {
    const value = rule(next, Date.now());
    publish(next, true);
    return { ok: true, value };
  } catch (e) {
    if (e instanceof RuleError) return { ok: false, error: e.message };
    throw e;
  }
}

/** Starts the sample data over. Returns a way to bring back what was there. */
export function resetDemo() {
  const before = latest();
  publish(seed(Date.now()), true);
  return () => publish(before, true);
}
