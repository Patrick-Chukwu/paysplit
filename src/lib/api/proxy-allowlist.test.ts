import { describe, expect, it } from "vitest";
import { checkProxyPath } from "./proxy-allowlist";

describe("checkProxyPath", () => {
  it("allows a listed path and attaches the session", () => {
    expect(checkProxyPath("GET", ["wallets"])).toEqual({ allowed: true, isPublic: false, path: "/wallets" });
  });

  it("allows public endpoints without the session", () => {
    expect(checkProxyPath("GET", ["kyc", "countries"])).toMatchObject({ allowed: true, isPublic: true });
    expect(checkProxyPath("POST", ["auth", "signup"])).toMatchObject({ allowed: true, isPublic: true });
  });

  it("matches an id segment", () => {
    expect(checkProxyPath("PATCH", ["wallets", "3f2a-41bc"])).toMatchObject({ allowed: true, path: "/wallets/3f2a-41bc" });
  });

  it("prefers a fixed segment over an id", () => {
    expect(checkProxyPath("GET", ["wallets", "activity"])).toMatchObject({ allowed: true });
    expect(checkProxyPath("DELETE", ["wallets", "activity"])).toEqual({ allowed: false, reason: "method-not-allowed" });
  });

  it.each([
    [["admin", "overview"]],
    [["admin", "users", "123"]],
    [["admin", "auth", "login"]],
  ])("never allows admin endpoints: %j", (segments) => {
    expect(checkProxyPath("GET", segments)).toEqual({ allowed: false, reason: "not-found" });
  });

  it.each([
    ["POST", ["auth", "login"]],
    ["POST", ["auth", "email", "verify"]],
    ["POST", ["auth", "password", "set"]],
    ["POST", ["auth", "logout"]],
    ["POST", ["salary-account", "simulate-credit"]],
    ["GET", ["health"]],
  ])("keeps %s %j away from the proxy", (method, segments) => {
    expect(checkProxyPath(method, segments)).toMatchObject({ allowed: false });
  });

  it.each([[["wallets", ".."]], [["wallets", "."]], [["..", "admin"]], [["wallets", "a%2Fb"]], [["wallets", ""]], [[]]])(
    "rejects unsafe segments: %j",
    (segments) => {
      expect(checkProxyPath("GET", segments)).toEqual({ allowed: false, reason: "not-found" });
    },
  );

  it("leaves password changes to /api/auth, which stores the new token", () => {
    expect(checkProxyPath("POST", ["auth", "password", "change"])).toEqual({ allowed: false, reason: "not-found" });
  });

  it("rejects a method the endpoint does not support", () => {
    expect(checkProxyPath("DELETE", ["transactions"])).toEqual({ allowed: false, reason: "method-not-allowed" });
  });
});
