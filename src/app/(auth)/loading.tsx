import { Skeleton } from "@/components/ui/skeleton";
import { authModalPanelClass } from "@/features/auth/components/auth-modal-styles";
import { cn } from "@/lib/utils";

/** Shown while the next auth step loads: an empty modal with a title and a short form. */
export default function AuthLoading() {
  return (
    <div aria-busy="true" aria-label="Loading page" className={cn(authModalPanelClass, "flex max-w-auth-modal flex-col gap-4 px-6")}>
      <Skeleton className="mx-auto size-10 rounded-xl" />
      <Skeleton className="mx-auto h-8 w-48" />
      <Skeleton className="mx-auto h-4 w-64" />
      <Skeleton className="mt-2 h-[5.25rem] w-full" />
      <Skeleton className="h-[5.25rem] w-full" />
      <Skeleton className="mt-6 h-control w-full rounded-control" />
    </div>
  );
}
