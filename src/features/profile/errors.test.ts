import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import { toProfileFormError } from "./errors";

describe("toProfileFormError", () => {
  it.each([
    [new ApiError(409, "NAME_LOCKED", "x"), "personal-details", undefined],
    [new ApiError(422, "INVALID_PHONE", "x"), "personal-details", "phoneNumber"],
    [new ApiError(401, "INVALID_CURRENT_PASSWORD", "x"), "change-password", "currentPassword"],
    [new ApiError(409, "PASSWORD_UNCHANGED", "x"), "change-password", "newPassword"],
  ] as const)("places %s for %s on %s", (error, action, field) => {
    expect(toProfileFormError(error, action).field).toBe(field);
  });

  it("never shows the API's own text", () => {
    const message = toProfileFormError(new ApiError(413, "HTTP_ERROR", "raw server text"), "profile-image").message;
    expect(message).toBe("That photo is too large. Upload one that is 5MB or smaller.");
  });
});
