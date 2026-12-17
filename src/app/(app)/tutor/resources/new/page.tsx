import type { Metadata } from "next";

import { UploadResourceForm } from "./upload-resource-form";

export const metadata: Metadata = {
  title: "Upload a resource · Smart Revision",
  description: "Share revision material with your students.",
};

export default function NewResourcePage() {
  return <UploadResourceForm />;
}
