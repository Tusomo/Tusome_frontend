import { proxyToBackend } from "@/lib/api/proxy";

type RouteContext = { params: Promise<{ path: string[] }> };

/**
 * Single BFF entry point for every JSON/multipart API call.
 * Example: /api/proxy/resources/create/ → Django /api/v1/resources/create/
 */
export async function GET(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return proxyToBackend(request, path);
}

export async function POST(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return proxyToBackend(request, path);
}

export async function PATCH(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return proxyToBackend(request, path);
}

export async function PUT(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return proxyToBackend(request, path);
}

export async function DELETE(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return proxyToBackend(request, path);
}
