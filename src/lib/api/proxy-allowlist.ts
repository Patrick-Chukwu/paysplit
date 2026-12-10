/**
 * Which API paths the browser may reach through /api/proxy. Anything not
 * listed is refused, which keeps /admin/* and the token-issuing auth
 * endpoints (handled by /api/auth/*) out of reach. ":id" matches exactly one
 * path segment.
 */
type ProxyRule = {
  pattern: string;
  methods: readonly string[];
  /** Public endpoints are sent without the session token. */
  isPublic?: boolean;
};

const PROXY_RULES: readonly ProxyRule[] = [
  { pattern: "auth/signup", methods: ["POST"], isPublic: true },
  { pattern: "auth/email/resend", methods: ["POST"], isPublic: true },
  { pattern: "auth/password/forgot", methods: ["POST"], isPublic: true },
  { pattern: "auth/password/verify-code", methods: ["POST"], isPublic: true },
  { pattern: "auth/password/reset", methods: ["POST"], isPublic: true },
  { pattern: "kyc/countries", methods: ["GET"], isPublic: true },
  { pattern: "categories", methods: ["GET"], isPublic: true },

  { pattern: "auth/me", methods: ["GET"] },
  { pattern: "kyc/status", methods: ["GET"] },
  { pattern: "kyc/profile", methods: ["PUT"] },
  { pattern: "kyc/identity/nigeria", methods: ["POST"] },
  { pattern: "kyc/identity/international", methods: ["POST"] },
  { pattern: "kyc/liveness", methods: ["POST"] },
  { pattern: "salary-account", methods: ["GET"] },
  { pattern: "salary-account/identity", methods: ["POST"] },
  { pattern: "notifications", methods: ["GET"] },
  { pattern: "notifications/read-all", methods: ["POST"] },
  { pattern: "notifications/:id/read", methods: ["POST"] },
  { pattern: "users/me", methods: ["PATCH"] },
  { pattern: "users/me/profile", methods: ["GET"] },
  { pattern: "users/me/notification-preferences", methods: ["GET", "PUT"] },
  { pattern: "users/me/profile-image", methods: ["PUT", "DELETE"] },
  { pattern: "setup/income", methods: ["GET", "PUT"] },
  { pattern: "setup/progress", methods: ["GET"] },
  { pattern: "wallets", methods: ["GET", "POST"] },
  { pattern: "wallets/accent-colors", methods: ["GET"] },
  { pattern: "wallets/activity", methods: ["GET"] },
  { pattern: "wallets/:id", methods: ["GET", "PATCH", "DELETE"] },
  { pattern: "wallets/:id/transactions", methods: ["GET"] },
  { pattern: "wallets/:id/move", methods: ["POST"] },
  { pattern: "banks", methods: ["GET"] },
  { pattern: "beneficiaries", methods: ["GET", "POST"] },
  { pattern: "beneficiaries/resolve", methods: ["POST"] },
  { pattern: "beneficiaries/:id", methods: ["GET", "PATCH", "DELETE"] },
  { pattern: "beneficiaries/:id/transactions", methods: ["GET"] },
  { pattern: "split-rules", methods: ["GET", "POST"] },
  { pattern: "split-rules/summary", methods: ["GET"] },
  { pattern: "split-rules/:id", methods: ["GET", "PATCH", "DELETE"] },
  { pattern: "split-runs", methods: ["GET", "POST"] },
  { pattern: "split-runs/:id", methods: ["GET"] },
  { pattern: "transactions", methods: ["GET"] },
  { pattern: "transactions/export", methods: ["GET"] },
  { pattern: "transactions/:id", methods: ["GET"] },
  { pattern: "dashboard/summary", methods: ["GET"] },
  { pattern: "dashboard/cash-flow", methods: ["GET"] },
];

// Letters, digits, hyphen and underscore only: no dots, so "." and ".." cannot
// walk up the API's path, and no encoded slashes or other separators.
const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

function matches(pattern: string, segments: readonly string[]): boolean {
  const parts = pattern.split("/");
  if (parts.length !== segments.length) {
    return false;
  }
  return parts.every((part, index) => part === ":id" || part === segments[index]);
}

export type ProxyDecision =
  | { allowed: true; isPublic: boolean; path: string }
  | { allowed: false; reason: "not-found" | "method-not-allowed" };

/** Decides whether a proxied request may go to the API, and whether it needs the session token. */
export function checkProxyPath(method: string, segments: readonly string[]): ProxyDecision {
  if (segments.length === 0 || !segments.every((segment) => SAFE_SEGMENT.test(segment))) {
    return { allowed: false, reason: "not-found" };
  }
  const rules = PROXY_RULES.filter((rule) => matches(rule.pattern, segments));
  if (rules.length === 0) {
    return { allowed: false, reason: "not-found" };
  }
  // A fixed segment such as "wallets/activity" is listed alongside "wallets/:id",
  // so prefer the rule without placeholders.
  const rule = rules.find((r) => !r.pattern.includes(":id")) ?? rules[0];
  if (!rule.methods.includes(method.toUpperCase())) {
    return { allowed: false, reason: "method-not-allowed" };
  }
  return { allowed: true, isPublic: rule.isPublic ?? false, path: `/${segments.join("/")}` };
}
