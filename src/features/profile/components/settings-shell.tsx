"use client";

import { BellIcon, ChevronLeftIcon, ChevronRightIcon, KeyRoundIcon, LandmarkIcon, LogOutIcon, UserRoundIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SignOutDialog } from "@/features/auth/components/sign-out-dialog";
import { cn } from "@/lib/utils";
import { ProfileSummaryCard } from "./profile-summary-card";

type SettingsSection = { href: string; label: string; icon: LucideIcon };

const SETTINGS_PATH = "/settings";

const SECTIONS: readonly SettingsSection[] = [
  { href: "/settings/profile", label: "Profile Details", icon: UserRoundIcon },
  { href: "/settings/salary-account", label: "Account Details", icon: LandmarkIcon },
  { href: "/settings/notifications", label: "Notification Preference", icon: BellIcon },
  { href: "/settings/security", label: "Change Password", icon: KeyRoundIcon },
];

function isActive(section: SettingsSection, pathname: string): boolean {
  // The bare /settings URL shows profile details on wide screens.
  return pathname === section.href || (pathname === SETTINGS_PATH && section.href === "/settings/profile");
}

function SettingsNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Settings">
      <ul className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
        {SECTIONS.map((section) => {
          const active = isActive(section, pathname);
          const Icon = section.icon;
          return (
            <li key={section.href} className="border-b border-border last:border-b-0">
              <Link
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  // The left bar and bold text mark the current section, so colour is not the only cue.
                  "flex min-h-12 items-center gap-3 border-l-[3px] px-4 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
                  active ? "border-primary bg-muted/60 font-semibold text-foreground" : "border-transparent text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-5 text-primary" />
                <span className="flex-1">{section.label}</span>
                <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Profile & Settings: a summary card and section links beside the open
 * section. On small screens the bare /settings URL is the menu, as in the
 * mobile designs, and each section opens on its own page with a way back.
 */
export function SettingsShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [signOutOpen, setSignOutOpen] = useState(false);
  const isMenu = pathname === SETTINGS_PATH;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Profile & Setting" breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Profile & Setting" }]} />
      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:rounded-3xl md:border md:border-border md:bg-card md:p-4">
        <aside aria-label="Your account" className={cn("flex-col gap-4", isMenu ? "flex" : "hidden md:flex")}>
          <ProfileSummaryCard />
          <SettingsNav pathname={pathname} />
          <Button variant="outline" size="lg" className="justify-start bg-card text-destructive hover:text-destructive" onClick={() => setSignOutOpen(true)}>
            <LogOutIcon aria-hidden="true" />
            Logout
          </Button>
        </aside>
        <div className={cn("min-w-0 flex-col gap-4", isMenu ? "hidden md:flex" : "flex")}>
          {isMenu ? null : (
            <Link
              href={SETTINGS_PATH}
              className="flex min-h-10 w-fit items-center gap-1 rounded-lg pr-2 text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring md:hidden"
            >
              <ChevronLeftIcon aria-hidden="true" className="size-5" />
              All settings
            </Link>
          )}
          {children}
        </div>
      </div>
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
    </div>
  );
}
