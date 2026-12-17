import type { Metadata } from "next";

import { BrowseResourcesView } from "./browse-view";

export const metadata: Metadata = {
  title: "Browse resources · Smart Revision",
  description: "Published revision material by subject and topic.",
};

export default async function StudentResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search = "" } = await searchParams;
  // Remount when the header search changes so the view picks up the new term.
  return <BrowseResourcesView key={search} initialSearch={search} />;
}
