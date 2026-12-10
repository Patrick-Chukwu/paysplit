import { describe, expect, it } from "vitest";
import { kycStatus, onboarding } from "@/test/fixtures/kyc";
import { getWizardPosition } from "./wizard";

function completedSteps(position: ReturnType<typeof getWizardPosition>) {
  return [...position.completed].sort();
}

describe("getWizardPosition", () => {
  it("starts a new account at the profile step", () => {
    const position = getWizardPosition(kycStatus(), onboarding());
    expect(position).toMatchObject({ kind: "step", step: "profile" });
    expect(completedSteps(position)).toEqual([]);
  });

  it("resumes at identity once the profile is saved", () => {
    const position = getWizardPosition(kycStatus({ profile: { completed: true }, currentStep: "identity" }), onboarding());
    expect(position).toMatchObject({ kind: "step", step: "identity" });
    expect(completedSteps(position)).toEqual(["profile"]);
  });

  it("resumes at liveness once the API moves past identity", () => {
    const position = getWizardPosition(kycStatus({ profile: { completed: true }, currentStep: "liveness" }), onboarding());
    expect(position).toMatchObject({ kind: "step", step: "liveness" });
    expect(completedSteps(position)).toEqual(["identity", "profile"]);
  });

  it("treats steps before currentStep as done even if a flag lags behind", () => {
    const position = getWizardPosition(kycStatus({ profile: { completed: false }, currentStep: "liveness" }), onboarding());
    expect(position).toMatchObject({ kind: "step", step: "liveness" });
  });

  it("moves on to income when KYC is complete", () => {
    const position = getWizardPosition(kycStatus({ kycStatus: "approved", currentStep: null }), onboarding({ kycCompleted: true }));
    expect(position).toMatchObject({ kind: "step", step: "income" });
    expect(completedSteps(position)).toEqual(["identity", "liveness", "profile"]);
  });

  it("never sends the user back to a KYC step once KYC is complete", () => {
    // The steps may look unfinished, but onboarding says KYC is done.
    const position = getWizardPosition(kycStatus({ currentStep: "profile" }), onboarding({ kycCompleted: true }));
    expect(position).toMatchObject({ kind: "step", step: "income" });
  });

  it("is complete when KYC and income are both done", () => {
    const position = getWizardPosition(
      kycStatus({ kycStatus: "approved", currentStep: null }),
      onboarding({ kycCompleted: true, salaryDateSet: true }),
    );
    expect(position.kind).toBe("complete");
  });

  it("does not ask for income before KYC, even when income is already saved", () => {
    const position = getWizardPosition(kycStatus({ profile: { completed: true }, currentStep: "identity" }), onboarding({ salaryDateSet: true }));
    expect(position).toMatchObject({ kind: "step", step: "identity" });
    expect(completedSteps(position)).toEqual(["income", "profile"]);
  });

  it("waits while liveness is pending review instead of asking for it again", () => {
    const position = getWizardPosition(
      kycStatus({ profile: { completed: true }, currentStep: "liveness", liveness: { status: "pending_review" } }),
      onboarding(),
    );
    expect(position).toMatchObject({ kind: "pending_review", verification: "pending_review" });
  });

  it("stops when verification is rejected", () => {
    const position = getWizardPosition(
      kycStatus({ currentStep: "identity", identity: { failureReason: "NAME_MISMATCH", attemptsRemaining: 0, retryAvailableAt: null } }),
      onboarding(),
    );
    expect(position.kind).toBe("rejected");
  });

  it("keeps the user on a failed step that still has attempts left", () => {
    const position = getWizardPosition(
      kycStatus({
        profile: { completed: true },
        currentStep: "identity",
        identity: { status: "failed", failureReason: "NAME_MISMATCH", attemptsRemaining: 2 },
      }),
      onboarding(),
    );
    expect(position).toMatchObject({ kind: "step", step: "identity", verification: "action_required" });
  });

  it("falls back to the profile flag when currentStep is an unknown value", () => {
    const position = getWizardPosition(kycStatus({ profile: { completed: true }, currentStep: "something_new" }), onboarding());
    expect(position).toMatchObject({ kind: "step", step: "identity" });
  });
});
