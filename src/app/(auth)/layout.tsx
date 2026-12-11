import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { Providers } from "@/app/providers";

/** Shared frame for sign-in, sign-up and password reset, after the login design. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <div className="flex min-h-dvh flex-col bg-background">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-8">
            <Link href="/" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <Logo />
            </Link>
          </div>
        </header>
        <main className="flex flex-1 justify-center px-4 py-10 sm:items-center sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
        <footer className="border-t border-border bg-card">
          <p className="mx-auto w-full max-w-6xl px-4 py-5 text-sm text-muted-foreground sm:px-8">
            Paysplit
          </p>
        </footer>
      </div>
    </Providers>
  );
}
