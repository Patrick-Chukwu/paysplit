import type { KycStatusResponse } from "./types";

/** The one set of verification states the UI shows, whatever the API calls them. */
export type VerificationState =
  | "not_started"
  | "in_progress"
  | "pending_review"
  | "action_required"
  | "approved"
  | "rejected";

/*
 * API values confirmed from sandbox responses and the spec. Only "not_started"
 * has been returned so far, and "approved" appears in the spec's descriptions.
 * Add values here as they are confirmed.
 */
const KNOWN_STATUSES: Record<string, VerificationState> = {
  not_started: "not_started",
  // Seen on the sandbox account after a failed identity check, alongside identityStatus "failed".
  action_required: "action_required",
  approved: "approved",
};

/**
 * Maps one API status string to a VerificationState. Unconfirmed values are
 * read cautiously by keyword, and nothing but the exact "approved" value can
 * ever be approved, so an unexpected status never unlocks money movement.
 */
export function toVerificationState(raw: string | null | undefined): VerificationState {
  const value = (raw ?? "").trim().toLowerCase();
  if (value === "") {
    return "not_started";
  }
  const known = KNOWN_STATUSES[value];
  if (known) {
    return known;
  }
  if (/review|pending|processing|submitted/.test(value)) {
    return "pending_review";
  }
  if (/reject|denied|blocked|locked/.test(value)) {
    return "rejected";
  }
  if (/fail|retry|action|mismatch|expired/.test(value)) {
    return "action_required";
  }
  return "in_progress";
}

/**
 * The user's overall verification state from GET /kyc/status. The overall
 * status leads; a failed step with attempts left asks the user to act, and
 * one with none left and no retry time is rejected.
 */
export function deriveVerificationState(kyc: KycStatusResponse): VerificationState {
  const overall = toVerificationState(kyc.kycStatus);
  if (overall === "approved" || overall === "rejected" || overall === "pending_review") {
    return overall;
  }

  for (const step of [kyc.steps.identity, kyc.steps.liveness]) {
    const stepState = toVerificationState(step.status);
    if (stepState === "pending_review" || stepState === "rejected") {
      return stepState;
    }
    if (step.failureReason !== null || stepState === "action_required") {
      return step.attemptsRemaining === 0 && step.retryAvailableAt === null ? "rejected" : "action_required";
    }
  }

  if (overall !== "not_started") {
    return overall;
  }
  const started =
    kyc.steps.profile.completed ||
    toVerificationState(kyc.steps.identity.status) !== "not_started" ||
    toVerificationState(kyc.steps.liveness.status) !== "not_started";
  return started ? "in_progress" : "not_started";
}

type VerificationCopy = { label: string; description: string };

/** The words shown for each state, shared by the badge, the banner and the gating hook. */
export const VERIFICATION_COPY: Record<VerificationState, VerificationCopy> = {
  not_started: {
    label: "Not verified",
    description: "Verify your identity to start splitting your salary and get a dedicated account number.",
  },
  in_progress: {
    label: "In progress",
    description: "Finish verifying your identity to start splitting your salary.",
  },
  pending_review: {
    label: "Pending review",
    description: "We are reviewing your details. This usually takes a few minutes; we will let you know when it is done.",
  },
  action_required: {
    label: "Action required",
    description: "We could not verify one of your details. Check them and try again.",
  },
  approved: {
    label: "Verified",
    description: "Your identity is verified.",
  },
  rejected: {
    label: "Not approved",
    description: "We could not verify your identity, and no attempts are left. Contact support to continue.",
  },
};

export type VerificationNextStep = { href: string; label: string };

/**
 * Where a user in this state should go next, or null when there is nothing
 * to do in the app (approved, or rejected with no attempts left).
 */
export function verificationNextStep(state: VerificationState): VerificationNextStep | null {
  switch (state) {
    case "approved":
    case "rejected":
      return null;
    case "pending_review":
      return { href: "/onboarding", label: "View verification status" };
    case "not_started":
      return { href: "/onboarding", label: "Start verification" };
    default:
      return { href: "/onboarding", label: "Continue verification" };
  }
}
