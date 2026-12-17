import type { Metadata } from "next";

import { SubscriptionsView } from "./subscriptions-view";

export const metadata: Metadata = {
  title: "Subscriptions · Smart Revision",
  description: "Student subscriptions, access state and outstanding balances.",
};

export default function AdminSubscriptionsPage() {
  return <SubscriptionsView />;
}
