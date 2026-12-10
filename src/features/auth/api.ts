import { apiClient, authClient } from "@/lib/api/client";
import {
  forgotPasswordResponseSchema,
  resendCodeResponseSchema,
  sessionSchema,
  signupResponseSchema,
  verifyEmailResultSchema,
} from "./schemas";

export type SignupInput = { firstName: string; lastName: string; email: string };
export type LoginInput = { email: string; password: string; rememberMe: boolean };
export type SetPasswordInput = { password: string; confirmPassword: string };

export function signup(input: SignupInput) {
  return apiClient.request("/auth/signup", { method: "POST", body: input, schema: signupResponseSchema });
}

export function resendVerificationCode(email: string) {
  return apiClient.request("/auth/email/resend", { method: "POST", body: { email }, schema: resendCodeResponseSchema });
}

export function verifyEmail(email: string, code: string) {
  return authClient.request("/verify-email", { method: "POST", body: { email, code }, schema: verifyEmailResultSchema });
}

export function setPassword(input: SetPasswordInput) {
  return authClient.request("/set-password", { method: "POST", body: input, schema: sessionSchema });
}

export function login(input: LoginInput) {
  return authClient.request("/login", { method: "POST", body: input, schema: sessionSchema });
}

export function getCurrentSession(signal?: AbortSignal) {
  return apiClient.request("/auth/me", { schema: sessionSchema, signal });
}

export function logout() {
  return authClient.request("/logout", { method: "POST" });
}

export function requestPasswordReset(email: string) {
  return apiClient.request("/auth/password/forgot", { method: "POST", body: { email }, schema: forgotPasswordResponseSchema });
}

// The success bodies of verify-code and reset have not been sampled, and the
// screens only need to know that they succeeded, so they stay untyped.
export function verifyResetCode(email: string, code: string) {
  return apiClient.request<unknown>("/auth/password/verify-code", { method: "POST", body: { email, code } });
}

export function resetPassword(email: string, newPassword: string) {
  return apiClient.request<unknown>("/auth/password/reset", { method: "POST", body: { email, newPassword } });
}
