import { describe, expect, it } from "vitest";
import { getPostAuthPath } from "./redirect";

describe("getPostAuthPath", () => {
  it("sends users with KYC to do to onboarding, even with a next page", () => {
    expect(getPostAuthPath({ nextStep: "kyc" })).toBe("/onboarding");
    expect(getPostAuthPath({ nextStep: "kyc" }, "/split-rules")).toBe("/onboarding");
  });

  it("sends everyone else to the dashboard", () => {
    expect(getPostAuthPath({ nextStep: "setup" })).toBe("/dashboard");
  });

  it("returns to the page the user was sent away from", () => {
    expect(getPostAuthPath({ nextStep: "setup" }, "/destinations?tab=wallets")).toBe("/destinations?tab=wallets");
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "dashboard"])(
    "ignores a next value that leaves the site: %s",
    (next) => {
      expect(getPostAuthPath({ nextStep: "setup" }, next)).toBe("/dashboard");
    },
  );
});
