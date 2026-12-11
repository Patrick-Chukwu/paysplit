// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { SESSION_COOKIE } from "@/lib/session-cookies";
import { proxy } from "./proxy";

function visit(path: string, signedIn: boolean) {
  const request = new NextRequest(`http://localhost${path}`);
  if (signedIn) {
    request.cookies.set(SESSION_COOKIE, "token");
  }
  return proxy(request);
}

describe("proxy on the landing page", () => {
  it("lets a signed-out visitor see the landing page", () => {
    const response = visit("/", false);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("sends a signed-in user to the dashboard", () => {
    const response = visit("/", true);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/dashboard");
  });
});
