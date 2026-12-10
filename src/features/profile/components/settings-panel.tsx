import type { ReactNode } from "react";

/** One titled group on a settings page, styled as the grey-framed panels in the designs. */
export function SettingsPanel({ id, title, description, children }: { id: string; title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-2">
      <div className="flex flex-col gap-1 px-2 pt-2">
        <h2 id={id} className="text-base text-foreground">
          {title}
        </h2>
        {description ? <div className="text-sm text-muted-foreground">{description}</div> : null}
      </div>
      <div className="rounded-xl border border-border bg-card p-4">{children}</div>
    </section>
  );
}
