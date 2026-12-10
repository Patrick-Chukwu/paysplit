import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SETUP_COOKIE } from "./session-cookies";

function baseCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
}

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** Stores the API token in a cookie that expires when the token does, using the API's `expiresIn`. */
export async function setSessionToken(token: string, maxAgeSeconds: number): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, { ...baseCookieOptions(), maxAge: maxAgeSeconds });
}

export async function clearSessionToken(): Promise<void> {
  (await cookies()).delete({ name: SESSION_COOKIE, ...baseCookieOptions() });
}

export async function getSetupToken(): Promise<string | undefined> {
  return (await cookies()).get(SETUP_COOKIE)?.value;
}

/** Stores the token that authorises setting a password after sign-up, for as long as the API says it lasts. */
export async function setSetupToken(token: string, maxAgeSeconds: number): Promise<void> {
  (await cookies()).set(SETUP_COOKIE, token, { ...baseCookieOptions(), maxAge: maxAgeSeconds });
}

export async function clearSetupToken(): Promise<void> {
  (await cookies()).delete({ name: SETUP_COOKIE, ...baseCookieOptions() });
}
