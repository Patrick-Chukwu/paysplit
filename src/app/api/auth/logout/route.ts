import { fetchUpstream } from "@/lib/api/upstream";
import { clearSessionToken, getSessionToken } from "@/lib/session";

export async function POST(): Promise<Response> {
  const token = await getSessionToken();
  if (token) {
    // The cookie is cleared whatever the API answers, so a failed or expired
    // token still signs the user out of this browser.
    await fetchUpstream({ method: "POST", path: "/auth/logout", token });
  }
  await clearSessionToken();
  return new Response(null, { status: 204 });
}
