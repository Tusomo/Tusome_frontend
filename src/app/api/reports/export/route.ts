import { NextResponse } from "next/server";

import { API_BASE_URL, backendRequest } from "@/lib/api/backend";
import type { TokenPair } from "@/lib/api/types";
import { setAuthCookies } from "@/lib/auth/route-helpers";
import { readAuthCookies } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/demo/config";
import { demoPaymentsCsv } from "@/lib/demo/documents";
import { demoRequest } from "@/lib/demo/router";
import { logServerFailure } from "@/lib/errors";

const KINDS = new Set(["payments", "outstanding"]);
const STATUSES = new Set(["paid", "pending", "rejected", "failed"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function denied(message: string, status: number) {
  return NextResponse.json({ success: false, message, errors: {} }, { status });
}

/**
 * Keeps only the filters the export endpoint understands, in their documented
 * shape, so nothing else from the browser reaches Django.
 */
function upstreamQuery(params: URLSearchParams): string {
  const forwarded = new URLSearchParams();
  const kind = (params.get("kind") ?? "").trim().toLowerCase();
  if (KINDS.has(kind)) forwarded.set("kind", kind);
  const status = (params.get("status") ?? "").trim().toLowerCase();
  if (STATUSES.has(status)) forwarded.set("status", status);
  for (const key of ["date_from", "date_to"]) {
    const value = (params.get(key) ?? "").trim();
    if (DATE.test(value)) forwarded.set(key, value);
  }
  return forwarded.toString();
}

/**
 * Streams the payments (or outstanding balances) CSV from Django.
 *
 * The generic `/api/proxy/*` route parses every upstream body as JSON, which
 * turns a CSV download into a JSON envelope saved as `payments.csv`. Reports
 * therefore get their own route: the httpOnly access cookie is attached here and
 * the bytes are streamed straight to the browser, so the export arrives as a
 * real spreadsheet without the token ever reaching browser JavaScript. Role
 * checks stay with the backend endpoint, which answers 403 for non-finance
 * roles.
 */
export async function GET(request: Request) {
  const cookies = await readAuthCookies();
  const { refresh } = cookies;
  let access = cookies.access;
  if (!access && !refresh) {
    return denied("Sign in to export payment reports.", 401);
  }

  const query = upstreamQuery(new URL(request.url).searchParams);

  if (isDemoMode()) {
    // Build the export from the seeded payments the demo API serves.
    const result = demoRequest<{ results: Record<string, unknown>[] }>(
      "/payments/?page_size=200",
      { accessToken: access ?? undefined },
    );
    const payments =
      result.body && result.body.success === true ? result.body.data.results : [];
    return new NextResponse(demoPaymentsCsv(payments), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          query.includes("kind=outstanding")
            ? 'attachment; filename="outstanding.csv"'
            : 'attachment; filename="payments.csv"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const target = `${API_BASE_URL}/payments/reports/export/${query ? `?${query}` : ""}`;
  const call = (token: string | null) =>
    fetch(target, {
      headers: {
        Accept: "text/csv",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    });

  let rotated: TokenPair | null = null;

  try {
    let upstream = await call(access);

    if (upstream.status === 401 && refresh) {
      const refreshed = await backendRequest<TokenPair>("/auth/refresh/", {
        method: "POST",
        body: { refresh },
      });
      if (refreshed.ok && refreshed.body && refreshed.body.success !== false) {
        rotated = refreshed.body.data;
        access = rotated.access;
        upstream = await call(access);
      }
    }

    if (!upstream.ok) {
      // A 4xx is the backend's own answer (expired session, wrong role): pass the
      // status through so the failure can be diagnosed. An upstream fault is
      // collapsed to a generic message because its body may leak internals.
      console.error("[reports-export] upstream rejected", {
        status: upstream.status,
        query,
      });
      if (upstream.status === 401) {
        return denied("Your session expired. Sign in again to export the report.", 401);
      }
      if (upstream.status === 403) {
        return denied("You do not have access to payment reports.", 403);
      }
      if (upstream.status >= 400 && upstream.status < 500) {
        return denied("The report could not be exported with those filters.", upstream.status);
      }
      return denied("The report service is unavailable. Please try again.", 502);
    }

    // Only bytes that Django itself labels as CSV are streamed: forwarding an
    // error envelope under a `.csv` name is how a download turns into a file the
    // finance officer cannot open.
    const contentType = upstream.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("text/csv")) {
      console.error("[reports-export] unexpected content type", { contentType, query });
      return denied("The report service returned an unexpected document.", 502);
    }

    const response = new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition":
          upstream.headers.get("content-disposition") ?? 'attachment; filename="payments.csv"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
    if (rotated) setAuthCookies(response, rotated);
    return response;
  } catch (error) {
    // Fails closed: a backend outage never leaks a finance document.
    logServerFailure("reports-export", error, { query });
    return denied("The report service is unavailable. Please try again.", 502);
  }
}
