import "server-only";
import { getServerEnv } from "@/lib/env";

const UPSTREAM_TIMEOUT_MS = 30_000;

/** The error body the API returns, for example `{ message, error: "Unauthorized", statusCode: 401 }`. */
export type ApiErrorBody = {
  message: string | string[];
  error: string;
  statusCode: number;
};

/** Builds a JSON error response in the same shape the API uses, so the client handles one format. */
export function errorResponse(statusCode: number, error: string, message: string, headers?: HeadersInit): Response {
  const body: ApiErrorBody = { message, error, statusCode };
  return Response.json(body, { status: statusCode, headers });
}

type UpstreamInit = {
  method: string;
  /** Path below the API base URL, already encoded, starting with "/". */
  path: string;
  search?: string;
  token?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
};

/**
 * Calls the PaySplit API from the server. A network failure or timeout becomes
 * a 502 or 504 response rather than an exception, so route handlers can return
 * the result directly.
 */
export async function fetchUpstream({ method, path, search = "", token, headers, body }: UpstreamInit): Promise<Response> {
  const requestHeaders = new Headers(headers);
  requestHeaders.set("accept", requestHeaders.get("accept") ?? "application/json");
  if (token) {
    requestHeaders.set("authorization", `Bearer ${token}`);
  }

  try {
    return await fetch(`${getServerEnv().API_BASE_URL}${path}${search}`, {
      method,
      headers: requestHeaders,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return errorResponse(504, "Gateway Timeout", "The PaySplit service took too long to respond. Please try again.");
    }
    return errorResponse(502, "Bad Gateway", "The PaySplit service could not be reached. Please try again.");
  }
}

const RELAYED_HEADERS = ["content-type", "content-disposition", "cache-control", "retry-after"];

/**
 * Copies an API response for the browser. Only a known set of headers is
 * passed on: content-encoding and content-length no longer match the decoded
 * body, and nothing else from the API needs to reach the browser.
 */
export function relayResponse(upstream: Response, extraHeaders?: HeadersInit): Response {
  const headers = new Headers();
  for (const name of RELAYED_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) {
      headers.set(name, value);
    }
  }
  if (!headers.has("cache-control")) {
    headers.set("cache-control", "no-store");
  }
  new Headers(extraHeaders).forEach((value, name) => headers.set(name, value));
  return new Response(upstream.body, { status: upstream.status, headers });
}

/** Sends a JSON body to the API. */
export function postJsonUpstream(path: string, body: unknown, token?: string): Promise<Response> {
  return fetchUpstream({
    method: "POST",
    path,
    token,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
