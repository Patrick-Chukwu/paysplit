import { Skeleton } from "@/components/ui/skeleton";

/** Shown inside the auth frame while the next step loads: a heading and a short form. */
export default function AuthLoading() {
  return (
    <div aria-busy="true" aria-label="Loading page" className="flex flex-col gap-6">
      <Skeleton className="mx-auto h-8 w-48" />
      <Skeleton className="h-[4.75rem] w-full" />
      <Skeleton className="h-[4.75rem] w-full" />
      <Skeleton className="h-14 w-full rounded-xl" />
    </div>
  );
}
