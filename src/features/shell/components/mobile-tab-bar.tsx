"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { isNavItemActive, NAV_ITEMS } from "../nav-items";

function MobileTabList({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main, mobile"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pt-2 md:hidden print:hidden"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
    >
      <ul className="mx-auto grid max-w-md grid-cols-4 gap-1 rounded-full border border-border bg-off-white-dim/95 p-1.5 shadow-sm backdrop-blur">
        {NAV_ITEMS.map((item) => {
          const active = pathname !== null && isNavItemActive(item, pathname);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-full px-1 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring",
                  active ? "bg-card font-semibold text-primary shadow-sm" : "text-gray-700",
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
                {item.shortLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function CurrentMobileTabList() {
  return <MobileTabList pathname={usePathname()} />;
}

/**
 * The floating bottom tab bar from the mobile designs. Shown only below the md
 * breakpoint. Each tab is at least 44px tall and always shows its label; the
 * active tab gets a raised pill and bolder text as well as colour.
 * Like the desktop nav, it renders without an active tab until the current
 * page is known on dynamic routes.
 */
export function MobileTabBar() {
  return (
    <Suspense fallback={<MobileTabList pathname={null} />}>
      <CurrentMobileTabList />
    </Suspense>
  );
}
