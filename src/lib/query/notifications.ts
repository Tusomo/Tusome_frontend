"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  NotificationItem,
  NotificationPreferences,
  Paginated,
  UnreadNotificationCount,
} from "@/lib/api/types";

import { queryKeys, toQueryString, type ListParams } from "./keys";

export function useNotifications(params: ListParams = {}) {
  return useQuery({
    queryKey: queryKeys.notifications(params),
    queryFn: () =>
      apiFetch<Paginated<NotificationItem>>(`/notifications/${toQueryString(params)}`),
  });
}

export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: queryKeys.notificationsUnread,
    queryFn: () => apiFetch<UnreadNotificationCount>("/notifications/unread-count/"),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: queryKeys.notificationPreferences,
    queryFn: () => apiFetch<NotificationPreferences>("/notifications/preferences/"),
  });
}

function useNotificationInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: queryKeys.notificationsUnread });
  };
}

export function useMarkNotificationRead() {
  const invalidate = useNotificationInvalidation();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<NotificationItem>(`/notifications/${id}/read/`, { method: "POST" }),
    onSuccess: invalidate,
  });
}

export function useMarkAllNotificationsRead() {
  const invalidate = useNotificationInvalidation();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ updated: number; unread: number }>("/notifications/read-all/", {
        method: "POST",
      }),
    onSuccess: invalidate,
  });
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Omit<NotificationPreferences, "updated_at">>) =>
      apiFetch<NotificationPreferences>("/notifications/preferences/", {
        method: "PATCH",
        body: input,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.notificationPreferences, data);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
