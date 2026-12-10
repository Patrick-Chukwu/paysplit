import { z } from "zod";
import type { ChangePasswordResult } from "@/features/profile/schemas";
import { SESSION_EXPIRED_HEADER } from "@/lib/api/session-expired";
import { errorResponse, postJsonUpstream, relayResponse } from "@/lib/api/upstream";
import { clearSessionToken, getSessionToken, setSessionToken } from "@/lib/session";

const changePasswordRequestSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string(),
  confirmPassword: z.string(),
});

/*
 * The spec says a successful change returns a fresh access token but gives no
 * schema. These are the names /auth/login uses; if the body does not match,
 * the user is signed out and asked to sign in with the new password rather
 * than left holding a token the API may have revoked.
 */
const changePasswordTokenSchema = z.object({
  accessToken: z.string().min(1),
  expiresIn: z.number().int().positive(),
});

const INVALID_CURRENT_PASSWORD = "INVALID_CURRENT_PASSWORD";

/**
 * Changes the password through the server so the new token never reaches the
 * browser. Unlike the proxy, a 401 for a wrong current password is passed on
 * as a form error instead of ending the session.
 */
export async function POST(request: Request): Promise<Response> {
  const token = await getSessionToken();
  if (!token) {
    return errorResponse(401, "Unauthorized", "Please sign in to continue.", { [SESSION_EXPIRED_HEADER]: "1" });
  }

  const parsedRequest = changePasswordRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsedRequest.success) {
    return errorResponse(400, "Bad Request", "Enter your current password and your new password twice.");
  }

  const upstream = await postJsonUpstream("/auth/password/change", parsedRequest.data, token);

  if (upstream.status === 401) {
    const body: unknown = await upstream.json().catch(() => null);
    const code = typeof body === "object" && body !== null ? (body as Record<string, unknown>).code : undefined;
    if (code === INVALID_CURRENT_PASSWORD) {
      return Response.json(body, { status: 401, headers: { "cache-control": "no-store" } });
    }
    await clearSessionToken();
    return errorResponse(401, "Unauthorized", "Please sign in to continue.", { [SESSION_EXPIRED_HEADER]: "1" });
  }
  if (!upstream.ok) {
    return relayResponse(upstream);
  }

  const parsed = changePasswordTokenSchema.safeParse(await upstream.json().catch(() => null));
  const result: ChangePasswordResult = { signedOut: !parsed.success };
  if (parsed.success) {
    await setSessionToken(parsed.data.accessToken, parsed.data.expiresIn);
  } else {
    await clearSessionToken();
  }
  return Response.json(result, { headers: { "cache-control": "no-store" } });
}
