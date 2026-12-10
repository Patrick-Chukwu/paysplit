import { apiClient } from "@/lib/api/client";
import { accentColorListSchema, walletDetailSchema, walletListSchema, walletSchema, type WalletFormOutput } from "./schemas";

export function getWallets(signal?: AbortSignal) {
  return apiClient.request("/wallets", { schema: walletListSchema, signal });
}

export function getWallet(id: string, signal?: AbortSignal) {
  return apiClient.request(`/wallets/${encodeURIComponent(id)}`, { schema: walletDetailSchema, signal });
}

export function getAccentColors(signal?: AbortSignal) {
  return apiClient.request("/wallets/accent-colors", { schema: accentColorListSchema, signal });
}

export function createWallet(values: WalletFormOutput) {
  return apiClient.request("/wallets", { method: "POST", body: values, schema: walletSchema });
}

export function updateWallet(id: string, values: WalletFormOutput) {
  return apiClient.request(`/wallets/${encodeURIComponent(id)}`, { method: "PATCH", body: values, schema: walletSchema });
}

export function deleteWallet(id: string) {
  return apiClient.request<unknown>(`/wallets/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** The move response has not been sampled (it needs KYC), so callers refetch the wallet instead of reading it. */
export function moveWalletFunds(id: string, amount: number) {
  return apiClient.request<unknown>(`/wallets/${encodeURIComponent(id)}/move`, { method: "POST", body: { amount } });
}
