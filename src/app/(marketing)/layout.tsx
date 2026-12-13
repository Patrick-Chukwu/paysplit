import type { ReactNode } from "react";
import { LandingFrame } from "@/features/marketing/components/landing-frame";
import { MarketingHeader } from "@/features/marketing/components/marketing-header";

/**
 * The public pages, in the landing design's dark frame. No app shell, query
 * cache or toasts, since nothing here talks to the API.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <LandingFrame>
      <a
        href="#main-content"
        className="sr-only z-50 rounded-xl bg-card px-4 py-3 text-sm font-medium text-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-3 focus:ring-3 focus:ring-ring"
      >
        Skip to main content
      </a>
      <MarketingHeader />
      {children}
    </LandingFrame>
  );
}
