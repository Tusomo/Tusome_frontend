import type { Metadata } from "next";

import { CommentsView } from "./comments-view";

export const metadata: Metadata = {
  title: "Class comments · Smart Revision",
  description: "Read and moderate the feedback students leave after a class.",
};

export default async function AdminCommentsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const { search = "", status = "" } = await searchParams;
  return <CommentsView key={`${search}-${status}`} initialSearch={search} initialStatus={status} />;
}
