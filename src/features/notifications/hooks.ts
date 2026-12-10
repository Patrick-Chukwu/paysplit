"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getNotifications, markAllNotificationsRead, type NotificationList, type NotificationListQuery } from "./api";

const UNREAD_COUNT_QUERY = { page: 1, limit: 1 };
const UNREAD_POLL_MS = 60_000;

/**
 * The number of unread notifications for the bell. Every list response
 * carries it, so one item is enough. It refetches every minute and whenever
 * the window regains focus, even if the last fetch is still fresh.
 */
export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: queryKeys.notifications.list(UNREAD_COUNT_QUERY),
    queryFn: ({ signal }) => getNotifications(UNREAD_COUNT_QUERY, signal),
    select: (data) => data.unreadCount,
    refetchInterval: UNREAD_POLL_MS,
    refetchOnWindowFocus: "always",
  });
}

export function useNotificationList(query: NotificationListQuery) {
  return useQuery({
    queryKey: queryKeys.notifications.list(query),
    queryFn: ({ signal }) => getNotifications(query, signal),
    placeholderData: (previous) => previous,
  });
}

/**
 * Marks every notification read. The unread counts drop to zero at once,
 * in the bell and every cached page; if the request fails they are put back.
 */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications.all });
      const snapshot = queryClient.getQueriesData<NotificationList>({ queryKey: queryKeys.notifications.all });
      queryClient.setQueriesData<NotificationList>({ queryKey: queryKeys.notifications.all }, (data) =>
        data ? { ...data, unreadCount: 0 } : data,
      );
      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
        // The dashboard summary carries its own unread count.
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary() }),
      ]),
  });
}
