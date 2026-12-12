import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { Providers } from "@/app/providers";

/** Shared frame for sign-in, sign-up and password reset, after the login design. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <div className="flex min-h-dvh flex-col bg-background">
        {/* The mobile frames have no top bar or footer; each screen starts with its own back button or prompt. */}
        <header className="hidden border-b border-border bg-card md:block">
          <div className="mx-auto flex h-15 w-full max-w-page items-center px-9">
            <Link href="/" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <Logo />
            </Link>
          </div>
        </header>
        <main className="flex flex-1 justify-center px-4 py-10 md:items-center md:px-9">
          <div className="w-full max-w-md">{children}</div>
        </main>
        <footer className="hidden border-t border-border bg-card md:block">
          <p className="mx-auto w-full max-w-page px-9 py-5 text-sm text-muted-foreground">
            Paysplit
          </p>
        </footer>
      </div>
    </Providers>
  );
}
