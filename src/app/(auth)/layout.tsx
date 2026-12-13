import type { ReactNode } from "react";
import { Providers } from "@/app/providers";
import { LandingFrame } from "@/features/marketing/components/landing-frame";
import { LandingHero } from "@/features/marketing/components/landing-hero";
import { MarketingHeader } from "@/features/marketing/components/marketing-header";

/**
 * Sign-in, sign-up, password and welcome screens: each is a modal over the
 * landing page, which is blurred, dimmed and inert behind it so it can be
 * neither focused nor read by assistive technology.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <div inert className="fixed inset-0 overflow-hidden blur-sm">
        <LandingFrame>
          <MarketingHeader />
          <LandingHero />
        </LandingFrame>
      </div>
      <div aria-hidden="true" className="fixed inset-0 bg-black/50" />
      <main className="fixed inset-0 flex overflow-y-auto p-4">
        {/* Auto margins centre the modal but let a tall one scroll from its top. */}
        <div className="m-auto flex w-full justify-center">{children}</div>
      </main>
    </Providers>
  );
}
