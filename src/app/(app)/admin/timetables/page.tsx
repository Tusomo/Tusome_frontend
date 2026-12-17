import type { Metadata } from "next";

import { TimetablesView } from "./timetables-view";

export const metadata: Metadata = {
  title: "Timetables · Smart Revision",
  description: "Build, validate and publish the weekly lesson timetable.",
};

export default function AdminTimetablesPage() {
  return <TimetablesView />;
}
