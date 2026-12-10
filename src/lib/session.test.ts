// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieStore = vi.hoisted(() => ({ set: vi.fn(), get: vi.fn(), delete: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));

const { setSessionToken, setSetupToken } = await import("./session");

beforeEach(() => {
  cookieStore.set.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("session cookies", () => {
  it("are httpOnly, Secure and SameSite=Lax in production, and last as long as the token", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await setSessionToken("token", 86400);
    await setSetupToken("setup", 900);
    expect(cookieStore.set).toHaveBeenNthCalledWith(1, "ps_session", "token", {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 86400,
    });
    expect(cookieStore.set).toHaveBeenNthCalledWith(2, "ps_setup", "setup", expect.objectContaining({ httpOnly: true, secure: true, maxAge: 900 }));
  });

  it("drop Secure in development, so they work on http://localhost", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await setSessionToken("token", 60);
    expect(cookieStore.set).toHaveBeenCalledWith("ps_session", "token", expect.objectContaining({ secure: false }));
  });
});
