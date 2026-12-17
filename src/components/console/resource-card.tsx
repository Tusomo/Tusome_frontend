import {
  FileText,
  Link2,
  Music,
  Presentation,
  Video,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ResourceContentType, ResourceSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const RESOURCE_TYPE_ICONS: Record<ResourceContentType, LucideIcon> = {
  notes: FileText,
  pdf: FileText,
  video: Video,
  link: Link2,
  other: Music,
};

export const RESOURCE_TYPE_LABELS: Record<ResourceContentType, string> = {
  notes: "Notes",
  pdf: "PDF",
  video: "Video",
  link: "Link",
  other: "Other",
};

type ResourceCardProps = {
  resource: ResourceSummary;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
};

/** Compact resource summary used across all three consoles. */
export function ResourceCard({ resource, actions, footer, className }: ResourceCardProps) {
  const Icon = RESOURCE_TYPE_ICONS[resource.content_type] ?? Presentation;

  return (
    <article
      className={cn(
        "flex h-full flex-col gap-3 rounded-2xl bg-card p-5 ring-1 ring-foreground/10",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate font-heading text-sm font-semibold leading-tight">
            {resource.title}
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {resource.subject.name} · {resource.topic.title}
          </p>
          {resource.level ? (
            <p className="truncate text-xs text-muted-foreground">
              <span className="sr-only">Class level: </span>
              {resource.level.name}
            </p>
          ) : null}
        </div>
        <Badge variant="outline">{RESOURCE_TYPE_LABELS[resource.content_type]}</Badge>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <div>
          <dt className="sr-only">Uploaded</dt>
          <dd>Added {formatDate(resource.created_at)}</dd>
        </div>
        <div className="text-right">
          <dt className="sr-only">Downloads</dt>
          <dd>{resource.download_count} downloads</dd>
        </div>
      </dl>

      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      {footer ? <div className="mt-auto text-xs text-muted-foreground">{footer}</div> : null}
    </article>
  );
}
