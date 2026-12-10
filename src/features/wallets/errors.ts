import { ApiError } from "@/lib/api/client";
import type { FormErrorMessage } from "@/lib/use-form-errors";

export type WalletAction = "save" | "move" | "delete";

/** A failed wallet request, worded for the user from the status and the API's code. */
export function toWalletFormError(error: unknown, action: WalletAction): FormErrorMessage {
  if (error instanceof ApiError) {
    if (error.code === "KYC_REQUIRED") return { message: "Verify your identity to do this." };
    if (error.code === "INSUFFICIENT_BALANCE") return { field: "amount", message: "This is more than the wallet's available balance." };
    if (error.code === "WALLET_NOT_EMPTY") return { message: "Move this wallet's money back to your salary account before deleting it." };
    if (action === "save" && error.status === 409) return { field: "name", message: "You already have a wallet with this name." };
    if (action === "save" && (error.status === 400 || error.status === 422)) return { message: "Check the wallet details and try again." };
    if (error.status === 0) return { message: "We could not reach PaySplit. Check your internet connection and try again." };
    if (error.status >= 500) return { message: "PaySplit is having trouble right now. Please try again in a few minutes." };
  }
  const verb = action === "move" ? "move this money" : action === "delete" ? "delete this wallet" : "save this wallet";
  return { message: `We could not ${verb}. Please try again.` };
}
