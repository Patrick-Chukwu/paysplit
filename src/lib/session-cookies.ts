// Kept apart from session.ts, which is server-only and uses next/headers, so
// the route guard in proxy.ts can read the names without importing either.
export const SESSION_COOKIE = "ps_session";
export const SETUP_COOKIE = "ps_setup";
