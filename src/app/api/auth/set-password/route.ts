import { z } from "zod";
import { respondWithSession } from "@/features/auth/server";
import { errorResponse, postJsonUpstream } from "@/lib/api/upstream";
import { clearSetupToken, getSetupToken } from "@/lib/session";

const setPasswordRequestSchema = z.object({
  password: z.string(),
  confirmPassword: z.string(),
});

export async function POST(request: Request): Promise<Response> {
  const setupToken = await getSetupToken();
  if (!setupToken) {
    return errorResponse(401, "Unauthorized", "Your verification has expired. Verify your email again to continue.");
  }

  const parsedRequest = setPasswordRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsedRequest.success) {
    return errorResponse(400, "Bad Request", "Enter and confirm your new password.");
  }

  const upstream = await postJsonUpstream("/auth/password/set", parsedRequest.data, setupToken);
  // Keep the setup token after a validation error so the user can correct the
  // password and try again; any other outcome uses it up.
  if (upstream.status !== 400) {
    await clearSetupToken();
  }
  return respondWithSession(upstream);
}
