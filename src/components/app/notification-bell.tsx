"use client";

import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { describeError } from "@/lib/api/client";
import type { NotificationItem } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from "@/lib/query/notifications";

const CATEGORY_LABELS: Record<NotificationItem["category"], string> = {
  class: "Class",
  subscription: "Subscription",
  resource: "Resources",
  assessment: "Assessments",
  account: "Account",
  system: "System",
};

/** Bell in the shell header: unread count plus the latest notifications. */
export function NotificationBell() {
  const router = useRouter();
  const unread = useUnreadNotificationCount();
  const notifications = useNotifications({ page_size: 6 });
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const count = unread.data?.unread ?? 0;
  const rows = notifications.data?.results ?? [];

  function openNotification(item: NotificationItem) {
    if (!item.is_read) {
      markRead.mutate(item.id);
    }
    if (item.action_url) {
      router.push(item.action_url);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9"
          aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
        >
          <Bell className="size-4" aria-hidden />
          {count > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[11px] leading-4 font-semibold text-primary-foreground">
              {count > 9 ? "9+" : count}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between gap-2">
          <span>Notifications</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            disabled={count === 0 || markAll.isPending}
            onClick={() => {
              markAll.mutate(undefined, {
                onSuccess: () => toast.success("All notifications marked as read."),
                onError: (error) =>
                  toast.error(describeError(error, "Could not update notifications.")),
              });
            }}
          >
            <CheckCheck className="size-3.5" aria-hidden />
            Mark all read
          </Button>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {notifications.isPending ? (
          <div className="flex items-center gap-2 px-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
            Loading notifications…
          </div>
        ) : rows.length === 0 ? (
          <p className="px-2 py-6 text-sm text-muted-foreground">
            Nothing yet. Class reminders and payment updates appear here.
          </p>
        ) : (
          rows.map((item) => (
            <DropdownMenuItem
              key={item.id}
              className="flex flex-col items-start gap-1 py-2"
              onSelect={() => openNotification(item)}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{item.title}</span>
                <Badge variant={item.is_read ? "outline" : "secondary"} className="shrink-0">
                  {CATEGORY_LABELS[item.category]}
                </Badge>
              </span>
              <span className="line-clamp-2 text-xs text-muted-foreground">{item.message}</span>
              <span className="text-xs text-muted-foreground">
                {formatDateTime(item.created_at)}
              </span>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
