"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { queryKeys } from "@/lib/query-keys";
import { useFormErrors } from "@/lib/use-form-errors";
import { getCurrentSession, logout } from "./api";
import { toAuthFormError, type AuthAction } from "./errors";

/**
 * Counts down until another verification code may be requested. Seed it with
 * the signup response's `resendAvailableInSeconds`, and call `restart` after
 * each resend. The end time is fixed when it starts, so a throttled background
 * tab still shows the right time when it wakes.
 */
export function useResendCooldown(initialSeconds: number) {
  const [endsAt, setEndsAt] = useState(() => Date.now() + initialSeconds * 1000);
  const [now, setNow] = useState(() => Date.now());

  const secondsLeft = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    if (secondsLeft === 0) {
      return;
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const restart = useCallback((seconds: number) => {
    const startedAt = Date.now();
    setNow(startedAt);
    setEndsAt(startedAt + seconds * 1000);
  }, []);

  return { secondsLeft, canResend: secondsLeft === 0, restart };
}

/** Shows a failed auth request on its form, worded for the action that failed. */
export function useAuthFormErrors<TValues extends FieldValues, TTransformed = TValues>(
  form: UseFormReturn<TValues, unknown, TTransformed>,
  action: AuthAction,
) {
  const toMessage = useCallback((error: unknown) => toAuthFormError(error, action), [action]);
  return useFormErrors(form, toMessage);
}

/** The signed-in user and their onboarding state. */
export function useCurrentSession() {
  return useQuery({ queryKey: queryKeys.auth.me(), queryFn: ({ signal }) => getCurrentSession(signal) });
}

/**
 * Signs out: the API revokes the user's tokens on every device and the route
 * handler clears the session cookie. Then every cached query is cancelled and
 * dropped, and the browser loads sign-in fresh, so no account data stays in
 * memory and no mounted query, such as the bell's poll, fires again. It runs
 * even if the API call fails, because the cookie is cleared regardless.
 */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSettled: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      window.location.replace("/sign-in");
    },
  });
}
