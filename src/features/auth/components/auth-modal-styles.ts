/*
 * Classes shared by the auth modal and the server components around it. They
 * live outside auth-modal.tsx because a server component that imports from a
 * "use client" module receives a client reference, not the value.
 */

/** The white panel of the auth modal and of its loading placeholder. */
export const authModalPanelClass = "relative w-full overflow-hidden rounded-2xl bg-card pt-7 pb-6 text-foreground shadow-xs";

/** The underlined blue links in the auth modals, such as "Create One". */
export const authLinkClass =
  "rounded-sm font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";
