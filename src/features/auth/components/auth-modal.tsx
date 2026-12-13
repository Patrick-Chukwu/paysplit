"use client";

import { XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { authModalPanelClass } from "./auth-modal-styles";

/** Where closing any auth modal leads: the landing page, which sends signed-in users on to the dashboard. */
const CLOSE_PATH = "/";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/** Wraps Tab and Shift+Tab around the ends of the dialog, so focus cannot reach the toasts or browser-level elements behind it. */
function keepTabInside(dialog: HTMLElement, event: KeyboardEvent) {
  const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (!first || !last) {
    event.preventDefault();
    dialog.focus();
  } else if (!dialog.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (event.shiftKey && (active === first || active === dialog)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

type AuthModalProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Replaces the logo mark above the title, as the welcome step does with its check mark. */
  icon?: ReactNode;
  /** The welcome frame has no close button; Escape still closes it. */
  showClose?: boolean;
  size?: "default" | "wide";
  /** A line under the content, such as "Don't have an account? Create One". */
  footer?: ReactNode;
  children?: ReactNode;
};

/**
 * The modal every auth screen is drawn in, over the blurred landing page.
 * The page behind it is inert, so focus moves into the modal when it opens
 * and Tab cycles within it. Close and Escape leave for the landing page.
 */
export function AuthModal({ title, description, icon, showClose = true, size = "default", footer, children }: AuthModalProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    // Listened for on the document so Escape still works after a click on
    // the backdrop has moved focus out of the modal.
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        router.push(CLOSE_PATH);
      } else if (event.key === "Tab" && dialogRef.current) {
        keepTabInside(dialogRef.current, event);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      tabIndex={-1}
      className={cn(
        authModalPanelClass,
        "outline-none",
        size === "wide" ? "max-w-auth-modal-wide" : "max-w-auth-modal",
      )}
    >
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        {icon ?? <LogoMark className="size-10 text-black" />}
        <div className="flex flex-col gap-1">
          <h1 id={titleId} className="text-2xl font-medium text-foreground">
            {title}
          </h1>
          {description ? (
            <p id={descriptionId} className="text-sm text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </div>

      {children}

      {footer ? <p className="px-6 pt-3 text-center text-base text-muted-foreground">{footer}</p> : null}

      {showClose ? (
        <button
          type="button"
          onClick={() => router.push(CLOSE_PATH)}
          aria-label="Close"
          className="absolute top-4.5 right-4.5 flex size-10 items-center justify-center rounded-lg text-slate-600 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
        >
          <XIcon aria-hidden="true" className="size-6" />
        </button>
      ) : null}
    </div>
  );
}

/** The fields of an auth modal, under its title. */
export function AuthModalBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-4 px-6 pt-5", className)}>{children}</div>;
}

/** The modal's buttons, below a full-width divider. */
export function AuthModalActions({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mt-8 flex gap-3.5 border-t border-slate-200 px-6 pt-6", className)}>{children}</div>;
}
