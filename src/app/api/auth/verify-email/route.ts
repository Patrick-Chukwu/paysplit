import { z } from "zod";
import { verifyEmailResponseSchema } from "@/features/auth/schemas";
import type { VerifyEmailResult } from "@/features/auth/types";
import { errorResponse, postJsonUpstream, relayResponse } from "@/lib/api/upstream";
import { setSetupToken } from "@/lib/session";

const verifyEmailRequestSchema = z.object({
  email: z.string(),
  code: z.string(),
});

export async function POST(request: Request): Promise<Response> {
  const parsedRequest = verifyEmailRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsedRequest.success) {
    return errorResponse(400, "Bad Request", "Enter your email and the 6-digit code.");
  }

  const upstream = await postJsonUpstream("/auth/email/verify", parsedRequest.data);
  if (!upstream.ok) {
    return relayResponse(upstream);
  }

  const parsedResponse = verifyEmailResponseSchema.safeParse(await upstream.json().catch(() => null));
  if (!parsedResponse.success) {
    return errorResponse(502, "Bad Gateway", "Verification failed because the service sent an unexpected response.");
  }

  const { setupToken, setupTokenExpiresIn, message, user } = parsedResponse.data;
  await setSetupToken(setupToken, setupTokenExpiresIn);
  const result: VerifyEmailResult = { message, user };
  return Response.json(result, { headers: { "cache-control": "no-store" } });
}
