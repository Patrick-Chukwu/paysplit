import { apiClient } from "@/lib/api/client";
import { bankListSchema, beneficiaryListSchema, createdBeneficiarySchema, resolvedAccountSchema, type BeneficiaryFormValues } from "./schemas";

export function getBanks(signal?: AbortSignal) {
  return apiClient.request("/banks", { schema: bankListSchema, signal });
}

export function resolveAccount(bankCode: string, accountNumber: string, signal?: AbortSignal) {
  return apiClient.request("/beneficiaries/resolve", {
    method: "POST",
    body: { bankCode, accountNumber },
    schema: resolvedAccountSchema,
    signal,
  });
}

export function getBeneficiaries(query: { page?: number; limit?: number }, signal?: AbortSignal) {
  return apiClient.request("/beneficiaries", { query, schema: beneficiaryListSchema, signal });
}

/** The account name is not sent: the API resolves it again itself. An empty note is left out. */
export function createBeneficiary(values: BeneficiaryFormValues) {
  const { narration, ...rest } = values;
  return apiClient.request("/beneficiaries", {
    method: "POST",
    body: narration ? { ...rest, narration } : rest,
    schema: createdBeneficiarySchema,
  });
}
