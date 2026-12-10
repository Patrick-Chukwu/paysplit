// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_EXPIRED_HEADER } from "@/lib/api/session-expired";
import { TEST_TOKEN } from "@/test/fixtures/auth";

const session = vi.hoisted(() => ({
  getSessionToken: vi.fn(),
  setSessionToken: vi.fn(),
  clearSessionToken: vi.fn(),
}));
vi.mock("@/lib/session", () => session);

const { POST: changePassword } = await import("./route");

const API = "https://api.test/api/v1";
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() => {
  Object.values(session).forEach((mock) => mock.mockReset());
  session.getSessionToken.mockResolvedValue(TEST_TOKEN);
});

const body = { currentPassword: "Old@pass1", newPassword: "New@pass2", confirmPassword: "New@pass2" };

function request(payload: unknown = body): Request {
  return new Request("http://localhost/api/auth/change-password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

describe("POST /api/auth/change-password", () => {
  it("sends the passwords with the session token, stores the new token and hides it from the browser", async () => {
    let sent: { auth: string | null; body: unknown } | undefined;
    server.use(
      http.post(`${API}/auth/password/change`, async ({ request: upstream }) => {
        sent = { auth: upstream.headers.get("authorization"), body: await upstream.json() };
        return HttpResponse.json({ accessToken: "new-token", tokenType: "Bearer", expiresIn: 86400 });
      }),
    );

    const response = await changePassword(request());

    expect(sent).toEqual({ auth: `Bearer ${TEST_TOKEN}`, body });
    expect(session.setSessionToken).toHaveBeenCalledWith("new-token", 86400);
    expect(await response.json()).toEqual({ signedOut: false });
  });

  it("signs the browser out when the success body carries no usable token", async () => {
    server.use(http.post(`${API}/auth/password/change`, () => HttpResponse.json({ message: "Password changed" })));

    const response = await changePassword(request());

    expect(session.clearSessionToken).toHaveBeenCalled();
    expect(session.setSessionToken).not.toHaveBeenCalled();
    expect(await response.json()).toEqual({ signedOut: true });
  });

  it("passes a wrong current password on as a form error and keeps the session", async () => {
    server.use(
      http.post(`${API}/auth/password/change`, () =>
        HttpResponse.json({ message: "Wrong password", error: "Unauthorized", code: "INVALID_CURRENT_PASSWORD", statusCode: 401 }, { status: 401 }),
      ),
    );

    const response = await changePassword(request());

    expect(response.status).toBe(401);
    expect(response.headers.get(SESSION_EXPIRED_HEADER)).toBeNull();
    expect(session.clearSessionToken).not.toHaveBeenCalled();
    expect(await response.json()).toMatchObject({ code: "INVALID_CURRENT_PASSWORD" });
  });

  it("ends the session when the API rejects the token itself", async () => {
    server.use(
      http.post(`${API}/auth/password/change`, () =>
        HttpResponse.json({ message: "Unauthorized", error: "Unauthorized", statusCode: 401 }, { status: 401 }),
      ),
    );

    const response = await changePassword(request());

    expect(response.status).toBe(401);
    expect(response.headers.get(SESSION_EXPIRED_HEADER)).toBe("1");
    expect(session.clearSessionToken).toHaveBeenCalled();
  });

  it("relays other errors unchanged", async () => {
    server.use(
      http.post(`${API}/auth/password/change`, () =>
        HttpResponse.json({ message: "Same", error: "Conflict", code: "PASSWORD_UNCHANGED", statusCode: 409 }, { status: 409 }),
      ),
    );

    const response = await changePassword(request());

    expect(response.status).toBe(409);
    expect(session.clearSessionToken).not.toHaveBeenCalled();
  });

  it("refuses without a session and without calling the API", async () => {
    session.getSessionToken.mockResolvedValue(undefined);

    const response = await changePassword(request());

    expect(response.status).toBe(401);
    expect(response.headers.get(SESSION_EXPIRED_HEADER)).toBe("1");
  });

  it("rejects a malformed body", async () => {
    const response = await changePassword(request({ currentPassword: "x" }));
    expect(response.status).toBe(400);
  });
});
