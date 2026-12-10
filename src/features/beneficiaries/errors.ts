import { ApiError } from "@/lib/api/client";
import type { FormErrorMessage } from "@/lib/use-form-errors";

const KYC_REQUIRED = "Verify your identity before adding beneficiaries.";

/** Why the account lookup failed, worded for the user. */
export function resolveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "ACCOUNT_NOT_FOUND") return "We could not find this account at the bank you chose. Check the number and the bank.";
    if (error.code === "UNKNOWN_BANK") return "We do not recognise that bank. Choose it again from the list.";
    if (error.code === "BANK_LOOKUP_UNAVAILABLE" || error.status === 503) return "The bank lookup is unavailable right now. Try again in a few minutes.";
    if (error.code === "KYC_REQUIRED") return KYC_REQUIRED;
    if (error.status === 0) return "We could not reach PaySplit. Check your internet connection and try again.";
  }
  return "We could not check this account. Try again.";
}

/** A failed save, on the right field when there is one. Server text is never shown. */
export function toBeneficiaryFormError(error: unknown): FormErrorMessage {
  if (error instanceof ApiError) {
    if (error.code === "BENEFICIARY_EXISTS" || error.status === 409) {
      return { field: "accountNumber", message: "You have already saved this account as a beneficiary." };
    }
    if (error.code === "ACCOUNT_NOT_FOUND") return { field: "accountNumber", message: resolveErrorMessage(error) };
    if (error.code === "UNKNOWN_BANK") return { field: "bankCode", message: resolveErrorMessage(error) };
    if (error.code === "INVALID_CATEGORY") return { field: "categoryId", message: "Choose a category from the list." };
    if (error.code === "KYC_REQUIRED") return { message: KYC_REQUIRED };
    if (error.status === 503) return { message: resolveErrorMessage(error) };
    if (error.status === 0) return { message: "We could not reach PaySplit. Check your internet connection and try again." };
    if (error.status >= 500) return { message: "PaySplit is having trouble right now. Please try again in a few minutes." };
  }
  return { message: "We could not save this beneficiary. Please try again." };
}
