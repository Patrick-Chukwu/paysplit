import "server-only";
import { errorResponse, relayResponse } from "@/lib/api/upstream";
import { setSessionToken } from "@/lib/session";
import { z } from "zod";
import { sessionSchema, verifyEmailResultSchema } from "./schemas";
import type { Session } from "./types";

/** The body of /auth/login and /auth/password/set, which carries the access token. */
export const authTokenResponseSchema = sessionSchema.extend({
  accessToken: z.string().min(1),
  tokenType: z.string(),
  expiresIn: z.number().int().positive(),
});

/** The body of /auth/email/verify, which carries the setup token. */
export const verifyEmailResponseSchema = verifyEmailResultSchema.extend({
  setupToken: z.string().min(1),
  setupTokenExpiresIn: z.number().int().positive(),
});

/**
 * Finishes a sign-in from an API response that carries an access token
 * (/auth/login or /auth/password/set): stores the token in the session cookie
 * and returns only the Session to the browser. Error responses pass through.
 */
export async function respondWithSession(upstream: Response): Promise<Response> {
  if (!upstream.ok) {
    return relayResponse(upstream);
  }

  const parsed = authTokenResponseSchema.safeParse(await upstream.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(502, "Bad Gateway", "Sign-in failed because the service sent an unexpected response.");
  }

  const { accessToken, expiresIn, user, onboarding } = parsed.data;
  await setSessionToken(accessToken, expiresIn);
  const session: Session = { user, onboarding };
  return Response.json(session, { headers: { "cache-control": "no-store" } });
}
