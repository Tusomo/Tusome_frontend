import type { Metadata } from "next";

import { SubscriptionView } from "./subscription-view";

export const metadata: Metadata = {
  title: "Subscription · Tusome",
  description: "Your subjects, entitlement usage and payments.",
};

export default function StudentSubscriptionPage() {
  return <SubscriptionView />;
}
