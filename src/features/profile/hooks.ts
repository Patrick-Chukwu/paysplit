"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import { queryKeys } from "@/lib/query-keys";
import { useFormErrors } from "@/lib/use-form-errors";
import { getNotificationPreferences, getProfile, updateNotificationPreference } from "./api";
import { toProfileFormError, type ProfileAction } from "./errors";
import type { NotificationChannel, NotificationPreferences } from "./schemas";

/** Shows a failed settings request on its form, worded for the action that failed. */
export function useProfileFormErrors<TValues extends FieldValues, TTransformed = TValues>(
  form: UseFormReturn<TValues, unknown, TTransformed>,
  action: ProfileAction,
) {
  const toMessage = useCallback((error: unknown) => toProfileFormError(error, action), [action]);
  return useFormErrors(form, toMessage);
}

/**
 * Refetches what a change to the user's details touches: the session user
 * (name, phone and photo in the top bar), the profile queries, and the
 * dashboard, which greets the user by name and shows the salary income, and
 * the setup checklist and salary account, which read the saved income.
 */
export function useRefreshProfile() {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.profile.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.setup.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.salaryAccount.all }),
      ]),
    [queryClient],
  );
}

/** Profile & Settings data: the user, account ID, tier, name lock, salary account, income and password date. */
export function useProfile() {
  return useQuery({ queryKey: queryKeys.profile.detail(), queryFn: ({ signal }) => getProfile(signal) });
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: queryKeys.profile.notificationPreferences(),
    queryFn: ({ signal }) => getNotificationPreferences(signal),
  });
}

type PreferenceChange = { channel: NotificationChannel; topic: string; enabled: boolean };

function withPreference(data: NotificationPreferences, { channel, topic, enabled }: PreferenceChange): NotificationPreferences {
  return { ...data, preferences: { ...data.preferences, [channel]: { ...data.preferences[channel], [topic]: enabled } } };
}

const PREFERENCE_MUTATION_KEY = ["profile", "update-notification-preference"] as const;

/**
 * Turns one notification preference on or off. The switch moves at once;
 * if the save fails, only that switch goes back, so a quick run of toggles
 * never undoes each other.
 */
export function useUpdateNotificationPreference() {
  const queryClient = useQueryClient();
  const key = queryKeys.profile.notificationPreferences();
  return useMutation({
    mutationKey: PREFERENCE_MUTATION_KEY,
    mutationFn: ({ channel, topic, enabled }: PreferenceChange) => updateNotificationPreference(channel, topic, enabled),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NotificationPreferences>(key)?.preferences[change.channel][change.topic];
      queryClient.setQueryData<NotificationPreferences>(key, (data) => (data ? withPreference(data, change) : data));
      return { previous };
    },
    onError: (_error, change, context) => {
      const previous = context?.previous;
      if (previous === undefined) return;
      queryClient.setQueryData<NotificationPreferences>(key, (data) => (data ? withPreference(data, { ...change, enabled: previous }) : data));
    },
    onSettled: () => {
      // Refetch once the last pending toggle settles, so an earlier response cannot overwrite a later choice.
      if (queryClient.isMutating({ mutationKey: PREFERENCE_MUTATION_KEY }) === 1) {
        return queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
      }
    },
  });
}
