import { apiClient, authClient } from "@/lib/api/client";
import { changePasswordResultSchema, notificationPreferencesSchema, profileResponseSchema, type NotificationChannel } from "./schemas";
import type { ChangePasswordFormValues, PersonalDetailsFormOutput } from "./types";

export function getProfile(signal?: AbortSignal) {
  return apiClient.request("/users/me/profile", { schema: profileResponseSchema, signal });
}

export function getNotificationPreferences(signal?: AbortSignal) {
  return apiClient.request("/users/me/notification-preferences", { schema: notificationPreferencesSchema, signal });
}

/** Sends only what changed; the API merges it and returns every preference. */
export function updateNotificationPreference(channel: NotificationChannel, topic: string, enabled: boolean) {
  return apiClient.request("/users/me/notification-preferences", {
    method: "PUT",
    body: { [channel]: { [topic]: enabled } },
    schema: notificationPreferencesSchema,
  });
}

/*
 * The success bodies of these calls are not typed: they have not been
 * sampled, and the screens refetch /auth/me instead of reading them.
 */

/** Every field is optional, so locked names can be left out. */
export function updatePersonalDetails(details: Partial<PersonalDetailsFormOutput>) {
  return apiClient.request<unknown>("/users/me", { method: "PATCH", body: details });
}

export function uploadProfileImage(image: File) {
  const body = new FormData();
  body.set("image", image);
  return apiClient.request<unknown>("/users/me/profile-image", { method: "PUT", body });
}

export function removeProfileImage() {
  return apiClient.request<unknown>("/users/me/profile-image", { method: "DELETE" });
}

/**
 * Goes through /api/auth, not the proxy: the API signs out every other
 * session and issues a new token for this one, which the route handler
 * stores in the session cookie.
 */
export function changePassword(values: ChangePasswordFormValues) {
  return authClient.request("/change-password", { method: "POST", body: values, schema: changePasswordResultSchema });
}
