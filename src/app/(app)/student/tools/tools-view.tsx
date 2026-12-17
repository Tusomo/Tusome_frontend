"use client";

import { Bot, Wrench, type LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/console/page-header";
import { ToolLinkCard } from "@/components/tools/tool-link-card";
import { STUDENT_TOOLS } from "@/lib/integrations/nibble";

const TOOL_ICONS: Record<string, LucideIcon> = {
  "ai-study-assistant": Bot,
};

export function StudentToolsView() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student"
        title="Tools"
        description="Extra study tools that help you revise."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {STUDENT_TOOLS.map((tool) => (
          <ToolLinkCard
            key={tool.slug}
            href={`/student/tools/${tool.slug}`}
            label={tool.label}
            description={tool.description}
            icon={TOOL_ICONS[tool.slug] ?? Wrench}
          />
        ))}
      </div>
    </div>
  );
}
