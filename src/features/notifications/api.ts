import { z } from "zod";
import { apiClient } from "@/lib/api/client";

/*
 * From a sandbox GET /notifications for an account with no notifications:
 * `{ data: [], pagination: { total, page, limit, pages }, unreadCount }`.
 * The shape of one notification has not been seen yet, so items stay unknown.
 */
export const notificationListSchema = z.object({
  data: z.array(z.unknown()),
  pagination: z.object({
    total: z.number(),
    page: z.number(),
    limit: z.number(),
    pages: z.number(),
  }),
  unreadCount: z.number(),
});

export type NotificationList = z.infer<typeof notificationListSchema>;

export type NotificationListQuery = { page?: number; limit?: number; unreadOnly?: boolean };

export function getNotifications(query: NotificationListQuery, signal?: AbortSignal) {
  return apiClient.request("/notifications", { query, schema: notificationListSchema, signal });
}

/** The success body has not been sampled; callers refetch the list instead of reading it. */
export function markAllNotificationsRead() {
  return apiClient.request<unknown>("/notifications/read-all", { method: "POST" });
}
