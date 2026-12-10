import { ApiError } from "@/lib/api/client";
import type { FormErrorMessage } from "@/lib/use-form-errors";

export type KycAction = "profile" | "identity-nigeria" | "identity-international" | "liveness" | "income";

/**
 * Turns a failed onboarding request into a message for the user, from the
 * status and the API's error code. Server text is never shown.
 */
export function toKycFormError(error: unknown, action: KycAction): FormErrorMessage {
  if (!(error instanceof ApiError)) {
    return { message: "Something went wrong. Please try again." };
  }
  if (error.status === 0) {
    return { message: "We could not reach PaySplit. Check your internet connection and try again." };
  }
  if (error.status === 429) {
    return { message: "You have used all your attempts for today. Try again tomorrow." };
  }
  if (error.status === 503) {
    return { message: "The verification service is unavailable right now. Please try again in a few minutes." };
  }
  if (error.status === 413) {
    return { message: "That photo is too large. Upload one that is 2MB or smaller." };
  }

  switch (action) {
    case "profile":
      if (error.status === 400) {
        return { field: "phoneNumber", message: "Enter a valid mobile number for the country you chose." };
      }
      break;
    case "identity-nigeria":
      if (error.code === "IDENTITY_NOT_FOUND") {
        return { field: "idNumber", message: "We could not find that number. Check it and try again." };
      }
      if (error.code === "NAME_MISMATCH") {
        return { message: "The name on this ID does not match the name on your PaySplit account." };
      }
      if (error.code === "DOB_MISMATCH") {
        return { message: "The date of birth on this ID does not match our records." };
      }
      if (error.code === "ID_ALREADY_USED" || error.status === 409) {
        return { field: "idNumber", message: "This number is already linked to another PaySplit account." };
      }
      if (error.status === 422 || error.status === 400) {
        return { field: "idNumber", message: "We could not verify this number. Check it and try again." };
      }
      break;
    case "identity-international":
      if (error.code === "NAME_MISMATCH") {
        return { message: "The name on this document does not match the name on your PaySplit account." };
      }
      if (error.status === 422 || error.status === 400) {
        return { message: "We could not accept this document. Upload a clear, uncropped photo of it." };
      }
      break;
    case "liveness":
      if (error.status === 409) {
        return { message: "Finish identity verification before the selfie step." };
      }
      if (error.status === 422 || error.status === 400) {
        return {
          message: "We could not confirm it is you. Face the camera in good light with your whole face in the frame, then try again.",
        };
      }
      break;
    case "income":
      if (error.status === 400) {
        return { message: "Check your salary details and try again." };
      }
      break;
  }

  if (error.status >= 500) {
    return { message: "PaySplit is having trouble right now. Please try again in a few minutes." };
  }
  return { message: "Something went wrong. Please try again." };
}
