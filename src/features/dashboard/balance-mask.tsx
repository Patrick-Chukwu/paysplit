"use client";

import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import { formatKobo } from "@/lib/money";

const STORAGE_KEY = "paysplit.dashboard.hideAmounts";
const listeners = new Set<() => void>();
// Used only where storage is blocked, for example in some private windows, so the toggle still works for the visit.
let fallback = false;

function readHidden(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return fallback;
  }
}

function setHidden(hidden: boolean) {
  fallback = hidden;
  try {
    window.localStorage.setItem(STORAGE_KEY, hidden ? "1" : "0");
  } catch {
    // The choice still applies for this visit; it just is not remembered.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

type BalanceMask = { hidden: boolean; setHidden: (hidden: boolean) => void };

const BalanceMaskContext = createContext<BalanceMask>({ hidden: false, setHidden: () => undefined });

/**
 * Whether the dashboard's amounts are hidden, remembered in localStorage.
 * Server rendering and hydration always show amounts, then the saved choice
 * applies.
 */
export function BalanceMaskProvider({ children }: { children: ReactNode }) {
  const hidden = useSyncExternalStore(subscribe, readHidden, () => false);
  return <BalanceMaskContext.Provider value={{ hidden, setHidden }}>{children}</BalanceMaskContext.Provider>;
}

export function useBalanceMask(): BalanceMask {
  return useContext(BalanceMaskContext);
}

/** Formats kobo as naira, or as dots while amounts are hidden. For SVG text and other places that cannot hold markup. */
export function useMaskedFormat(): (kobo: number) => string {
  const { hidden } = useBalanceMask();
  return useCallback((kobo: number) => (hidden ? "₦••••" : formatKobo(kobo)), [hidden]);
}

/** An amount that is masked with the others; screen readers hear "hidden" rather than the dots. */
export function Amount({ kobo, prefix = "" }: { kobo: number; prefix?: string }) {
  const { hidden } = useBalanceMask();
  if (hidden) {
    return (
      <>
        <span aria-hidden="true">₦••••</span>
        <span className="sr-only">hidden</span>
      </>
    );
  }
  return (
    <>
      {prefix}
      {formatKobo(kobo)}
    </>
  );
}
