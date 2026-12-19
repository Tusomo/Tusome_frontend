"use client";

import { FileText, Wrench, type LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { ToolLinkCard } from "@/components/tools/tool-link-card";
import { TUTOR_TOOLS } from "@/lib/integrations/nibble";

const TOOL_ICONS: Record<string, LucideIcon> = {
  "exam-generator": FileText,
};

export function TutorToolsView() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tutor"
        title="Tools"
        description="Extra teaching tools that save you preparation time."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {TUTOR_TOOLS.map((tool) => (
          <ToolLinkCard
            key={tool.slug}
            href={`/tutor/tools/${tool.slug}`}
            label={tool.label}
            description={tool.description}
            icon={TOOL_ICONS[tool.slug] ?? Wrench}
          />
        ))}
      </div>
    </div>
  );
}
