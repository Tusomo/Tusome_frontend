import type { Metadata } from "next";

import { TutorsView } from "./tutors-view";

export const metadata: Metadata = {
  title: "Tutors · Smart Revision",
  description: "Approve tutors and assign their subjects.",
};

export default async function AdminTutorsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "" } = await searchParams;
  return <TutorsView key={status} initialStatus={status} />;
}
