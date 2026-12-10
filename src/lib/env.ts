import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  API_BASE_URL: z.url({ protocol: /^https?$/ }).transform((url) => url.replace(/\/+$/, "")),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | undefined;

/**
 * Reads and validates server-only environment variables. Validation runs on
 * first use rather than at import time, so a build without the variable set
 * still succeeds and the error appears on the first request instead.
 */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }
  const result = serverEnvSchema.safeParse({ API_BASE_URL: process.env.API_BASE_URL });
  if (!result.success) {
    throw new Error(`Invalid server environment: ${z.prettifyError(result.error)}`);
  }
  cachedEnv = result.data;
  return cachedEnv;
}
