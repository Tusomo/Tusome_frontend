import type { Metadata } from "next";

import { MarkingWorkspaceView } from "@/components/marking/marking-workspace-view";

export const metadata: Metadata = {
  title: "Marking workspace · Smart Revision",
  description: "Moderate one submission page by page against the rubric.",
};

export default async function AdminMarkingWorkspacePage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  return <MarkingWorkspaceView attemptId={attemptId} basePath="/admin/marking" />;
}
