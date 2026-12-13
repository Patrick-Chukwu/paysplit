import type { Onboarding } from "@/features/auth/types";
import type { KycStatusResponse } from "./types";
import { deriveVerificationState, type VerificationState } from "./verification";

export type WizardStepId = "profile" | "identity" | "liveness";

/** The KYC steps, in the order the API's `currentStep` moves through them. */
export const WIZARD_STEPS: readonly { id: WizardStepId; title: string }[] = [
  { id: "profile", title: "Profile Basics" },
  { id: "identity", title: "Identity Verification" },
  { id: "liveness", title: "Biometrics Liveness" },
];

const STEP_ORDER = WIZARD_STEPS.map((step) => step.id);

export type WizardPosition =
  | { kind: "step"; step: WizardStepId; completed: ReadonlySet<WizardStepId>; verification: VerificationState }
  /** Liveness was submitted and is being checked: wait, do not ask for anything. */
  | { kind: "pending_review"; completed: ReadonlySet<WizardStepId>; verification: VerificationState }
  /** Verification failed with no attempts left; the wizard cannot continue. */
  | { kind: "rejected"; completed: ReadonlySet<WizardStepId>; verification: VerificationState }
  | { kind: "complete"; completed: ReadonlySet<WizardStepId>; verification: VerificationState };

/**
 * Works out where the onboarding wizard resumes, from GET /kyc/status and
 * GET /setup/progress. A step counts as done when the API says so: profile
 * by its own flag, identity once `currentStep` has moved past it, and
 * liveness once KYC is complete. The user resumes at the first step not done.
 */
export function getWizardPosition(kyc: KycStatusResponse, onboarding: Onboarding): WizardPosition {
  const verification = deriveVerificationState(kyc);
  const kycDone = onboarding.progress.kycCompleted || verification === "approved";
  const currentIndex = kyc.currentStep ? STEP_ORDER.indexOf(kyc.currentStep as WizardStepId) : -1;
  const isPast = (step: WizardStepId) => currentIndex > STEP_ORDER.indexOf(step);

  const completed = new Set<WizardStepId>();
  if (kycDone || kyc.steps.profile.completed || isPast("profile")) completed.add("profile");
  if (kycDone || isPast("identity")) completed.add("identity");
  if (kycDone) completed.add("liveness");

  if (!kycDone && verification === "pending_review") {
    return { kind: "pending_review", completed, verification };
  }
  if (!kycDone && verification === "rejected") {
    return { kind: "rejected", completed, verification };
  }

  const next = WIZARD_STEPS.find((step) => !completed.has(step.id));
  return next ? { kind: "step", step: next.id, completed, verification } : { kind: "complete", completed, verification };
}

/** The step before this one, or null for the first. */
export function previousStep(step: WizardStepId): WizardStepId | null {
  return STEP_ORDER[STEP_ORDER.indexOf(step) - 1] ?? null;
}
