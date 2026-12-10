"use client";

import { DownloadIcon } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/**
 * Opens the browser's print dialog for the current page, styled by the print
 * stylesheet. Saving as PDF from that dialog gives the user the file, without
 * a PDF library. The hint says so, since "Download" alone would surprise.
 */
export function PrintButton({ children }: { children: ReactNode }) {
  const hintId = useId();
  return (
    <div className="flex flex-col items-start gap-1 print:hidden">
      <Button size="lg" onClick={() => window.print()} aria-describedby={hintId}>
        <DownloadIcon aria-hidden="true" />
        {children}
      </Button>
      <p id={hintId} className="text-xs text-muted-foreground">
        Opens your browser&apos;s print dialog. Choose &ldquo;Save as PDF&rdquo; to keep a copy.
      </p>
    </div>
  );
}
