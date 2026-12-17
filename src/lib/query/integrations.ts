"use client";

import { useMutation } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type { WidgetLaunch } from "@/lib/api/types";

/**
 * Mints a short-lived Nibble Learn session token for one embedded widget.
 *
 * The API scopes each widget to its role (student AI Tutor, tutor exam
 * generator). Each page open gets a fresh token; it stays in component memory
 * and is never cached by TanStack Query or persisted to browser storage.
 */
export function useWidgetLaunch(widgetId: string) {
  return useMutation({
    mutationFn: () =>
      apiFetch<WidgetLaunch>(`/integrations/widgets/${widgetId}/launch/`, {
        method: "POST",
        body: {},
      }),
  });
}
