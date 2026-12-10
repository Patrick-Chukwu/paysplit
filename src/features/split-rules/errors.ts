import { ApiError } from "@/lib/api/client";
import type { FormErrorMessage } from "@/lib/use-form-errors";

/** A failed rule save, from the API's codes for POST and PATCH /split-rules. Server text is never shown. */
export function toSplitRuleFormError(error: unknown): FormErrorMessage {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "DESTINATION_HAS_RULE":
        return { field: "destinationId", message: "This destination already has a rule. Edit that rule instead." };
      case "ALLOCATION_EXCEEDS_SALARY":
        return { field: "value", message: "Your active rules would add up to more than your monthly salary. Lower this rule, or pause another one." };
      case "DESTINATION_NOT_FOUND":
        return { field: "destinationId", message: "That destination no longer exists. Choose another." };
      case "INVALID_RULE_VALUE":
        return { field: "value", message: "Check the amount or percentage and try again." };
      case "KYC_REQUIRED":
        return { message: "Verify your identity before creating split rules." };
    }
    if (error.status === 0) return { message: "We could not reach PaySplit. Check your internet connection and try again." };
    if (error.status >= 500) return { message: "PaySplit is having trouble right now. Please try again in a few minutes." };
  }
  return { message: "We could not save this rule. Please try again." };
}
