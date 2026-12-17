"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/console/page-header";
import { NibbleWidgetEmbed } from "@/components/tools/nibble-widget";
import { Button } from "@/components/ui/button";
import type { NibbleWidget } from "@/lib/integrations/nibble";

type ToolWidgetViewProps = {
  widget: NibbleWidget;
  /** Console tools index the back link returns to. */
  backHref: string;
  /** Console name shown as the header eyebrow. */
  eyebrow: string;
};

/** Full-page view for one tool: back link, heading, then the embedded widget. */
export function ToolWidgetView({ widget, backHref, eyebrow }: ToolWidgetViewProps) {
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href={backHref}>
          <ArrowLeft className="size-4" aria-hidden />
          All tools
        </Link>
      </Button>

      <PageHeader eyebrow={eyebrow} title={widget.label} description={widget.blurb} />

      <NibbleWidgetEmbed widget={widget} />
    </div>
  );
}
