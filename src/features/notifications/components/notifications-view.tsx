"use client";

import { BellIcon, CheckCheckIcon } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PendingButton } from "@/components/ui/pending-button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarkAllNotificationsRead, useNotificationList } from "../hooks";

const LIST_QUERY = { page: 1, limit: 20 };

function MarkAllReadButton({ unreadCount }: { unreadCount: number }) {
  const markAll = useMarkAllNotificationsRead();
  return (
    <PendingButton
      variant="outline"
      size="lg"
      className="h-11 border-primary text-primary"
      disabled={unreadCount === 0}
      pending={markAll.isPending}
      pendingLabel="Marking as read…"
      onClick={() =>
        markAll.mutate(undefined, {
          onSuccess: () => toast.success("All notifications marked as read."),
          onError: () => toast.error("We could not mark your notifications as read. Please try again."),
        })
      }
    >
      <CheckCheckIcon aria-hidden="true" />
      Mark all as read
    </PendingButton>
  );
}

/**
 * The notification feed: newest first, with the unread count and a way to
 * mark everything read. Individual rows, their unread styling and marking one
 * read wait on a sampled notification, because the item shape is not yet known.
 */
export function NotificationsView() {
  const list = useNotificationList(LIST_QUERY);
  return (
    <section aria-labelledby="notifications-feed-title" className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 sm:p-6">
      <QueryState
        query={list}
        loading={
          <div className="flex flex-col gap-4">
            <Skeleton className="h-11 w-48" />
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        }
        isEmpty={(data) => data.pagination.total === 0}
        empty={
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <BellIcon aria-hidden="true" className="size-8 text-muted-foreground" />
            <h2 id="notifications-feed-title" className="text-lg text-foreground">
              No notifications yet
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              We&apos;ll let you know here when your salary arrives, your splits run or your account changes.
            </p>
            <Button asChild variant="outline" size="lg" className="h-11">
              <Link href="/settings/notifications">Choose what we notify you about</Link>
            </Button>
          </div>
        }
        errorMessage="We could not load your notifications."
      >
        {(data) => (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="notifications-feed-title" className="text-lg text-foreground">
                {data.unreadCount === 0 ? "You're all caught up" : `${data.unreadCount} unread`}
              </h2>
              <MarkAllReadButton unreadCount={data.unreadCount} />
            </div>
            <p className="rounded-xl bg-muted p-4 text-sm text-foreground">
              You have {data.pagination.total} {data.pagination.total === 1 ? "notification" : "notifications"}. We&apos;ll show each one here soon.
            </p>
          </div>
        )}
      </QueryState>
    </section>
  );
}
