import Link from "next/link";
import type { ReactNode } from "react";

export { BackLink } from "@/components/ui/back-link";

export const authLinkClass =
  "rounded-sm text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring";

/** "Don't have an account? Sign up" and similar prompts at the top of an auth screen. */
export function AuthSwitchPrompt({ question, href, linkText }: { question: string; href: string; linkText: string }) {
  return (
    <p className="text-sm text-blue-850">
      {question}{" "}
      <Link href={href} className={authLinkClass}>
        {linkText}
      </Link>
    </p>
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
