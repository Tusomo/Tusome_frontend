import type { Metadata } from "next";

import { PaymentsView } from "./payments-view";

export const metadata: Metadata = {
  title: "Payments · Tusome",
  description: "Track every online collection and its settlement status.",
};

export default function AdminPaymentsPage() {
  return <PaymentsView />;
}
