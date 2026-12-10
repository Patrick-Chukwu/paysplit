import { Skeleton } from "@/components/ui/skeleton";

/** Shown inside the app shell while the next page's code loads: a title, breadcrumb and content panel, like every page. */
export default function AppLoading() {
  return (
    <div aria-busy="true" aria-label="Loading page" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-40" />
      </div>
      <Skeleton className="h-96 w-full rounded-3xl" />
    </div>
  );
}
