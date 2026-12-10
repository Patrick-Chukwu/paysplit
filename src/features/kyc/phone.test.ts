import { describe, expect, it } from "vitest";
import { toNationalNumber, validatePhoneNumber } from "./phone";

describe("validatePhoneNumber", () => {
  it.each([
    ["NG", "803 456 7890", "+2348034567890"],
    ["NG", "08034567890", "+2348034567890"],
    ["NG", "+234 803 456 7890", "+2348034567890"],
    ["NG", "2348034567890", "+2348034567890"],
    ["NG", "0703-456-7890", "+2347034567890"],
    ["NG", "(0)913 456 7890", "+2349134567890"],
    ["GH", "024 123 4567", "+233241234567"],
    ["KE", "0712 345 678", "+254712345678"],
    ["KE", "+254 112 345 678", "+254112345678"],
    ["ZA", "071 234 5678", "+27712345678"],
    ["GB", "07400 123456", "+447400123456"],
    ["GB", "+44 7400 123456", "+447400123456"],
    ["US", "(201) 555-0123", "+12015550123"],
    ["US", "+1 201 555 0123", "+12015550123"],
    ["US", "1 201 555 0123", "+12015550123"],
  ])("accepts %s %j as %s", (country, input, e164) => {
    expect(validatePhoneNumber(country, input)).toEqual({ ok: true, e164 });
  });

  it.each([
    ["NG", "803 456 789", "too short"],
    ["NG", "803 456 78901", "too long"],
    ["NG", "0603 456 7890", "not a mobile range"],
    ["NG", "+44 7400 123456", "another country's code"],
    ["GH", "034 123 4567", "not a Ghana mobile prefix"],
    ["GB", "020 7946 0018", "a London landline"],
    ["US", "(101) 555-0123", "an area code starting with 1"],
    ["ZA", "011 234 5678", "a Johannesburg landline"],
  ])("rejects %s %j (%s)", (country, input) => {
    expect(validatePhoneNumber(country, input)).toMatchObject({ ok: false });
  });

  it("explains the format with an example for the country", () => {
    expect(validatePhoneNumber("NG", "12345")).toEqual({ ok: false, message: "Enter a valid mobile number, like 803 456 7890." });
  });

  it("says when the number belongs to a different country", () => {
    expect(validatePhoneNumber("NG", "+44 7400 123456")).toEqual({
      ok: false,
      message: "This number is not from the country you chose. Numbers there start with +234.",
    });
  });

  it("rejects letters and empty input with their own messages", () => {
    expect(validatePhoneNumber("NG", "")).toEqual({ ok: false, message: "Enter your mobile phone number." });
    expect(validatePhoneNumber("NG", "0803 CALL ME")).toEqual({
      ok: false,
      message: "Use digits only, with spaces or dashes if you like.",
    });
  });

  it("accepts any plausible international number for a country without local rules", () => {
    expect(validatePhoneNumber("FR", "+33 6 12 34 56 78")).toEqual({ ok: true, e164: "+33612345678" });
    expect(validatePhoneNumber("FR", "123")).toMatchObject({ ok: false });
  });
});

describe("toNationalNumber", () => {
  it("drops the country's dial code from a stored number", () => {
    expect(toNationalNumber("NG", "+2348034567890")).toBe("8034567890");
  });

  it("keeps numbers from elsewhere, or for a country without a rule, as they are", () => {
    expect(toNationalNumber("NG", "+447400123456")).toBe("+447400123456");
    expect(toNationalNumber("", "+2348034567890")).toBe("+2348034567890");
  });

  it("reads back as the same number", () => {
    const national = toNationalNumber("NG", "+2348034567890");
    expect(validatePhoneNumber("NG", national)).toEqual({ ok: true, e164: "+2348034567890" });
  });
});
