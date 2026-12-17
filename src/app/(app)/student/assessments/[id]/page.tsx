import type { Metadata } from "next";
import { Suspense } from "react";

import { StudentAssessmentView } from "@/components/assessments/student-assessment-view";
import { PageHeader } from "@/components/console/page-header";
import { LoadingBlock } from "@/components/console/query-state";

export const metadata: Metadata = {
  title: "Assessment · Smart Revision",
  description: "Read the briefing and start your attempt.",
};

async function Assessment({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudentAssessmentView assessmentId={id} />;
}

export default function StudentAssessmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <PageHeader title="Assessment" />
          <LoadingBlock rows={4} label="Loading assessment" />
        </div>
      }
    >
      <Assessment params={params} />
    </Suspense>
  );
}
