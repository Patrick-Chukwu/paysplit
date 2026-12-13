import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session-cookies";

/** Pages inside the signed-in app. URLs only, since the (app) route group does not appear in them. */
const APP_PATHS = [
  "/dashboard",
  "/transactions",
  "/destinations",
  "/split-rules",
  "/analytics",
  "/notifications",
  "/settings",
  "/onboarding",
  // Drawn over the landing page like the auth screens, but it greets the signed-in user.
  "/welcome",
];

/** Pages for signing in or creating an account, which a signed-in user has no reason to see. */
const AUTH_PATHS = ["/sign-in", "/sign-up", "/forgot-password"];

/** The public landing page. Signed-out visitors see it; signed-in users go straight to the app. */
const LANDING_PATH = "/";

const HOME_PATH = "/dashboard";
const SIGN_IN_PATH = "/sign-in";

function isUnder(pathname: string, paths: readonly string[]): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Redirects between the landing page, the auth pages and the app based on
 * whether the session cookie is present. It does not check that the token is valid: an expired
 * token is caught when the proxy gets a 401, which clears the cookie.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);

  if (!hasSession && isUnder(pathname, APP_PATHS)) {
    const signInUrl = new URL(SIGN_IN_PATH, request.url);
    signInUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }
  if (hasSession && (pathname === LANDING_PATH || isUnder(pathname, AUTH_PATHS))) {
    return NextResponse.redirect(new URL(HOME_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip API routes, Next.js internals and files with an extension such as images.
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
