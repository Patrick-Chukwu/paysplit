import Link from "next/link";
import type { ReactNode } from "react";
import { BackLink } from "@/components/ui/back-link";
import { cn } from "@/lib/utils";

type Crumb = { label: string; href?: string };

type PageHeaderProps = {
  title: string;
  breadcrumbs: Crumb[];
  actions?: ReactNode;
  /**
   * How the title sits on mobile, where the frames drop the breadcrumb. "centered"
   * is the small centred title of the tab-bar sections; "back" puts a back button to
   * the parent breadcrumb before a larger left-aligned title.
   */
  mobileTitle?: "centered" | "back";
  /** Renders the title as a paragraph, for pages whose own heading sits further down, such as a wallet's name. */
  titleAs?: "h1" | "p";
};

/** The page title with its breadcrumb trail, and optional actions on the right, as in the designs. */
export function PageHeader({ title, breadcrumbs, actions, mobileTitle = "back", titleAs: Title = "h1" }: PageHeaderProps) {
  const parent = breadcrumbs.findLast((crumb) => crumb.href);
  const showBack = mobileTitle === "back" && parent?.href;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 md:px-4">
      <div className="flex w-full items-center gap-3 md:w-auto md:flex-col md:items-start md:gap-2">
        {showBack ? (
          <div className="md:hidden">
            <BackLink href={parent.href ?? "/"} label={`Back to ${parent.label}`} />
          </div>
        ) : null}
        <Title
          className={cn(
            "text-foreground md:text-2xl md:font-normal",
            mobileTitle === "centered" ? "w-full text-center text-base font-medium md:text-left" : "text-xl font-semibold",
          )}
        >
          {title}
        </Title>
        <nav aria-label="Breadcrumb" className="hidden md:block">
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
