import { ApiError } from "@/lib/api/client";
import type { FormErrorMessage } from "@/lib/use-form-errors";

/** Which request failed, because the same status means different things on each. */
export type AuthAction =
  | "sign-up"
  | "verify-email"
  | "resend-code"
  | "set-password"
  | "sign-in"
  | "forgot-password"
  | "verify-reset-code"
  | "reset-password";

const CODE_REJECTED = "That code is incorrect or has expired. Check your latest email, or request a new code.";

/**
 * Turns a failed auth request into a message for the user. It decides from
 * the status alone and never shows the API's own text, which is written for
 * developers and could contain anything.
 */
export function toAuthFormError(error: unknown, action: AuthAction): FormErrorMessage {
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
    case "sign-up":
      if (error.status === 409) {
        return { field: "email", message: "An account with this email already exists. Sign in instead." };
      }
      if (error.status === 400) {
        return { field: "email", message: "Check your details and try again. Your email must be a valid address." };
      }
      break;
    case "verify-email":
    case "verify-reset-code":
      if (error.status === 401) {
        return { field: "code", message: CODE_REJECTED };
      }
      if (error.status === 400) {
        return { field: "code", message: "Enter all 6 digits of the code." };
      }
      break;
    case "set-password":
      if (error.status === 401) {
        return { message: "Your verification has expired. Sign up again to get a new code." };
      }
      if (error.status === 409) {
        return { message: "You have already created a password for this account. Sign in instead." };
      }
      if (error.status === 400) {
        return { field: "password", message: "Your password must meet every rule listed." };
      }
      break;
    case "sign-in":
      if (error.status === 401 || error.status === 400) {
        return { message: "The email or password is incorrect." };
      }
      break;
    case "reset-password":
      if (error.status === 401) {
        return { message: "Your reset code has expired or was not verified. Start again to get a new code." };
      }
      if (error.status === 400) {
        return { field: "password", message: "Your password must meet every rule listed." };
      }
      break;
    case "forgot-password":
    case "resend-code":
      if (error.status === 400) {
        return { field: "email", message: "Enter a valid email address, like name@example.com." };
      }
      break;
  }

  if (error.status >= 500) {
    return { message: "PaySplit is having trouble right now. Please try again in a few minutes." };
  }
  return { message: "Something went wrong. Please try again." };
}
