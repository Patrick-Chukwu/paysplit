import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export const authLinkClass =
  "rounded-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring";

/** "Don't have an account? Sign up" and similar prompts at the top of an auth screen. */
export function AuthSwitchPrompt({ question, href, linkText }: { question: string; href: string; linkText: string }) {
  return (
    <p className="text-sm text-foreground">
      {question}{" "}
      <Link href={href} className={authLinkClass}>
        {linkText}
      </Link>
    </p>
  );
}

/** The round back button from the designs. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      <ArrowLeftIcon aria-hidden="true" className="size-5" />
    </Link>
  );
}

/** Top row of an auth screen: an optional back button on the left and a prompt on the right. */
export function AuthTopBar({ back, prompt }: { back?: ReactNode; prompt?: ReactNode }) {
  return (
    <div className="mb-8 flex min-h-11 items-center justify-between gap-4">
      <div>{back}</div>
      <div className="text-right">{prompt}</div>
    </div>
  );
}
