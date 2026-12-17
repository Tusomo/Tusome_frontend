import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Saves one invoice as a PDF.
 *
 * A plain link, not a fetch: the browser's own download machinery handles the
 * `Content-Disposition` attachment and the httpOnly cookie rides along, so the
 * API token never touches JavaScript.
 */
export function InvoiceDownloadButton({
  invoiceId,
  invoiceNumber,
  size = "sm",
  variant = "outline",
}: {
  invoiceId: string;
  /** Used for the accessible name only; the server sets the filename. */
  invoiceNumber: string;
  size?: "sm" | "default";
  variant?: "outline" | "ghost" | "default";
}) {
  return (
    <Button asChild size={size} variant={variant}>
      <a href={`/api/invoices/${invoiceId}/download/`} download>
        <Download className="size-4" aria-hidden />
        Download PDF
        <span className="sr-only"> for invoice {invoiceNumber}</span>
      </a>
    </Button>
  );
}
