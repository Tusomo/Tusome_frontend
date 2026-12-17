import type { Metadata } from "next";
import { Suspense } from "react";

import { AssessmentDetailView } from "@/components/assessments/assessment-detail-view";
import { PageHeader } from "@/components/console/page-header";
import { LoadingBlock } from "@/components/console/query-state";

export const metadata: Metadata = {
  title: "Assessment · Smart Revision",
  description: "Questions, audience, submissions and results for one assessment.",
};

async function AssessmentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AssessmentDetailView assessmentId={id} />;
}

export default function TutorAssessmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <PageHeader eyebrow="Tutor" title="Assessment" />
          <LoadingBlock rows={5} label="Loading assessment" />
        </div>
      }
    >
      <AssessmentDetail params={params} />
    </Suspense>
  );
}
