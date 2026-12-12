import type { Onboarding } from "@/features/auth/types";
import type { KycStatusResponse } from "./types";
import { deriveVerificationState, type VerificationState } from "./verification";

export type WizardStepId = "profile" | "identity" | "liveness" | "income";

export const WIZARD_STEPS: readonly { id: WizardStepId; title: string; description: string }[] = [
  { id: "profile", title: "Profile Basics", description: "Country and phone number" },
  { id: "identity", title: "Identity Verification", description: "Government-issued ID" },
  { id: "liveness", title: "Biometrics Liveness", description: "A quick selfie" },
  { id: "income", title: "Salary Income Source", description: "Employer, salary and payday" },
];

/** The KYC steps in the order the API's `currentStep` moves through them. */
const KYC_STEP_ORDER: readonly WizardStepId[] = ["profile", "identity", "liveness"];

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
 * by its own flag, identity once `currentStep` has moved past it, liveness
 * once KYC is complete, and income once the salary date is set. The user
 * resumes at the first step not done and is never sent back to a done one.
 */
export function getWizardPosition(kyc: KycStatusResponse, onboarding: Onboarding): WizardPosition {
  const verification = deriveVerificationState(kyc);
  const kycDone = onboarding.progress.kycCompleted || verification === "approved";
  const currentIndex = kyc.currentStep ? KYC_STEP_ORDER.indexOf(kyc.currentStep as WizardStepId) : -1;
  const isPast = (step: WizardStepId) => currentIndex > KYC_STEP_ORDER.indexOf(step);

  const completed = new Set<WizardStepId>();
  if (kycDone || kyc.steps.profile.completed || isPast("profile")) completed.add("profile");
  if (kycDone || isPast("identity")) completed.add("identity");
  if (kycDone) completed.add("liveness");
  if (onboarding.setupChecklist.salaryDateSet) completed.add("income");

  if (!kycDone && verification === "pending_review") {
    return { kind: "pending_review", completed, verification };
  }
  if (!kycDone && verification === "rejected") {
    return { kind: "rejected", completed, verification };
  }

  const next = WIZARD_STEPS.find((step) => !completed.has(step.id));
  return next ? { kind: "step", step: next.id, completed, verification } : { kind: "complete", completed, verification };
}
