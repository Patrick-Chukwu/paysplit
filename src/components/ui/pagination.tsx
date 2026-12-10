import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type PaginationProps = {
  page: number;
  pages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  /** What is being counted, such as "transactions". */
  noun: string;
  className?: string;
};

/** The page numbers to show: always the first and last, the current one and its neighbours, with gaps marked. */
export function pageItems(page: number, pages: number): Array<number | "gap"> {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...wanted].sort((a, b) => a - b);
  const items: Array<number | "gap"> = [];
  sorted.forEach((n, index) => {
    if (index > 0 && n - sorted[index - 1] > 1) items.push("gap");
    items.push(n);
  });
  return items;
}

const buttonClass =
  "flex size-10 items-center justify-center rounded-full text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";

/** "Showing 1–10 of 45 transactions" with page buttons, as in the table designs. */
export function Pagination({ page, pages, total, limit, onPageChange, noun, className }: PaginationProps) {
  if (total === 0) return null;
  const first = (page - 1) * limit + 1;
  const last = Math.min(total, page * limit);
  return (
    <nav aria-label="Pagination" className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <p className="text-sm text-muted-foreground">
        Showing {first}–{last} of {total} {noun}
      </p>
      {pages > 1 ? (
        <ul className="flex items-center gap-1">
          <li>
            <button type="button" className={buttonClass} onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
              <ChevronLeftIcon aria-hidden="true" className="size-4" />
            </button>
          </li>
          {pageItems(page, pages).map((item, index) =>
            item === "gap" ? (
              <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-sm text-muted-foreground">
                …
              </li>
            ) : (
              <li key={item}>
                <button
                  type="button"
                  className={cn(buttonClass, item === page && "bg-foreground font-semibold text-white hover:bg-foreground")}
                  onClick={() => onPageChange(item)}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                >
                  {item}
                </button>
              </li>
            ),
          )}
          <li>
            <button type="button" className={buttonClass} onClick={() => onPageChange(page + 1)} disabled={page >= pages} aria-label="Next page">
              <ChevronRightIcon aria-hidden="true" className="size-4" />
            </button>
          </li>
        </ul>
      ) : null}
    </nav>
  );
}
