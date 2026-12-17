import type { Metadata } from "next";

import { ModerationView } from "./moderation-view";

export const metadata: Metadata = {
  title: "Moderation · Smart Revision",
  description: "Review tutor uploads before they reach students.",
};

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const { search = "", status = "" } = await searchParams;
  return (
    <ModerationView
      key={`${search}-${status}`}
      initialSearch={search}
      initialStatus={status}
    />
  );
}
