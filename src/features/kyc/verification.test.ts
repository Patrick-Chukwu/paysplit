import { describe, expect, it } from "vitest";
import { kycStatus } from "@/test/fixtures/kyc";
import { deriveVerificationState, toVerificationState, verificationNextStep } from "./verification";

describe("toVerificationState", () => {
  it.each([
    ["not_started", "not_started"],
    ["action_required", "action_required"],
    ["approved", "approved"],
    ["APPROVED", "approved"],
    ["", "not_started"],
    [null, "not_started"],
    [undefined, "not_started"],
  ] as const)("maps the confirmed value %j to %s", (raw, expected) => {
    expect(toVerificationState(raw)).toBe(expected);
  });

  it.each([
    ["pending_review", "pending_review"],
    ["in_review", "pending_review"],
    ["pending", "pending_review"],
    ["submitted", "pending_review"],
    ["rejected", "rejected"],
    ["locked", "rejected"],
    ["failed", "action_required"],
    ["retry_required", "action_required"],
    ["in_progress", "in_progress"],
    ["something_new", "in_progress"],
  ] as const)("reads the unconfirmed value %j cautiously as %s", (raw, expected) => {
    expect(toVerificationState(raw)).toBe(expected);
  });

  it.each(["verified", "approved_pending_review", "pending_approval", "auto_approved_later", "success"])(
    "never treats %j as approved",
    (raw) => {
      expect(toVerificationState(raw)).not.toBe("approved");
    },
  );
});

describe("deriveVerificationState", () => {
  it("is not started for a fresh account, as the sandbox returns it", () => {
    expect(deriveVerificationState(kycStatus())).toBe("not_started");
  });

  it("is in progress once the profile is saved", () => {
    expect(deriveVerificationState(kycStatus({ profile: { completed: true }, currentStep: "identity" }))).toBe("in_progress");
  });

  it("is approved only when the overall status is approved", () => {
    expect(deriveVerificationState(kycStatus({ kycStatus: "approved" }))).toBe("approved");
  });

  it("shows a step under review as pending, never approved", () => {
    const kyc = kycStatus({ profile: { completed: true }, liveness: { status: "pending_review" } });
    expect(deriveVerificationState(kyc)).toBe("pending_review");
  });

  it("asks the user to act when a step failed and attempts remain", () => {
    const kyc = kycStatus({ identity: { status: "failed", failureReason: "NAME_MISMATCH", attemptsRemaining: 2 } });
    expect(deriveVerificationState(kyc)).toBe("action_required");
  });

  it("still asks the user to act when attempts ran out but a retry time is set", () => {
    const kyc = kycStatus({
      identity: { failureReason: "NAME_MISMATCH", attemptsRemaining: 0, retryAvailableAt: "2026-12-11T00:00:00Z" },
    });
    expect(deriveVerificationState(kyc)).toBe("action_required");
  });

  it("is rejected when a step failed with no attempts and no retry left", () => {
    const kyc = kycStatus({ liveness: { failureReason: "FACE_MISMATCH", attemptsRemaining: 0, retryAvailableAt: null } });
    expect(deriveVerificationState(kyc)).toBe("rejected");
  });
});

describe("verificationNextStep", () => {
  it("points everyone who can still act at onboarding", () => {
    expect(verificationNextStep("not_started")).toEqual({ href: "/onboarding", label: "Start verification" });
    expect(verificationNextStep("action_required")?.href).toBe("/onboarding");
    expect(verificationNextStep("pending_review")?.label).toBe("View verification status");
  });

  it("has no next step when approved or rejected", () => {
    expect(verificationNextStep("approved")).toBeNull();
    expect(verificationNextStep("rejected")).toBeNull();
  });
});
