import type { Metadata } from "next";

import { JoinSessionView } from "./join-session-view";

export const metadata: Metadata = {
  title: "Join class · Smart Revision",
  description: "Open your live revision session.",
};

type JoinSessionPageProps = {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ token?: string }>;
};

export default async function JoinSessionPage({ params, searchParams }: JoinSessionPageProps) {
  const { sessionId } = await params;
  const { token = "" } = await searchParams;
  return <JoinSessionView sessionId={sessionId} token={token} />;
}
