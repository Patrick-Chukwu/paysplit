"use client";

import { BellIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotificationList } from "@/features/notifications/hooks";
import { cn } from "@/lib/utils";

const LATEST = { page: 1, limit: 3 };

const cardClass = "flex min-h-52 w-full flex-col gap-4 rounded-3xl border border-white/10 bg-linear-to-b from-blue-850/70 to-black/80 p-5 text-white";
const iconButtonClass =
  "flex size-8 items-center justify-center rounded-full text-white outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-white disabled:opacity-40";

/**
 * The hero's notification card: the three newest notifications, one at a
 * time. It never moves on by itself; Previous and Next step through them and
 * the dots show where you are. With no notifications it is not shown.
 */
export function NotificationCard() {
  const notifications = useNotificationList(LATEST);
  const [index, setIndex] = useState(0);

  if (notifications.isPending) {
    return (
      <div aria-hidden="true" className={cardClass}>
        <Skeleton className="h-4 w-28 bg-white/10" />
        <Skeleton className="h-14 w-full bg-white/10" />
      </div>
    );
  }
  if (!notifications.data) {
    return (
      <section aria-label="Notifications" className={cardClass}>
        <p role="alert" className="text-sm text-gray-200">
          We could not load your notifications.
        </p>
        <button type="button" onClick={() => notifications.refetch()} className="self-start rounded-sm text-sm text-blue-300 underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-white">
          Try again
        </button>
      </section>
    );
  }

  const items = notifications.data.data.slice(0, LATEST.limit);
  if (items.length === 0) {
    return null;
  }
  const position = Math.min(index, items.length - 1);
  const current = items[position];

  return (
    <section aria-labelledby="hero-notification-title" className={cardClass}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="hero-notification-title" className="flex items-center gap-2 text-sm">
          <BellIcon aria-hidden="true" className="size-4" />
          Notification
        </h2>
        <Link href="/notifications" className="flex items-center gap-1 rounded-sm text-sm text-blue-300 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-white">
          View
          <span className="sr-only"> all notifications</span>
          <ChevronRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {current ? (
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-lg leading-snug">{current.title}</p>
          <p className="line-clamp-2 text-sm text-gray-300">{current.body}</p>
        </div>
      ) : null}
      {items.length > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <button type="button" className={iconButtonClass} onClick={() => setIndex(position - 1)} disabled={position === 0} aria-label="Previous notification">
            <ChevronLeftIcon aria-hidden="true" className="size-4" />
          </button>
          <span aria-hidden="true" className="flex items-center gap-1">
            {items.map((item, dot) => (
              <span key={item.id} className={cn("h-1 rounded-full", dot === position ? "w-7 bg-primary" : "w-2 bg-white/30")} />
            ))}
          </span>
          <span role="status" className="sr-only">
            Notification {position + 1} of {items.length}
          </span>
          <button
            type="button"
            className={iconButtonClass}
            onClick={() => setIndex(position + 1)}
            disabled={position === items.length - 1}
            aria-label="Next notification"
          >
            <ChevronRightIcon aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
