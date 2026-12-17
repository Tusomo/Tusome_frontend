import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/console/page-header";
import { LoadingBlock } from "@/components/console/query-state";

import { ResourceDetailView } from "./resource-detail-view";

export const metadata: Metadata = {
  title: "Resource · Smart Revision",
  description: "Edit and submit a resource.",
};

/**
 * The route param is URL data, so it is read inside a Suspense boundary. That
 * keeps the surrounding route in the shared prefetch instead of opting the
 * whole segment out of instant navigation.
 */
async function ResourceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResourceDetailView resourceId={id} />;
}

export default function TutorResourcePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <PageHeader eyebrow="Tutor" title="Resource" />
          <LoadingBlock rows={4} label="Loading resource" />
        </div>
      }
    >
      <ResourceDetail params={params} />
    </Suspense>
  );
}
