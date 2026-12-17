import type { Metadata } from "next";
import { Suspense } from "react";

import { AssessmentDetailView } from "@/components/assessments/assessment-detail-view";
import { PageHeader } from "@/components/console/page-header";
import { LoadingBlock } from "@/components/console/query-state";

export const metadata: Metadata = {
  title: "Assessment · Smart Revision",
  description: "Oversee one assessment and its submissions.",
};

async function AssessmentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssessmentDetailView assessmentId={id} basePath="/admin/assessments" />;
}

export default function AdminAssessmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <PageHeader eyebrow="Admin" title="Assessment" />
          <LoadingBlock rows={5} label="Loading assessment" />
        </div>
      }
    >
      <AssessmentDetail params={params} />
    </Suspense>
  );
}
