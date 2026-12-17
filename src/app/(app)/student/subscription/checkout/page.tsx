import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CheckoutView } from "./checkout-view";

export const metadata: Metadata = {
  title: "Confirm your subjects · Smart Revision",
  description: "Review the subjects you picked, then pay by mobile money to activate them.",
};

type CheckoutPageProps = {
  searchParams: Promise<{ subjects?: string }>;
};

/**
 * The cart is passed as a comma-separated list of subject ids. The page uses it
 * only to request a server quote; no price or duration ever comes from the URL.
 */
export default async function SubscriptionCheckoutPage({ searchParams }: CheckoutPageProps) {
  const { subjects = "" } = await searchParams;
  const subjectIds = subjects
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .filter((value, index, all) => all.indexOf(value) === index);
  if (subjectIds.length === 0) redirect("/student/subscription");

  return <CheckoutView subjectIds={subjectIds} />;
}
