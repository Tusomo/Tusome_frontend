import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/console/page-header";
import { LoadingBlock } from "@/components/console/query-state";
import { TimetableBuilderView } from "@/components/timetables/timetable-builder-view";

export const metadata: Metadata = {
  title: "Timetable builder · Smart Revision",
  description: "One weekly timetable, its lessons, clashes and live changes.",
};

async function Builder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TimetableBuilderView timetableId={id} />;
}

export default function AdminTimetableBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <PageHeader eyebrow="Admin" title="Timetable" />
          <LoadingBlock rows={5} label="Loading the timetable" />
        </div>
      }
    >
      <Builder params={params} />
    </Suspense>
  );
}
