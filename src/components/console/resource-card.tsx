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
        "flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-5 transition-colors hover:border-[#15B54D]/45",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0 text-foreground" strokeWidth={1.75} aria-hidden />
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate font-display text-lg font-normal leading-tight text-foreground">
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
