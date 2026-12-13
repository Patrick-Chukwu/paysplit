import type { Onboarding } from "@/features/auth/types";
import type { KycStatusResponse } from "@/features/kyc/types";
import { apiOnboarding } from "./auth";

/*
 * GET /kyc/status as the sandbox returned it for an account that had not
 * started KYC, with helpers to change one part at a time.
 */

export function kycStatus(overrides: {
  kycStatus?: string;
  currentStep?: string | null;
  profile?: Partial<KycStatusResponse["steps"]["profile"]>;
  identity?: Partial<KycStatusResponse["steps"]["identity"]>;
  liveness?: Partial<KycStatusResponse["steps"]["liveness"]>;
  onboarding?: Onboarding;
} = {}): KycStatusResponse {
  return {
    kycStatus: overrides.kycStatus ?? "not_started",
    currentStep: overrides.currentStep === undefined ? "profile" : overrides.currentStep,
    steps: {
      profile: { completed: false, countryCode: null, phoneNumber: null, currencyCode: null, ...overrides.profile },
      identity: {
        status: "not_started",
        region: null,
        method: null,
        maskedIdNumber: null,
        failureReason: null,
        attemptsRemaining: 3,
        retryAvailableAt: null,
        ...overrides.identity,
      },
      liveness: {
        status: "not_started",
        failureReason: null,
        attemptsRemaining: 5,
        retryAvailableAt: null,
        ...overrides.liveness,
      },
    },
    onboarding: overrides.onboarding ?? onboarding(),
  };
}

export function onboarding(overrides: { kycCompleted?: boolean; salaryDateSet?: boolean } = {}): Onboarding {
  return {
    ...apiOnboarding,
    setupChecklist: { ...apiOnboarding.setupChecklist, salaryDateSet: overrides.salaryDateSet ?? false },
    progress: { ...apiOnboarding.progress, kycCompleted: overrides.kycCompleted ?? false },
  };
}

/** GET /kyc/countries, trimmed to Nigeria. */
export const apiCountries = [
  { code: "NG", name: "Nigeria", dialCode: "+234", currency: "NGN", region: "nigeria", methods: ["bvn", "nin"] },
];
