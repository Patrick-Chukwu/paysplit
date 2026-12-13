"use client";

import { BellIcon, LogOutIcon, SettingsIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardSummary } from "@/features/dashboard/hooks";
import { SalaryAccountStatus } from "@/features/salary-account/components/salary-account-status";
import { useSalaryAccount } from "@/features/salary-account/hooks";
import { salaryAccountState } from "@/features/salary-account/schemas";
import { SignOutDialog } from "@/features/auth/components/sign-out-dialog";
import { useCurrentSession } from "@/features/auth/hooks";
import { UserAvatar } from "@/features/profile/components/user-avatar";
import { cn } from "@/lib/utils";

const triggerClass =
  "flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-2 text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring";

const sheetLinkClass =
  "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-base text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring";

/** The account details panel from the design: name and tier, the salary account, Log Out and View Profile. */
function AccountPanel({ fullName, avatar, onLogOut, onFollow }: { fullName: string; avatar: ReactNode; onLogOut: () => void; onFollow: () => void }) {
  const summary = useDashboardSummary();
  const account = useSalaryAccount();
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 border-b border-slate-200 p-5">
        {avatar}
        <div className="flex flex-1 flex-col">
          <p id="account-popover-name" className="text-lg font-medium text-foreground">
            {fullName}
          </p>
          {summary.data ? <p className="text-sm text-gray-700">Tier {summary.data.tier}</p> : null}
        </div>
        <PopoverClose aria-label="Close" className="flex size-9 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
          <XIcon aria-hidden="true" className="size-5" />
        </PopoverClose>
      </div>
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5">
        {account.isPending ? (
          <Skeleton className="h-28 w-full" />
        ) : !account.data ? (
          <p role="alert" className="text-sm text-foreground">
            We could not load your account details.
          </p>
        ) : salaryAccountState(account.data) !== "active" || !account.data.accountNumber ? (
          <SalaryAccountStatus account={account.data} />
        ) : (
          <dl className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <dt className="text-sm text-gray-700">Account Number:</dt>
                <dd className="text-2xl text-foreground tabular-nums">{account.data.accountNumber}</dd>
              </div>
              <CopyButton value={account.data.accountNumber} label="Copy account number" className="text-green-700" />
            </div>
            <div>
              <dt className="text-sm text-gray-700">Account Name:</dt>
              <dd className="text-base text-foreground">{account.data.accountName}</dd>
            </div>
            {account.data.bankName ? (
              <div>
                <dt className="text-sm text-gray-700">Bank Name:</dt>
                <dd className="text-base text-foreground">{account.data.bankName}</dd>
              </div>
            ) : null}
          </dl>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 p-5">
        <Button variant="outline" size="lg" className="bg-card font-normal" onClick={onLogOut}>
          Log Out
        </Button>
        <Link href="/settings" onClick={onFollow} className={cn(buttonVariants({ size: "lg" }), "font-normal")}>
          View Profile
        </Link>
      </div>
    </div>
  );
}

/**
 * The avatar button and its account panel: a popover on desktop, and a
 * bottom sheet on mobile. Both trap focus while open and return it to the
 * avatar on close; Log Out confirms first.
 */
export function UserMenu() {
  const { data: session } = useCurrentSession();
  const [signOutOpen, setSignOutOpen] = useState(false);
  // Controlled so the sheet closes when one of its links is followed; the shell stays mounted across pages.
  const [sheetOpen, setSheetOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  // Sign-out is confirmed after the popover has closed, so Cancel sends focus back to the avatar directly.
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstName = session?.user.firstName ?? "";
  const fullName = session ? `${session.user.firstName} ${session.user.lastName}` : "Your account";
  const avatar = <UserAvatar firstName={session?.user.firstName} lastName={session?.user.lastName} imageUrl={session?.user.profileImageUrl} />;

  return (
    <>
      <Popover modal open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger ref={triggerRef} className={cn(triggerClass, "hidden md:flex")} aria-label={`Account menu for ${fullName}`}>
          {avatar}
          <span className="pr-1">{firstName}</span>
        </PopoverTrigger>
        <PopoverContent aria-labelledby="account-popover-name" className="w-[min(24rem,calc(100vw-2rem))] p-0">
          <AccountPanel
            fullName={fullName}
            avatar={<UserAvatar firstName={session?.user.firstName} lastName={session?.user.lastName} imageUrl={session?.user.profileImageUrl} className="size-10 text-sm" />}
            onLogOut={() => {
              setPopoverOpen(false);
              setSignOutOpen(true);
            }}
            onFollow={() => setPopoverOpen(false)}
          />
        </PopoverContent>
      </Popover>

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
                  View Profile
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
                  Log Out
                </button>
              </li>
            </ul>
          </nav>
        </DialogContent>
      </Dialog>

      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} returnFocusTo={triggerRef} />
    </>
  );
}
