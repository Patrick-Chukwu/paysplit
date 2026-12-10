import { CircleAlertIcon, RotateCwIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type QueryLike<TData> = {
  data: TData | undefined;
  isPending: boolean;
  refetch: () => unknown;
};

type QueryStateProps<TData> = {
  query: QueryLike<TData>;
  /** A skeleton shaped like the loaded content. */
  loading: ReactNode;
  /** Shown instead of `children` when the data is empty. */
  empty?: ReactNode;
  isEmpty?: (data: TData) => boolean;
  errorMessage?: string;
  children: (data: TData) => ReactNode;
};

/**
 * The four states every data screen handles: loading, error with retry,
 * empty with a next action, and success.
 */
export function QueryState<TData>({
  query,
  loading,
  empty,
  isEmpty,
  errorMessage = "We could not load this. Check your connection and try again.",
  children,
}: QueryStateProps<TData>) {
  if (query.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading">
        {loading}
      </div>
    );
  }
  // A failed background refetch keeps the data already on screen; the error
  // panel is only for when there is nothing to show.
  if (query.data === undefined) {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 text-center">
        <CircleAlertIcon aria-hidden="true" className="size-8 text-destructive" />
        <p className="text-sm text-foreground">{errorMessage}</p>
        <Button variant="outline" size="lg" onClick={() => query.refetch()}>
          <RotateCwIcon aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }
  if (empty && isEmpty?.(query.data)) {
    return <>{empty}</>;
  }
  return <>{children(query.data)}</>;
}
