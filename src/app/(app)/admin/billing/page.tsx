import type { Metadata } from "next";

import { BillingView } from "./billing-view";

export const metadata: Metadata = {
  title: "Billing · Smart Revision",
  description:
    "Set the subscription duration, part-payment rules and one flat total per package size.",
};

export default function AdminBillingPage() {
  return <BillingView />;
}
