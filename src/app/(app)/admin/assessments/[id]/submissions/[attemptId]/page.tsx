import type { Metadata } from "next";
import { Suspense } from "react";

import { MarkingView } from "@/components/assessments/marking-view";
import { PageHeader } from "@/components/console/page-header";
import { LoadingBlock } from "@/components/console/query-state";

export const metadata: Metadata = {
  title: "Mark submission · Smart Revision",
  description: "Award marks and return feedback to one student.",
};

async function Marking({ params }: { params: Promise<{ id: string; attemptId: string }> }) {
  const { attemptId } = await params;
  return <MarkingView attemptId={attemptId} basePath="/admin/assessments" />;
}

export default function AdminMarkingPage({
  params,
}: {
  params: Promise<{ id: string; attemptId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <PageHeader eyebrow="Admin" title="Marking" />
          <LoadingBlock rows={4} label="Loading submission" />
        </div>
      }
    >
      <Marking params={params} />
    </Suspense>
  );
}
