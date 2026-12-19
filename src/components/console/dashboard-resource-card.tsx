"use client";

import { Bookmark, Download, Eye } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { RESOURCE_TYPE_ICONS } from "@/components/console/resource-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { describeError, resolveMediaUrl } from "@/lib/api/client";
import type { DashboardResourceCard as DashboardResource } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { useToggleBookmark } from "@/lib/query/resources";
import { cn } from "@/lib/utils";

type DashboardResourceCardProps = {
  resource: DashboardResource;
  /** Detail page for this resource. Students use the preview action instead. */
  href?: string;
  actions?: React.ReactNode;
  /** Renders the save toggle; only students get bookmarks today. */
  showBookmark?: boolean;
  className?: string;
};

/**
 * Image-forward resource tile for the dashboard grids.
 *
 * The bookmark button reflects server truth (`resource.bookmarked`) and reports
 * the new state optimistically after the toggle resolves. It never relies on
 * colour alone: the icon fills and `aria-pressed` changes.
 */
export function DashboardResourceCard({
  resource,
  href,
  actions,
  showBookmark = false,
  className,
}: DashboardResourceCardProps) {
  const Icon = RESOURCE_TYPE_ICONS[resource.content_type];
  const thumbnail = resolveMediaUrl(resource.thumbnail_url);
  const toggle = useToggleBookmark();
  // The mutation result wins until the dashboard refetch catches up; both read
  // the same server field, so there is no flicker on invalidation.
  const saved = toggle.data?.bookmarked ?? resource.bookmarked;

  function handleToggle() {
    toggle.mutate(resource.id, {
      onSuccess: (state) => {
        toast.success(state.bookmarked ? "Saved for later." : "Removed from saved.");
      },
      onError: (error) =>
        toast.error(describeError(error, "Could not update your saved resources.")),
    });
  }

  const title = href ? (
    <Link
      href={href}
      className="line-clamp-2 font-display text-lg font-normal leading-snug text-foreground hover:underline"
    >
      {resource.title}
    </Link>
  ) : (
    <h3 className="line-clamp-2 font-display text-lg font-normal leading-snug text-foreground">
      {resource.title}
    </h3>
  );

  return (
    <article
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-[#15B54D]/45",
        className,
      )}
    >
      <div className="relative aspect-video w-full shrink-0 border-b border-border bg-muted/40">
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt=""
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
            className="object-cover"
            unoptimized
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center">
            <Icon className="size-8 text-foreground/65" strokeWidth={1.6} aria-hidden />
          </span>
        )}

        <Badge
          variant="outline"
          className="absolute top-2.5 left-2.5 border-border bg-card/95 text-foreground backdrop-blur"
        >
          {resource.content_type_label}
        </Badge>

        {showBookmark ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-2 right-2 text-foreground hover:bg-transparent hover:text-[#15B54D]"
            aria-label={
              saved ? `Remove ${resource.title} from saved` : `Save ${resource.title}`
            }
            aria-pressed={saved}
            aria-busy={toggle.isPending}
            disabled={toggle.isPending}
            onClick={handleToggle}
          >
            <Bookmark
              className={cn("size-4", saved && "fill-current text-[#15B54D]")}
              strokeWidth={1.75}
              aria-hidden
            />
          </Button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="space-y-1">
          {title}
          {resource.description ? (
            <p className="line-clamp-2 text-xs text-muted-foreground">{resource.description}</p>
          ) : null}
          <p className="truncate text-xs text-muted-foreground">
            {resource.subject.name} · {resource.topic.title}
            {resource.level ? (
              <>
                {" · "}
                <span className="sr-only">Class level: </span>
                {resource.level.name}
              </>
            ) : null}
          </p>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Download className="size-3" aria-hidden />
            {resource.download_count}
          </span>
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3" aria-hidden />
            {resource.view_count}
          </span>
          <span>{formatDate(resource.published_at ?? resource.created_at)}</span>
        </div>

        {actions ? <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div> : null}
      </div>
    </article>
  );
}