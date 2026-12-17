import type { Metadata } from "next";

import { StudentToolsView } from "./tools-view";

export const metadata: Metadata = {
  title: "Tools · Smart Revision",
  description: "Extra study tools that help you revise.",
};

export default function StudentToolsPage() {
  return <StudentToolsView />;
}
