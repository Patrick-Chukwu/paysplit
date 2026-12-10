import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

type StatusPageProps = {
  title: string;
  description: string;
  /** Buttons or links for the next step. */
  actions: ReactNode;
};

/** A full-page message with the logo, for the not-found and error pages, which render outside the app shell. */
export function StatusPage({ title, description, actions }: StatusPageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-8">
          <Link href="/dashboard" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring">
            <Logo />
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="flex max-w-md flex-col items-center gap-4 text-center">
          <h1 className="text-3xl text-foreground">{title}</h1>
          <p className="text-base text-muted-foreground">{description}</p>
          <div className="flex flex-wrap justify-center gap-3">{actions}</div>
        </div>
      </main>
    </div>
  );
}
