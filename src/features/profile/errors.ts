import { ApiError } from "@/lib/api/client";
import type { FormErrorMessage } from "@/lib/use-form-errors";

export type ProfileAction = "personal-details" | "change-password" | "profile-image";

/**
 * Turns a failed settings request into a message for the user, from the
 * status and the API's error code. Server text is never shown.
 */
export function toProfileFormError(error: unknown, action: ProfileAction): FormErrorMessage {
  if (!(error instanceof ApiError)) {
    return { message: "Something went wrong. Please try again." };
  }
  if (error.status === 0) {
    return { message: "We could not reach PaySplit. Check your internet connection and try again." };
  }
  if (error.status === 429) {
    return { message: "Too many attempts. Wait a minute, then try again." };
  }

  switch (action) {
    case "personal-details":
      if (error.code === "NAME_LOCKED") {
        return { message: "Your name is locked because your identity has been verified. Contact support to change it." };
      }
      if (error.code === "INVALID_PHONE" || error.status === 422) {
        return { field: "phoneNumber", message: "Enter a valid mobile number for your country." };
      }
      if (error.status === 400) {
        return { message: "Check your details and try again." };
      }
      break;
    case "change-password":
      if (error.code === "INVALID_CURRENT_PASSWORD") {
        return { field: "currentPassword", message: "Your current password is incorrect." };
      }
      if (error.code === "PASSWORD_UNCHANGED" || error.status === 409) {
        return { field: "newPassword", message: "Your new password must be different from your current one." };
      }
      if (error.status === 400) {
        return { field: "newPassword", message: "Your new password must meet every rule listed." };
      }
      break;
    case "profile-image":
      if (error.status === 413) {
        return { message: "That photo is too large. Upload one that is 5MB or smaller." };
      }
      if (error.status === 422 || error.status === 400) {
        return { message: "We could not use that file. Upload a PNG, JPG or WebP image." };
      }
      break;
  }

  if (error.status >= 500) {
    return { message: "PaySplit is having trouble right now. Please try again in a few minutes." };
  }
  return { message: "Something went wrong. Please try again." };
}
