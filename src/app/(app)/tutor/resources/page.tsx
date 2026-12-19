import type { Metadata } from "next";

import { TutorResourcesView } from "./resources-view";

export const metadata: Metadata = {
  title: "My resources · Tusome",
  description: "Manage the resources you have uploaded.",
};

export default async function TutorResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const { search = "", status = "" } = await searchParams;
  return (
    <TutorResourcesView
      key={`${search}-${status}`}
      initialSearch={search}
      initialStatus={status}
    />
  );
}
