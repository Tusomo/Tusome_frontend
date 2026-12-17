import type { Metadata } from "next";

import { TutorToolsView } from "./tools-view";

export const metadata: Metadata = {
  title: "Tools · Smart Revision",
  description: "Extra teaching tools that save you preparation time.",
};

export default function TutorToolsPage() {
  return <TutorToolsView />;
}
