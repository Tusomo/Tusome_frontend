import type { Metadata } from "next";
import { Suspense } from "react";

import { ResultDetailView } from "@/components/assessments/result-detail-view";
import { PageHeader } from "@/components/console/page-header";
import { LoadingBlock } from "@/components/console/query-state";

export const metadata: Metadata = {
  title: "Result · Smart Revision",
  description: "A released result with the marks and feedback awarded.",
};

async function Result({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResultDetailView assessmentId={id} />;
}

export default function StudentResultPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <PageHeader title="Result" />
          <LoadingBlock rows={4} label="Loading result" />
        </div>
      }
    >
      <Result params={params} />
    </Suspense>
  );
}
