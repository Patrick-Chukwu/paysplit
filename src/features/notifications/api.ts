import { z } from "zod";
import { apiClient } from "@/lib/api/client";

/*
 * From sandbox GET /notifications: `{ data, pagination, unreadCount }`. The
 * item shape was sampled on 2026-12-13 from a "setup_completed" notification;
 * `data` has only been seen as null, so it is not read.
 */
export const notificationSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  body: z.string(),
  read: z.boolean(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});

export type Notification = z.infer<typeof notificationSchema>;

export const notificationListSchema = z.object({
  data: z.array(notificationSchema),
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
