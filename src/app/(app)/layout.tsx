import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { Providers } from "@/app/providers";
import { DesktopNav } from "@/features/shell/components/desktop-nav";
import { MobileTabBar } from "@/features/shell/components/mobile-tab-bar";
import { NotificationBell } from "@/features/shell/components/notification-bell";
import { UserMenu } from "@/features/shell/components/user-menu";

/**
 * The signed-in app: a top bar with the section links, bell and account menu
 * on desktop; on mobile a bottom tab bar, with the bell and account menu in
 * the dashboard hero as the mobile frames show.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <div className="flex min-h-dvh flex-col bg-background">
        <a
          href="#main-content"
          className="sr-only z-50 rounded-xl print:hidden bg-card px-4 py-3 text-sm font-medium text-foreground focus:not-sr-only focus:fixed focus:px-4 focus:py-3 focus:top-3 focus:left-3 focus:ring-3 focus:ring-ring"
        >
          Skip to main content
        </a>
        <header className="sticky top-0 z-30 hidden border-b border-border bg-card md:block print:hidden">
          <div className="mx-auto flex h-15 w-full max-w-page items-center justify-between gap-4 px-4 md:px-9">
            <Link href="/dashboard" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <Logo />
            </Link>
            <DesktopNav />
            <div className="flex items-center gap-3">
              <NotificationBell />
              <UserMenu />
            </div>
          </div>
        </header>
        {/* Bottom padding keeps the last item clear of the mobile tab bar and the iOS home indicator. */}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-page flex-1 px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+7rem)] outline-none md:px-5 md:pb-10 print:max-w-none print:p-0"
        >
          {children}
        </main>
        <MobileTabBar />
      </div>
    </Providers>
  );
}
