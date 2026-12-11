import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

// The app's Blue 700 ring is only 3.3:1 on this black background; white is clearer.
const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-white";

/**
 * The landing page's top bar: the logo, and the sign-in and sign-up links
 * labelled as the design labels them.
 */
export function MarketingHeader() {
  return (
    <header className="relative z-10">
      <div className="flex h-20 items-center justify-between gap-4 px-4 sm:px-8 lg:h-[6.375rem] lg:px-[3.25rem]">
        <Link href="/" className={`rounded-lg ${focusRing}`}>
          <Logo className="text-lg text-white" />
        </Link>
        <nav aria-label="Account">
          <ul className="flex items-center gap-4 sm:gap-10">
            <li>
              <Link href="/sign-in" className={`flex min-h-11 items-center gap-2 rounded-lg px-1 text-base text-white hover:underline ${focusRing}`}>
                Login
                <ArrowRightIcon aria-hidden="true" className="size-5" />
              </Link>
            </li>
            <li>
              <Button asChild size="lg" className={`h-12 rounded-lg px-4 font-normal sm:h-[3.75rem] ${focusRing}`}>
                <Link href="/sign-up">
                  Get Started
                  <ArrowRightIcon aria-hidden="true" className="size-5" />
                </Link>
              </Button>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
