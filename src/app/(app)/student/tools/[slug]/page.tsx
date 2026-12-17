import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolWidgetView } from "@/components/tools/tool-widget-view";
import { findTool, STUDENT_TOOLS } from "@/lib/integrations/nibble";

type ToolPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = findTool(STUDENT_TOOLS, slug);
  if (!tool) return { title: "Tool not found · Smart Revision" };
  return { title: `${tool.label} · Smart Revision`, description: tool.description };
}

export default async function StudentToolPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const tool = findTool(STUDENT_TOOLS, slug);
  if (!tool) notFound();
  return <ToolWidgetView widget={tool} backHref="/student/tools" eyebrow="Student" />;
}
