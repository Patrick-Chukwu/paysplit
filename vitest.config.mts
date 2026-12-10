import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./src/test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    env: {
      // Pin the process time zone away from Lagos, so tests prove the helpers
      // use Africa/Lagos explicitly rather than the machine's zone.
      TZ: "America/Los_Angeles",
      API_BASE_URL: "https://api.test/api/v1",
    },
  },
});
