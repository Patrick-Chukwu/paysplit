"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { isNavItemActive, NAV_ITEMS } from "../nav-items";

function DesktopNavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="hidden self-stretch md:flex">
      <ul className="flex items-stretch gap-2">
        {NAV_ITEMS.map((item) => {
          const active = pathname !== null && isNavItemActive(item, pathname);
          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  // The underline marks the active item alongside the weight change, so colour is not the only cue.
                  "flex items-center border-b-[3px] px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring",
                  active ? "border-primary font-semibold text-foreground" : "border-transparent text-gray-800 hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function CurrentDesktopNav() {
  return <DesktopNavList pathname={usePathname()} />;
}

/**
 * The centred section links in the desktop top bar. Hidden below the md
 * breakpoint, where the tab bar takes over. The current page is only known
 * per request on dynamic routes, so until it streams in the links render
 * without an active item.
 */
export function DesktopNav() {
  return (
    <Suspense fallback={<DesktopNavList pathname={null} />}>
      <CurrentDesktopNav />
    </Suspense>
  );
}
