import type { Metadata } from "next";

import { TimetableSettingsView } from "./settings-view";

export const metadata: Metadata = {
  title: "Timetable configuration · Smart Revision",
  description: "Set up the school week, terms, periods, classrooms and teaching assignments.",
};

export default function AdminTimetableSettingsPage() {
  return <TimetableSettingsView />;
}
