/**
 * Stand-in documents for demo-data mode.
 *
 * The console links to invoice PDFs, past-paper downloads and report exports
 * that Django would stream. With no backend there are no stored bytes, so these
 * helpers mint a small, valid placeholder so "Download" still produces a file a
 * reader can open instead of a 502.
 */

/** Builds a one-page PDF carrying `text` (ASCII only). */
export function demoPlaceholderPdf(text: string): ArrayBuffer {
  const line = text.replace(/[^\x20-\x7e]/g, " ").replace(/[()\\]/g, "");
  const content = `BT /F1 18 Tf 72 760 Td (${line}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  const bytes = new Uint8Array(pdf.length);
  for (let index = 0; index < pdf.length; index += 1) {
    bytes[index] = pdf.charCodeAt(index) & 0xff;
  }
  return bytes.buffer;
}

/** Escapes one CSV cell (quote when it holds a comma, quote or newline). */
function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Serialises the payment rows the demo API returns into a CSV export. */
export function demoPaymentsCsv(payments: Record<string, unknown>[]): string {
  const columns = [
    "reference",
    "student",
    "amount",
    "amount_label",
    "status",
    "status_label",
    "provider_reference",
    "phone_number",
    "created_at",
  ];
  const lines = [columns.join(",")];
  for (const payment of payments) {
    const student = (payment.student as Record<string, unknown> | undefined) ?? {};
    lines.push(
      columns
        .map((column) => {
          if (column === "student") return csvCell(student.full_name ?? student.email ?? "");
          return csvCell(payment[column]);
        })
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}
