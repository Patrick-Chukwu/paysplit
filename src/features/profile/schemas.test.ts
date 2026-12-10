import { describe, expect, it } from "vitest";
import { changePasswordFormSchema, personalDetailsFormSchema, profileResponseSchema } from "./schemas";
import { apiProfile } from "@/test/fixtures/profile";

const details = { firstName: " Ada ", lastName: "Obi", countryCode: "NG", phoneNumber: "0803 456 7890", hasSavedPhone: true };

describe("personalDetailsFormSchema", () => {
  it("trims names and sends the phone in international format", () => {
    expect(personalDetailsFormSchema.parse(details)).toEqual({ firstName: "Ada", lastName: "Obi", phoneNumber: "+2348034567890" });
  });

  it("leaves a blank phone out when none is saved", () => {
    expect(personalDetailsFormSchema.parse({ ...details, phoneNumber: "", hasSavedPhone: false })).toEqual({ firstName: "Ada", lastName: "Obi" });
  });

  it("does not let a saved phone be blanked, since the API cannot remove it", () => {
    const result = personalDetailsFormSchema.safeParse({ ...details, phoneNumber: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ["phoneNumber"], message: "Enter your mobile phone number." });
  });

  it("checks the number against the country chosen at KYC", () => {
    const result = personalDetailsFormSchema.safeParse({ ...details, phoneNumber: "123" });
    expect(result.error?.issues[0]?.path).toEqual(["phoneNumber"]);
  });
});

describe("changePasswordFormSchema", () => {
  const valid = { currentPassword: "Old@pass1", newPassword: "New@pass2", confirmPassword: "New@pass2" };

  it("accepts a new password that meets the rules and matches", () => {
    expect(changePasswordFormSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    [{ ...valid, newPassword: "weak", confirmPassword: "weak" }, "newPassword"],
    [{ ...valid, confirmPassword: "New@pass3" }, "confirmPassword"],
    [{ ...valid, newPassword: "Old@pass1", confirmPassword: "Old@pass1" }, "newPassword"],
  ])("flags %j on %s", (values, field) => {
    const result = changePasswordFormSchema.safeParse(values);
    expect(result.error?.issues.map((issue) => issue.path[0])).toContain(field);
  });
});

describe("profileResponseSchema", () => {
  it("parses the sandbox profile and strips internal user fields", () => {
    const parsed = profileResponseSchema.parse(apiProfile);
    expect(parsed.user).not.toHaveProperty("roleId");
    expect(parsed.user).not.toHaveProperty("role");
    expect(parsed).not.toHaveProperty("onboarding");
    expect(parsed.accountId).toBe("USER00000001");
  });
});
