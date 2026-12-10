"use client";

import { BellIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SignOutDialog } from "@/features/auth/components/sign-out-dialog";
import { useCurrentSession } from "@/features/auth/hooks";
import { UserAvatar } from "@/features/profile/components/user-avatar";
import { cn } from "@/lib/utils";

const triggerClass =
  "flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-2 text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring";

const sheetLinkClass =
  "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-base text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring";

/**
 * The avatar button and its menu: a dropdown on desktop, and a bottom sheet on
 * mobile. Both trap focus while open and return it to the avatar on close.
 */
export function UserMenu() {
  const { data: session } = useCurrentSession();
  const [signOutOpen, setSignOutOpen] = useState(false);
  // Controlled so the sheet closes when one of its links is followed; the shell stays mounted across pages.
  const [sheetOpen, setSheetOpen] = useState(false);
  const firstName = session?.user.firstName ?? "";
  const fullName = session ? `${session.user.firstName} ${session.user.lastName}` : "Your account";
  const avatar = <UserAvatar firstName={session?.user.firstName} lastName={session?.user.lastName} imageUrl={session?.user.profileImageUrl} />;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className={cn(triggerClass, "hidden md:flex")} aria-label={`Account menu for ${fullName}`}>
          {avatar}
          <span className="pr-1">{firstName}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          <DropdownMenuLabel className="font-normal">
            <span className="block font-medium text-foreground">{fullName}</span>
            <span className="block truncate text-muted-foreground">{session?.user.email}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/settings">
              <SettingsIcon aria-hidden="true" />
              Profile and settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setSignOutOpen(true)}>
            <LogOutIcon aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogTrigger className={cn(triggerClass, "md:hidden")} aria-label={`Account menu for ${fullName}`}>
          {avatar}
        </DialogTrigger>
        <DialogContent
          className="top-auto bottom-0 left-0 max-w-none translate-x-0 translate-y-0 rounded-t-3xl rounded-b-none p-5 sm:max-w-none"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.25rem)" }}
        >
          <DialogTitle className="text-lg font-semibold">{fullName}</DialogTitle>
          <DialogDescription className="truncate">{session?.user.email}</DialogDescription>
          <nav aria-label="Account">
            <ul className="flex flex-col gap-1">
              <li>
                <Link href="/settings" className={sheetLinkClass} onClick={() => setSheetOpen(false)}>
                  <SettingsIcon aria-hidden="true" className="size-5" />
                  Profile and settings
                </Link>
              </li>
              <li>
                <Link href="/notifications" className={sheetLinkClass} onClick={() => setSheetOpen(false)}>
                  <BellIcon aria-hidden="true" className="size-5" />
                  Notifications
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    setSignOutOpen(true);
                  }}
                  className={cn(sheetLinkClass, "text-left")}
                >
                  <LogOutIcon aria-hidden="true" className="size-5" />
                  Sign out
                </button>
              </li>
            </ul>
          </nav>
        </DialogContent>
      </Dialog>

      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
    </>
  );
}
