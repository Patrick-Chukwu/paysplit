import type { z } from "zod";
import { SESSION_EXPIRED_HEADER } from "./session-expired";

/**
 * A failed API call. `code` is the API's own code when it sends one, such as
 * "NAME_MISMATCH", otherwise its error name in upper snake case, such as
 * "BAD_REQUEST", otherwise a name for the status.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Every message when the API returns a list, for example one per invalid field. */
    readonly details: readonly string[] = [message],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type QueryValue = string | number | boolean | null | undefined;

export type RequestOptions<TSchema extends z.ZodType | undefined = undefined> = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Values left undefined, null or empty are not sent. */
  query?: Record<string, QueryValue>;
  /** Sent as JSON unless it is FormData, which is sent as multipart. */
  body?: unknown;
  /** Parses and validates the response body. */
  schema?: TSchema;
  signal?: AbortSignal;
};

type ResponseOf<TSchema, TFallback> = TSchema extends z.ZodType ? z.infer<TSchema> : TFallback;

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

function toCode(name: string): string {
  return name.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function statusName(status: number): string {
  if (status === 0) return "NETWORK_ERROR";
  if (status === 400) return "BAD_REQUEST";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 422) return "UNPROCESSABLE_ENTITY";
  if (status === 429) return "TOO_MANY_REQUESTS";
  return status >= 500 ? "SERVER_ERROR" : "HTTP_ERROR";
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};

  const messages = (Array.isArray(record.message) ? record.message : [record.message]).filter(
    (m): m is string => typeof m === "string" && m.trim() !== "",
  );
  const code =
    typeof record.code === "string" && record.code.trim() !== ""
      ? toCode(record.code)
      : typeof record.error === "string" && record.error.trim() !== ""
        ? toCode(record.error)
        : statusName(response.status);
  const message = messages.length > 0 ? messages.join(". ") : FALLBACK_MESSAGE;
  return new ApiError(response.status, code, message, messages.length > 0 ? messages : [message]);
}

function buildUrl(basePath: string, path: string, query: RequestOptions["query"]): URL {
  const url = new URL(`${basePath}/${path.replace(/^\/+/, "")}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  return url;
}

function currentPath(): string {
  return `${window.location.pathname}${window.location.search}`;
}

export type ApiClientOptions = {
  /** The route handlers the client calls: the API proxy, or the auth routes that manage the session cookie. */
  basePath?: "/api/proxy" | "/api/auth";
  /** Called when the session has expired; by default sends the browser to sign-in. */
  onSessionExpired?: (signInUrl: string) => void;
};

/** Creates a browser client for the BFF. Exported for tests; app code uses `apiClient` or `authClient`. */
export function createApiClient({
  basePath = "/api/proxy",
  onSessionExpired = (url) => window.location.assign(url),
}: ApiClientOptions = {}) {
  async function send(path: string, { method = "GET", query, body, signal }: RequestOptions<z.ZodType | undefined>) {
    const headers = new Headers({ accept: "application/json" });
    let payload: BodyInit | undefined;
    if (body instanceof FormData) {
      payload = body;
    } else if (body !== undefined) {
      headers.set("content-type", "application/json");
      payload = JSON.stringify(body);
    }

    let response: Response;
    try {
      response = await fetch(buildUrl(basePath, path, query), { method, headers, body: payload, signal, credentials: "same-origin" });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
      throw new ApiError(0, "NETWORK_ERROR", "Check your internet connection and try again.");
    }

    if (!response.ok) {
      const error = await toApiError(response);
      if (response.status === 401 && response.headers.get(SESSION_EXPIRED_HEADER)) {
        onSessionExpired(`/sign-in?${new URLSearchParams({ next: currentPath() })}`);
      }
      throw error;
    }
    return response;
  }

  /** Calls a JSON endpoint. Returns undefined for an empty response. */
  async function request<TResponse = unknown, TSchema extends z.ZodType | undefined = undefined>(
    path: string,
    options: RequestOptions<TSchema> = {},
  ): Promise<ResponseOf<TSchema, TResponse>> {
    const response = await send(path, options);
    const text = await response.text();
    let data: unknown;
    try {
      data = text === "" ? undefined : JSON.parse(text);
    } catch {
      throw new ApiError(response.status, "INVALID_RESPONSE", "The service sent an unexpected response.");
    }
    if (options.schema) {
      const parsed = options.schema.safeParse(data);
      if (!parsed.success) {
        throw new ApiError(response.status, "INVALID_RESPONSE", "The service sent an unexpected response.");
      }
      return parsed.data as ResponseOf<TSchema, TResponse>;
    }
    return data as ResponseOf<TSchema, TResponse>;
  }

  /** Downloads a file, such as the statement CSV, with its suggested filename. */
  async function download(path: string, options: Omit<RequestOptions, "schema" | "body"> = {}) {
    const response = await send(path, options);
    const disposition = response.headers.get("content-disposition") ?? "";
    const filename = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1];
    return { blob: await response.blob(), filename: filename ? decodeURIComponent(filename) : undefined };
  }

  return { request, download };
}

export const apiClient = createApiClient();

/** Calls /api/auth/*, which sets and clears the session cookie that /api/proxy relies on. */
export const authClient = createApiClient({ basePath: "/api/auth" });
