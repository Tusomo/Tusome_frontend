import type { Metadata } from "next";

import { InvoicesView } from "./invoices-view";

export const metadata: Metadata = {
  title: "Invoices · Tusome",
  description: "Invoices, part payments and outstanding balances.",
};

export default function AdminInvoicesPage() {
  return <InvoicesView />;
}
