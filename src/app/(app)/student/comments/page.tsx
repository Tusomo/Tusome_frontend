import type { Metadata } from "next";

import { MyCommentsView } from "@/components/classes/my-comments-view";

export const metadata: Metadata = {
  title: "My comments · Smart Revision",
  description: "Your feedback on finished classes, and the classes still awaiting a note.",
};

export default function StudentCommentsPage() {
  return <MyCommentsView />;
}
