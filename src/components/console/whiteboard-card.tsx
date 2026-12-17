import { PenTool } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { resolveMediaUrl } from "@/lib/api/client";
import type { WhiteboardSummary } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type WhiteboardCardProps = {
  whiteboard: WhiteboardSummary;
  actions?: React.ReactNode;
  className?: string;
};

/**
 * Gallery tile for one whiteboard.
 *
 * The preview is the newest stored PNG export. Boards that were never exported
 * show an honest empty frame rather than a fabricated thumbnail.
 */
export function WhiteboardCard({ whiteboard, actions, className }: WhiteboardCardProps) {
  const thumbnail = resolveMediaUrl(whiteboard.thumbnail_url);

  return (
    <article
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10",
        className,
      )}
    >
      <div className="relative aspect-video w-full bg-muted">
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt={`Preview of ${whiteboard.title}`}
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
            className="object-contain"
            unoptimized
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-xs text-muted-foreground">
            <PenTool className="size-5" aria-hidden />
            <span>No preview yet</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="space-y-1">
          <div className="flex items-start gap-2">
            <h3 className="min-w-0 flex-1 truncate font-heading text-sm font-semibold leading-tight">
              {whiteboard.title}
            </h3>
            <Badge variant="outline">v{whiteboard.version_number}</Badge>
          </div>
          <p className="line-clamp-2 min-h-[2.5rem] text-xs text-muted-foreground">
            {whiteboard.description || "No description yet."}
          </p>
        </div>

        <dl className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <div>
            <dt className="sr-only">Elements</dt>
            <dd>{whiteboard.elements_count} elements</dd>
          </div>
          <div>
            <dt className="sr-only">Stored files</dt>
            <dd>{whiteboard.assets_count} files</dd>
          </div>
          <div className="ml-auto">
            <dt className="sr-only">Last updated</dt>
            <dd>Updated {formatDate(whiteboard.updated_at)}</dd>
          </div>
        </dl>

        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </article>
  );
}
