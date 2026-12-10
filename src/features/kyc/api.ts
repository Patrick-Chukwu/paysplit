import { apiClient } from "@/lib/api/client";
import { countriesResponseSchema, kycStatusResponseSchema, setupProgressResponseSchema } from "./schemas";
import type { IncomeFormOutput, InternationalIdentityFormValues, NigeriaIdentityFormValues, ProfileFormOutput } from "./types";

export function getKycStatus(signal?: AbortSignal) {
  return apiClient.request("/kyc/status", { schema: kycStatusResponseSchema, signal });
}

export function getSetupProgress(signal?: AbortSignal) {
  return apiClient.request("/setup/progress", { schema: setupProgressResponseSchema, signal });
}

export function getCountries(signal?: AbortSignal) {
  return apiClient.request("/kyc/countries", { schema: countriesResponseSchema, signal });
}

/*
 * The mutations below are not typed: their success bodies have not been
 * sampled, and the wizard refetches /kyc/status and /setup/progress after
 * each one instead of reading them.
 */

export function saveKycProfile(values: ProfileFormOutput) {
  return apiClient.request<unknown>("/kyc/profile", { method: "PUT", body: values });
}

export function verifyNigeriaIdentity(values: NigeriaIdentityFormValues) {
  return apiClient.request<unknown>("/kyc/identity/nigeria", { method: "POST", body: values });
}

export function uploadInternationalIdentity(values: InternationalIdentityFormValues) {
  const body = new FormData();
  body.set("documentType", values.documentType);
  body.set("front", values.front);
  if (values.back) {
    body.set("back", values.back);
  }
  return apiClient.request<unknown>("/kyc/identity/international", { method: "POST", body });
}

export function uploadSelfie(selfie: Blob) {
  const body = new FormData();
  body.set("selfie", selfie, selfie instanceof File ? selfie.name : "selfie.jpg");
  return apiClient.request<unknown>("/kyc/liveness", { method: "POST", body });
}

export function saveIncome(values: IncomeFormOutput) {
  return apiClient.request<unknown>("/setup/income", { method: "PUT", body: values });
}
