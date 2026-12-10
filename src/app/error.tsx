"use client";

import { RotateCwIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusPage } from "@/components/ui/status-page";

/**
 * Shown when a page throws while rendering. The error itself is not shown:
 * it is written for developers and could contain anything.
 */
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <StatusPage
      title="Something went wrong"
      description="This page could not be shown. Try again, or go back to your dashboard."
      actions={
        <>
          <Button size="lg" onClick={() => retry()}>
            <RotateCwIcon aria-hidden="true" />
            Try again
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/dashboard">Go to your dashboard</Link>
          </Button>
        </>
      }
    />
  );
}
