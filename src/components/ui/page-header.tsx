import Link from "next/link";
import type { ReactNode } from "react";

type Crumb = { label: string; href?: string };

/** The page title with its breadcrumb trail, and optional actions on the right, as in the designs. */
export function PageHeader({ title, breadcrumbs, actions }: { title: string; breadcrumbs: Crumb[]; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl text-foreground">{title}</h1>
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <li key={crumb.label} className="flex items-center gap-2">
                {index > 0 ? (
                  <span aria-hidden="true" className="text-muted-foreground">
                    /
                  </span>
                ) : null}
                {crumb.href ? (
                  <Link href={crumb.href} className="inline-flex min-h-6 items-center rounded-sm text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-muted-foreground">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>
      {actions}
    </div>
  );
}
