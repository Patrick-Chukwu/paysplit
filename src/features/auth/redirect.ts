import type { Onboarding } from "./types";

const WELCOME_PATH = "/welcome";
const HOME_PATH = "/dashboard";

/** Accepts only a path on this site, so `next` cannot send the user to another domain. */
function isSafeInternalPath(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\");
}

/**
 * Where to send the user after login or setting a password. Unfinished KYC
 * always goes to the welcome modal, which offers KYC or the dashboard;
 * otherwise the page they were sent away from (`next`), or the dashboard.
 */
export function getPostAuthPath(onboarding: Pick<Onboarding, "nextStep">, next?: string | null): string {
  if (onboarding.nextStep === "kyc") {
    return WELCOME_PATH;
  }
  return next && isSafeInternalPath(next) ? next : HOME_PATH;
}
