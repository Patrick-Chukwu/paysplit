import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, createApiClient } from "./client";
import { SESSION_EXPIRED_HEADER } from "./session-expired";

const PROXY = `${window.location.origin}/api/proxy`;
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const onSessionExpired = vi.fn();
let client: ReturnType<typeof createApiClient>;

beforeEach(() => {
  onSessionExpired.mockReset();
  client = createApiClient({ onSessionExpired });
  window.history.replaceState(null, "", "/destinations?tab=wallets");
});

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

describe("successful requests", () => {
  it("returns parsed JSON and sends the query string through the proxy", async () => {
    server.use(
      http.get(`${PROXY}/transactions`, ({ request }) => {
        const url = new URL(request.url);
        return HttpResponse.json({ type: url.searchParams.get("type"), page: url.searchParams.get("page") });
      }),
    );
    const data = await client.request("/transactions", { query: { type: "wallet", page: 2, search: undefined } });
    expect(data).toEqual({ type: "wallet", page: "2" });
  });

  it("sends a JSON body with a JSON content type", async () => {
    server.use(
      http.post(`${PROXY}/wallets`, async ({ request }) =>
        HttpResponse.json({ contentType: request.headers.get("content-type"), body: await request.json() }),
      ),
    );
    const data = await client.request("/wallets", { method: "POST", body: { name: "Rent" } });
    expect(data).toEqual({ contentType: "application/json", body: { name: "Rent" } });
  });

  it("returns undefined for an empty response", async () => {
    server.use(http.delete(`${PROXY}/wallets/abc`, () => new HttpResponse(null, { status: 204 })));
    await expect(client.request("/wallets/abc", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("validates the response against a schema", async () => {
    server.use(http.get(`${PROXY}/categories`, () => HttpResponse.json([{ id: "1", name: "Savings" }])));
    const schema = z.array(z.object({ id: z.string(), name: z.string() }));
    await expect(client.request("/categories", { schema })).resolves.toEqual([{ id: "1", name: "Savings" }]);
  });
});

describe("error mapping", () => {
  it("maps a NestJS error with a single message", async () => {
    server.use(
      http.post(`${PROXY}/auth/password/verify-code`, () =>
        HttpResponse.json({ message: "Invalid or expired code", error: "Unauthorized", statusCode: 401 }, { status: 401 }),
      ),
    );
    const error = await captureError(client.request("/auth/password/verify-code", { method: "POST", body: {} }));
    expect(error).toMatchObject({ status: 401, code: "UNAUTHORIZED", message: "Invalid or expired code" });
    expect(error.details).toEqual(["Invalid or expired code"]);
  });

  it("maps a validation error with a list of messages", async () => {
    const messages = ["email must be an email", "password should not be empty"];
    server.use(
      http.post(`${PROXY}/auth/signup`, () =>
        HttpResponse.json({ message: messages, error: "Bad Request", statusCode: 400 }, { status: 400 }),
      ),
    );
    const error = await captureError(client.request("/auth/signup", { method: "POST", body: {} }));
    expect(error).toMatchObject({ status: 400, code: "BAD_REQUEST", message: messages.join(". ") });
    expect(error.details).toEqual(messages);
  });

  it.each([
    [409, "Conflict", "CONFLICT"],
    [422, "Unprocessable Entity", "UNPROCESSABLE_ENTITY"],
    [429, "Too Many Requests", "TOO_MANY_REQUESTS"],
    [503, "Service Unavailable", "SERVICE_UNAVAILABLE"],
  ])("turns a %i %s into the code %s", async (status, name, code) => {
    server.use(
      http.get(`${PROXY}/banks`, () => HttpResponse.json({ message: "Nope", error: name, statusCode: status }, { status })),
    );
    expect(await captureError(client.request("/banks"))).toMatchObject({ status, code, message: "Nope" });
  });

  it("prefers the API's own code when it sends one", async () => {
    server.use(
      http.post(`${PROXY}/kyc/identity/nigeria`, () =>
        HttpResponse.json(
          { message: "Name does not match", error: "Unprocessable Entity", statusCode: 422, code: "NAME_MISMATCH" },
          { status: 422 },
        ),
      ),
    );
    const error = await captureError(client.request("/kyc/identity/nigeria", { method: "POST", body: {} }));
    expect(error).toMatchObject({ status: 422, code: "NAME_MISMATCH" });
  });

  it("falls back to the status when the error body is not JSON", async () => {
    server.use(http.get(`${PROXY}/banks`, () => new HttpResponse("<html>Bad gateway</html>", { status: 502 })));
    const error = await captureError(client.request("/banks"));
    expect(error).toMatchObject({ status: 502, code: "SERVER_ERROR", message: "Something went wrong. Please try again." });
  });

  it("reports a network failure as status 0", async () => {
    server.use(http.get(`${PROXY}/banks`, () => HttpResponse.error()));
    expect(await captureError(client.request("/banks"))).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });

  it("reports a response that fails the schema", async () => {
    server.use(http.get(`${PROXY}/categories`, () => HttpResponse.json({ unexpected: true })));
    const error = await captureError(client.request("/categories", { schema: z.array(z.string()) }));
    expect(error).toMatchObject({ status: 200, code: "INVALID_RESPONSE" });
  });

  it("reports a successful response that is not JSON", async () => {
    server.use(http.get(`${PROXY}/banks`, () => new HttpResponse("not json", { status: 200 })));
    expect(await captureError(client.request("/banks"))).toMatchObject({ code: "INVALID_RESPONSE" });
  });
});

describe("expired sessions", () => {
  it("sends the user to sign-in with the current page as next", async () => {
    server.use(
      http.get(
        `${PROXY}/wallets`,
        () =>
          HttpResponse.json(
            { message: "Missing or invalid Authorization header", error: "Unauthorized", statusCode: 401 },
            { status: 401, headers: { [SESSION_EXPIRED_HEADER]: "1" } },
          ),
      ),
    );
    const error = await captureError(client.request("/wallets"));
    expect(error.status).toBe(401);
    expect(onSessionExpired).toHaveBeenCalledWith("/sign-in?next=%2Fdestinations%3Ftab%3Dwallets");
  });

  it("does not sign out on a 401 that is not about the session", async () => {
    server.use(
      http.post(`${PROXY}/auth/password/verify-code`, () =>
        HttpResponse.json({ message: "Invalid or expired code", error: "Unauthorized", statusCode: 401 }, { status: 401 }),
      ),
    );
    await captureError(client.request("/auth/password/verify-code", { method: "POST", body: {} }));
    expect(onSessionExpired).not.toHaveBeenCalled();
  });
});

describe("download", () => {
  it("returns the file and its suggested name", async () => {
    server.use(
      http.get(
        `${PROXY}/transactions/export`,
        () =>
          new HttpResponse("reference,amount\nPAY-1,85000000\n", {
            headers: { "content-type": "text/csv", "content-disposition": 'attachment; filename="statement.csv"' },
          }),
      ),
    );
    const { blob, filename } = await client.download("/transactions/export", { query: { type: "all" } });
    expect(filename).toBe("statement.csv");
    expect(await blob.text()).toBe("reference,amount\nPAY-1,85000000\n");
  });
});
