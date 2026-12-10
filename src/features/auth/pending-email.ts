"use client";

import { useSyncExternalStore } from "react";

/**
 * Carries the email between the steps of sign-up and password reset. It is
 * kept in sessionStorage rather than the URL, so the address does not end up
 * in browser history, server logs or analytics.
 */
export type PendingFlow = "sign-up" | "reset";

/**
 * /auth/password/forgot does not say when another code may be sent, unlike
 * sign-up's resend, so the reset screen waits this long between requests.
 */
export const RESET_CODE_COOLDOWN_SECONDS = 60;

type PendingEmail = { email: string; resendAvailableAt: number };

const storageKey = (flow: PendingFlow) => `paysplit.pending.${flow}`;
const listeners = new Set<() => void>();
const snapshots = new Map<string, { raw: string | null; value: PendingEmail | null }>();

function read(flow: PendingFlow): PendingEmail | null {
  const key = storageKey(flow);
  const raw = window.sessionStorage.getItem(key);
  const cached = snapshots.get(key);
  // useSyncExternalStore needs the same object back while nothing has changed.
  if (cached && cached.raw === raw) {
    return cached.value;
  }
  let value: PendingEmail | null = null;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as PendingEmail).email === "string" &&
      typeof (parsed as PendingEmail).resendAvailableAt === "number"
    ) {
      value = parsed as PendingEmail;
    }
  } catch {
    value = null;
  }
  snapshots.set(key, { raw, value });
  return value;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Remembers the email for the next step, and when the next code may be requested. */
export function savePendingEmail(flow: PendingFlow, email: string, resendInSeconds: number): void {
  const value: PendingEmail = { email, resendAvailableAt: Date.now() + resendInSeconds * 1000 };
  window.sessionStorage.setItem(storageKey(flow), JSON.stringify(value));
  listeners.forEach((listener) => listener());
}

export function clearPendingEmail(flow: PendingFlow): void {
  window.sessionStorage.removeItem(storageKey(flow));
  listeners.forEach((listener) => listener());
}

/**
 * Reads the pending email. Returns `undefined` during server rendering and
 * hydration, then the stored value, or `null` when the user arrived without
 * starting the flow.
 */
export function usePendingEmail(flow: PendingFlow): PendingEmail | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => read(flow),
    () => undefined,
  );
}
