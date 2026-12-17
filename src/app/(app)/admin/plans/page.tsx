import { redirect } from "next/navigation";

/**
 * Plans are replaced by subject billing. The old URL stays as a permanent
 * bookmark-safe redirect; no console link points at it any more.
 */
export default function AdminPlansPage() {
  redirect("/admin/billing");
}
