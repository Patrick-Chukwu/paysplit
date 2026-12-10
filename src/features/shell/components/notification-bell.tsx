"use client";

import { BellIcon } from "lucide-react";
import Link from "next/link";
import { useUnreadNotificationCount } from "@/features/notifications/hooks";

/** A link to notifications with the unread count, which is part of its accessible name. */
export function NotificationBell() {
  const { data: unread = 0 } = useUnreadNotificationCount();
  const label = unread === 0 ? "Notifications" : `Notifications, ${unread} unread`;
  return (
    <Link
      href="/notifications"
      aria-label={label}
      className="relative flex size-10 items-center justify-center rounded-xl border border-border bg-card text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      <BellIcon aria-hidden="true" className="size-5" />
      {unread > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-black px-1 text-[0.6875rem] leading-5 font-semibold text-white"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}
