import type { Metadata } from "next";

import { UsersView } from "./users-view";

export const metadata: Metadata = {
  title: "Accounts · Tusome",
  description: "Manage students, tutors and administrators.",
};

export default function AdminUsersPage() {
  return <UsersView />;
}
