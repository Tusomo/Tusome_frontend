import type { Metadata } from "next";

import { TutorLibraryView } from "./library-view";

export const metadata: Metadata = {
  title: "My library · Smart Revision",
  description: "Private files only you can see.",
};

export default function TutorLibraryPage() {
  return <TutorLibraryView />;
}
