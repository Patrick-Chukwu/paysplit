import { z } from "zod";
import { respondWithSession } from "@/features/auth/server";
import { errorResponse, postJsonUpstream } from "@/lib/api/upstream";

const loginRequestSchema = z.object({
  email: z.string(),
  password: z.string(),
  rememberMe: z.boolean().optional(),
});

export async function POST(request: Request): Promise<Response> {
  const parsedRequest = loginRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsedRequest.success) {
    return errorResponse(400, "Bad Request", "Enter your email and password.");
  }
  const { email, password, rememberMe = false } = parsedRequest.data;
  return respondWithSession(await postJsonUpstream("/auth/login", { email, password, rememberMe }));
}
