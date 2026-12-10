// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

async function loadEnv() {
  vi.resetModules();
  return (await import("./env")).getServerEnv();
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getServerEnv", () => {
  it("reads API_BASE_URL from the environment and drops a trailing slash", async () => {
    vi.stubEnv("API_BASE_URL", "https://api.example.com/api/v1/");
    expect(await loadEnv()).toEqual({ API_BASE_URL: "https://api.example.com/api/v1" });
  });

  it("fails clearly when it is missing", async () => {
    vi.stubEnv("API_BASE_URL", "");
    await expect(loadEnv()).rejects.toThrow("Invalid server environment");
  });

  it("refuses plain http in production, where the token would travel unencrypted", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("API_BASE_URL", "http://api.example.com/api/v1");
    await expect(loadEnv()).rejects.toThrow("Invalid server environment");
  });

  it("allows http outside production, for a local API", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("API_BASE_URL", "http://localhost:4000/api/v1");
    expect(await loadEnv()).toEqual({ API_BASE_URL: "http://localhost:4000/api/v1" });
  });
});
