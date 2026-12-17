import type { Metadata } from "next";

import { StudentInvoicesView } from "@/components/subscriptions/student-invoices-view";

export const metadata: Metadata = {
  title: "Invoices · Smart Revision",
  description: "Every invoice issued for your subscriptions, ready to download as a PDF.",
};

export default function StudentInvoicesPage() {
  return <StudentInvoicesView />;
}
