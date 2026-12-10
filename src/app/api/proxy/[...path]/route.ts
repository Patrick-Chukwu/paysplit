import type { NextRequest } from "next/server";
import { checkProxyPath } from "@/lib/api/proxy-allowlist";
import { SESSION_EXPIRED_HEADER } from "@/lib/api/session-expired";
import { errorResponse, fetchUpstream, relayResponse } from "@/lib/api/upstream";
import { clearSessionToken, getSessionToken } from "@/lib/session";

const FORWARDED_REQUEST_HEADERS = ["content-type", "accept"];

async function forward(request: NextRequest, context: RouteContext<"/api/proxy/[...path]">): Promise<Response> {
  const { path } = await context.params;
  const decision = checkProxyPath(request.method, path);
  if (!decision.allowed) {
    return decision.reason === "method-not-allowed"
      ? errorResponse(405, "Method Not Allowed", "This action is not available.")
      : errorResponse(404, "Not Found", "This resource does not exist.");
  }

  const token = decision.isPublic ? undefined : await getSessionToken();
  if (!decision.isPublic && !token) {
    return errorResponse(401, "Unauthorized", "Please sign in to continue.", { [SESSION_EXPIRED_HEADER]: "1" });
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) {
      headers.set(name, value);
    }
  }

  // Buffering keeps multipart boundaries and content length intact; uploads
  // are capped at a few megabytes by the API, so memory use stays small.
  const hasBody = request.method !== "GET" && request.body !== null;
  const upstream = await fetchUpstream({
    method: request.method,
    path: decision.path,
    search: request.nextUrl.search,
    token,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
  });

  if (upstream.status === 401 && token) {
    await clearSessionToken();
    return relayResponse(upstream, { [SESSION_EXPIRED_HEADER]: "1" });
  }
  return relayResponse(upstream);
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
