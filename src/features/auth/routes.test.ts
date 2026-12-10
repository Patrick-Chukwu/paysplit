// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiAuthTokenResponse,
  apiOnboarding,
  apiVerifyEmailResponse,
  browserUser,
  TEST_SETUP_TOKEN,
  TEST_TOKEN,
} from "@/test/fixtures/auth";

const session = vi.hoisted(() => ({
  getSessionToken: vi.fn(),
  setSessionToken: vi.fn(),
  clearSessionToken: vi.fn(),
  getSetupToken: vi.fn(),
  setSetupToken: vi.fn(),
  clearSetupToken: vi.fn(),
}));
vi.mock("@/lib/session", () => session);

const { POST: login } = await import("@/app/api/auth/login/route");
const { POST: setPassword } = await import("@/app/api/auth/set-password/route");
const { POST: verifyEmail } = await import("@/app/api/auth/verify-email/route");

const API = "https://api.test/api/v1";
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() => {
  Object.values(session).forEach((mock) => mock.mockReset());
});

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/auth", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const expectedSession = { user: browserUser, onboarding: apiOnboarding };

describe("POST /api/auth/login", () => {
  it("stores the token for expiresIn seconds and returns only the session", async () => {
    let sentBody: unknown;
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(apiAuthTokenResponse);
      }),
    );

    const response = await login(jsonRequest({ email: "ada@example.com", password: "pw", rememberMe: true }));

    expect(sentBody).toEqual({ email: "ada@example.com", password: "pw", rememberMe: true });
    expect(session.setSessionToken).toHaveBeenCalledWith(TEST_TOKEN, 86400);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual(expectedSession);
    expect(JSON.stringify(body)).not.toContain(TEST_TOKEN);
    expect(body.user).not.toHaveProperty("roleId");
  });

  it("passes an API error through without setting a cookie", async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ message: "Invalid email or password", error: "Unauthorized", statusCode: 401 }, { status: 401 }),
      ),
    );
    const response = await login(jsonRequest({ email: "ada@example.com", password: "wrong" }));
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ message: "Invalid email or password" });
    expect(session.setSessionToken).not.toHaveBeenCalled();
  });

  it("refuses an unexpected success body", async () => {
    server.use(http.post(`${API}/auth/login`, () => HttpResponse.json({ accessToken: TEST_TOKEN })));
    const response = await login(jsonRequest({ email: "ada@example.com", password: "pw" }));
    expect(response.status).toBe(502);
    expect(session.setSessionToken).not.toHaveBeenCalled();
  });

  it("rejects a malformed request before calling the API", async () => {
    const response = await login(jsonRequest({ email: "ada@example.com" }));
    expect(response.status).toBe(400);
  });
});

describe("POST /api/auth/set-password", () => {
  it("sends the setup token, signs the user in and clears the setup cookie", async () => {
    session.getSetupToken.mockResolvedValue(TEST_SETUP_TOKEN);
    let authorization: string | null = null;
    server.use(
      http.post(`${API}/auth/password/set`, ({ request }) => {
        authorization = request.headers.get("authorization");
        return HttpResponse.json(apiAuthTokenResponse);
      }),
    );

    const response = await setPassword(jsonRequest({ password: "pw", confirmPassword: "pw" }));

    expect(authorization).toBe(`Bearer ${TEST_SETUP_TOKEN}`);
    expect(session.setSessionToken).toHaveBeenCalledWith(TEST_TOKEN, 86400);
    expect(session.clearSetupToken).toHaveBeenCalled();
    expect(await response.json()).toEqual(expectedSession);
  });

  it("keeps the setup cookie after a validation error", async () => {
    session.getSetupToken.mockResolvedValue(TEST_SETUP_TOKEN);
    server.use(
      http.post(`${API}/auth/password/set`, () =>
        HttpResponse.json({ message: ["password is too weak"], error: "Bad Request", statusCode: 400 }, { status: 400 }),
      ),
    );
    const response = await setPassword(jsonRequest({ password: "pw", confirmPassword: "pw" }));
    expect(response.status).toBe(400);
    expect(session.clearSetupToken).not.toHaveBeenCalled();
    expect(session.setSessionToken).not.toHaveBeenCalled();
  });

  it("answers 401 when the setup cookie has expired", async () => {
    session.getSetupToken.mockResolvedValue(undefined);
    const response = await setPassword(jsonRequest({ password: "pw", confirmPassword: "pw" }));
    expect(response.status).toBe(401);
  });
});

describe("POST /api/auth/verify-email", () => {
  it("stores the setup token for its lifetime and returns the message and user", async () => {
    server.use(http.post(`${API}/auth/email/verify`, () => HttpResponse.json(apiVerifyEmailResponse)));

    const response = await verifyEmail(jsonRequest({ email: "ada@example.com", code: "123456" }));

    expect(session.setSetupToken).toHaveBeenCalledWith(TEST_SETUP_TOKEN, 900);
    const body = await response.json();
    expect(body).toEqual({ message: apiVerifyEmailResponse.message, user: { ...browserUser, passwordSetAt: null } });
    expect(JSON.stringify(body)).not.toContain(TEST_SETUP_TOKEN);
  });
});
