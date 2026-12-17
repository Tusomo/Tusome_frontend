import { NextResponse } from "next/server";

import { API_BASE_URL, backendRequest } from "@/lib/api/backend";
import type { TokenPair } from "@/lib/api/types";
import { setAuthCookies } from "@/lib/auth/route-helpers";
import { readAuthCookies } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/demo/config";
import { demoPlaceholderPdf } from "@/lib/demo/documents";
import { logServerFailure } from "@/lib/errors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteContext = { params: Promise<{ id: string }> };

function denied(message: string, status: number) {
  return NextResponse.json({ success: false, message, errors: {} }, { status });
}

/**
 * Streams one invoice PDF from Django.
 *
 * The paper never reaches browser JavaScript: the request carries the httpOnly
 * access cookie and the route streams the bytes straight back, so a student can
 * save the invoice without the API token being readable. Ownership is enforced
 * by the backend endpoint, which answers 404 for somebody else's invoice.
 */
export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!UUID.test(id ?? "")) {
    return denied("Invoice not found.", 404);
  }

  const cookies = await readAuthCookies();
  const { refresh } = cookies;
  let access = cookies.access;
  if (!access && !refresh) {
    return denied("Sign in to download this invoice.", 401);
  }

  if (isDemoMode()) {
    // No stored PDF exists in demo mode; mint a readable placeholder instead.
    return new NextResponse(demoPlaceholderPdf(`Smart Revision demo invoice ${id}`), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="invoice.pdf"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const target = `${API_BASE_URL}/invoices/${id}/download/`;
  let rotated: TokenPair | null = null;

  try {
    let upstream = await fetch(target, {
      headers: { Accept: "application/pdf", ...(access ? { Authorization: `Bearer ${access}` } : {}) },
      cache: "no-store",
    });

    if (upstream.status === 401 && refresh) {
      const refreshed = await backendRequest<TokenPair>("/auth/refresh/", {
        method: "POST",
        body: { refresh },
      });
      if (refreshed.ok && refreshed.body && refreshed.body.success !== false) {
        rotated = refreshed.body.data;
        access = rotated.access;
        upstream = await fetch(target, {
          headers: { Accept: "application/pdf", Authorization: `Bearer ${access}` },
          cache: "no-store",
        });
      }
    }

    if (!upstream.ok) {
      // A 4xx is the backend's own answer (expired session, wrong role, somebody
      // else's invoice): pass the status through so the failure can be diagnosed
      // and the browser shows the real reason. Only an upstream fault (5xx) is
      // collapsed to a generic message, because its body may leak internals.
      console.error("[invoice-download] upstream rejected", {
        invoice: id,
        status: upstream.status,
      });
      if (upstream.status >= 400 && upstream.status < 500) {
        if (upstream.status === 404) {
          return denied("That invoice is not available to you.", 404);
        }
        if (upstream.status === 401) {
          return denied("Your session expired. Sign in again to download the invoice.", 401);
        }
        return denied("You do not have access to this invoice.", upstream.status);
      }
      return denied("The invoice service is unavailable. Please try again.", 502);
    }

    // Only bytes that Django itself labels as a PDF are streamed: forwarding an
    // error envelope with a `.pdf` name is how a "download" turns into a corrupt
    // file the student cannot open.
    const contentType = upstream.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("application/pdf")) {
      console.error("[invoice-download] unexpected content type", {
        invoice: id,
        contentType,
      });
      return denied("The invoice service returned an unexpected document.", 502);
    }

    const response = new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition":
          upstream.headers.get("content-disposition") ?? 'attachment; filename="invoice.pdf"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
    if (rotated) setAuthCookies(response, rotated);
    return response;
  } catch (error) {
    // Fails closed: a backend outage never leaks a billing document.
    logServerFailure("invoice-download", error, { invoice: id });
    return denied("The invoice service is unavailable. Please try again.", 502);
  }
}
