"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { queryKeys } from "@/lib/query-keys";
import { useFormErrors } from "@/lib/use-form-errors";
import { getCountries, getKycStatus, getSetupProgress } from "./api";
import { toKycFormError, type KycAction } from "./errors";
import { deriveVerificationState, VERIFICATION_COPY, verificationNextStep, type VerificationState } from "./verification";

export function useKycStatus() {
  return useQuery({ queryKey: queryKeys.kyc.status(), queryFn: ({ signal }) => getKycStatus(signal) });
}

export function useSetupProgress() {
  return useQuery({ queryKey: queryKeys.setup.progress(), queryFn: ({ signal }) => getSetupProgress(signal) });
}

export function useCountries() {
  // The list rarely changes, so it is cached for the whole session.
  return useQuery({ queryKey: queryKeys.kyc.countries(), queryFn: ({ signal }) => getCountries(signal), staleTime: Infinity });
}

/** The user's verification state, or undefined while it loads. */
export function useVerificationState(): VerificationState | undefined {
  const { data } = useKycStatus();
  return data ? deriveVerificationState(data) : undefined;
}

export type TransactPermission = {
  isLoading: boolean;
  canTransact: boolean;
  /** Why the action is unavailable, written for the user; null when allowed. */
  reason: string | null;
  /** Where to go to unlock it; null when allowed or when there is no next step. */
  nextStep: { href: string; label: string } | null;
};

/**
 * Whether the user may move money, and if not, why and where to go next.
 * The backend enforces KYC gating; this mirrors it so restricted actions are
 * disabled with an explanation instead of failing. Only an approved
 * verification allows money movement: pending review never does.
 */
export function useCanTransact(): TransactPermission {
  const { data, isPending, isError } = useKycStatus();
  if (isPending) {
    return { isLoading: true, canTransact: false, reason: null, nextStep: null };
  }
  if (isError || !data) {
    return {
      isLoading: false,
      canTransact: false,
      reason: "We could not check your verification status. Refresh the page to try again.",
      nextStep: null,
    };
  }
  const state = deriveVerificationState(data);
  return state === "approved"
    ? { isLoading: false, canTransact: true, reason: null, nextStep: null }
    : { isLoading: false, canTransact: false, reason: VERIFICATION_COPY[state].description, nextStep: verificationNextStep(state) };
}

/** Shows a failed onboarding request on its form, worded for the step that failed. */
export function useKycFormErrors<TValues extends FieldValues, TTransformed = TValues>(
  form: UseFormReturn<TValues, unknown, TTransformed>,
  action: KycAction,
) {
  const toMessage = useCallback((error: unknown) => toKycFormError(error, action), [action]);
  return useFormErrors(form, toMessage);
}

/**
 * Refetches everything that a finished onboarding step changes. The wizard
 * reads its position from these queries, so this is what moves it on.
 */
export function useRefreshOnboarding() {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.kyc.status() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.setup.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() }),
      ]),
    [queryClient],
  );
}
