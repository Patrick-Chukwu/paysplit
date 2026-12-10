"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { Toaster } from "@/components/ui/sonner";
import { ApiError } from "@/lib/api/client";

const MAX_QUERY_RETRIES = 1;

function shouldRetry(failureCount: number, error: unknown): boolean {
  // A 4xx means the request itself is wrong, so repeating it cannot help.
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < MAX_QUERY_RETRIES;
}

const NETWORK_TOAST_ID = "network-error";

/**
 * A background refresh that fails for lack of a connection keeps the old
 * data on screen, so say once that it may be out of date. Failures with
 * nothing on screen already show their own error panel.
 */
function reportNetworkError(error: unknown, hadData: boolean) {
  if (hadData && error instanceof ApiError && error.status === 0) {
    toast.error("We could not reach PaySplit, so some details may be out of date. Check your connection.", { id: NETWORK_TOAST_ID });
  }
}

function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => reportNetworkError(error, query.state.data !== undefined),
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

/** App-wide client providers: the query cache, the toast region and the offline message. */
export function Providers({ children }: { children: ReactNode }) {
  // One client per browser session, created lazily so it is not shared between server requests.
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <OfflineBanner />
      {children}
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}
