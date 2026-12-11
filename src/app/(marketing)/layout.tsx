import type { ReactNode } from "react";
import { MarketingHeader } from "@/features/marketing/components/marketing-header";

/**
 * The public pages: the dark frame from the landing design, with its blue glow
 * rising from the bottom left. No app shell, query cache or toasts, since
 * nothing here talks to the API.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="relative flex min-h-dvh flex-col overflow-hidden bg-black text-white"
      style={{ backgroundImage: "radial-gradient(ellipse 75% 65% at 0% 100%, var(--color-blue-850), transparent 75%)" }}
    >
      <a
        href="#main-content"
        className="sr-only z-50 rounded-xl bg-card px-4 py-3 text-sm font-medium text-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-3 focus:ring-3 focus:ring-ring"
      >
        Skip to main content
      </a>
      <MarketingHeader />
      {children}
    </div>
  );
}
