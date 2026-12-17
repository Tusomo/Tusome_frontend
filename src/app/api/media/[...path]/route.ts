import { NextResponse } from "next/server";

import { API_BASE_URL, backendForward, backendRequest } from "@/lib/api/backend";
import type { TokenPair } from "@/lib/api/types";
import { setAuthCookies } from "@/lib/auth/route-helpers";
import { readAuthCookies } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/demo/config";
import { demoPlaceholderPdf } from "@/lib/demo/documents";

const MEDIA_BASE_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteContext = { params: Promise<{ path: string[] }> };

function denied(message: string, status: number) {
  return NextResponse.json({ success: false, message, errors: {} }, { status });
}

/**
 * Stored paths always start with the owning record id, e.g.
 * `resources/<resource id>/<hash>.pdf` or `class-materials/<class id>/<hash>.pdf`.
 * The matching detail endpoint is what proves the caller may read the bytes.
 *
 * Every `*_upload_path` helper in the backend must appear here, otherwise local
 * and self-hosted storage answers 404 for those files.
 */
const OWNER_ENDPOINTS: Record<string, (id: string) => string> = {
  resources: (id) => `/resources/${id}/`,
  library: (id) => `/library/${id}/`,
  "class-materials": (id) => `/classes/${id}/materials/`,
  "past-papers": (id) => `/past-papers/${id}/`,
  assessments: (id) => `/assessments/${id}/`,
  questions: (id) => `/questions/${id}/files/`,
  "assessment-submissions": (id) => `/attempts/${id}/`,
  whiteboards: (id) => `/whiteboards/${id}/`,
};

function ownerEndpointFor(segments: string[]): string | null {
  const [prefix, id] = segments;
  const build = prefix ? OWNER_ENDPOINTS[prefix] : undefined;
  if (!build || !UUID.test(id ?? "")) return null;
  return build(id);
}

/** Keeps a client-supplied download name harmless and readable. */
function safeFilename(name: string | null, fallback: string): string {
  const last = (name ?? "").split(/[\\/]/).pop() ?? "";
  const cleaned = last
    .replace(/[\u0000-\u001f\u007f"<>|:*?]/g, "")
    .trim();
  return (cleaned || fallback).slice(0, 120);
}

function contentDisposition(filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

/**
 * Streams locally stored media (development and self-hosted deployments).
 *
 * Only paths that belong to a record the caller can read are served: the
 * owning API endpoint is re-checked with the caller's token before any bytes
 * leave the backend, so drafts stay invisible to students and library files
 * stay private to their tutor. Cloud R2 URLs are absolute and bypass this route
 * entirely.
 */
export async function GET(request: Request, context: RouteContext) {
  const cookies = await readAuthCookies();
  const { refresh } = cookies;
  let access = cookies.access;
  if (!access && !refresh) {
    return denied("Sign in to open this file.", 401);
  }

  const { path } = await context.params;
  // Accept both "/api/media/resources/…" and a MEDIA_URL-prefixed "media/…".
  const segments = path[0] === "media" ? path.slice(1) : path;
  if (segments.length === 0) {
    return denied("That file is no longer available.", 404);
  }

  const ownerEndpoint = ownerEndpointFor(segments);
  // Unknown prefixes are refused instead of streamed unchecked.
  if (!ownerEndpoint) {
    return denied("That file is not available to you.", 404);
  }

  const { searchParams } = new URL(request.url);
  const wantsDownload = searchParams.get("download") === "1";
  const fallbackName = segments[segments.length - 1] ?? "download";

  if (isDemoMode()) {
    // Demo mode stores no bytes. A PDF link still deserves an openable answer.
    if (fallbackName.toLowerCase().endsWith(".pdf")) {
      return new NextResponse(demoPlaceholderPdf(`Smart Revision demo file: ${fallbackName}`), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Cache-Control": "private, max-age=300",
          "X-Content-Type-Options": "nosniff",
          "Content-Disposition": wantsDownload
            ? contentDisposition(safeFilename(searchParams.get("name"), fallbackName))
            : "inline",
        },
      });
    }
    return denied("That file is not available in demo mode.", 404);
  }

  let rotated: TokenPair | null = null;

  try {
    let check = await backendForward<unknown>(ownerEndpoint, {
      accessToken: access ?? undefined,
    });

    if (check.status === 401 && refresh) {
      const refreshed = await backendRequest<TokenPair>("/auth/refresh/", {
        method: "POST",
        body: { refresh },
      });
      if (refreshed.ok && refreshed.body && refreshed.body.success !== false) {
        rotated = refreshed.body.data;
        access = rotated.access;
        check = await backendForward<unknown>(ownerEndpoint, {
          accessToken: access,
        });
      }
    }

    // 403/404/outage all look the same to the caller: no file.
    if (!check.ok) {
      return denied("That file is not available to you.", 404);
    }

    const target = `${MEDIA_BASE_URL}/media/${segments.map(encodeURIComponent).join("/")}`;
    const upstream = await fetch(target, { cache: "no-store" });
    if (!upstream.ok || !upstream.body) {
      return denied(
        "That file is no longer available.",
        upstream.status === 404 ? 404 : 502,
      );
    }

    const response = new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
        "Content-Length": upstream.headers.get("content-length") ?? "",
        "Cache-Control": "private, max-age=300",
        // A stored ".pdf" must never be sniffed into an HTML document.
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": wantsDownload
          ? contentDisposition(safeFilename(searchParams.get("name"), fallbackName))
          : (upstream.headers.get("content-disposition") ?? "inline"),
      },
    });

    if (rotated) setAuthCookies(response, rotated);
    return response;
  } catch {
    // Fails closed: a backend outage never leaks a file.
    return denied("The file service is unavailable. Please try again.", 502);
  }
}
