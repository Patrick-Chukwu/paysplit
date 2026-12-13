"use client";

import { CloudUploadIcon, FileImageIcon } from "lucide-react";
import { useState, type DragEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type DocumentDropzoneProps = {
  id: string;
  /** Says which photo this is, such as "Back of the licence (optional)". Shown above the prompt when given. */
  caption?: ReactNode;
  /** Read by screen readers before the prompt, when there is no visible caption. */
  srLabel?: string;
  file: File | undefined;
  error?: string;
  onFile: (file: File | undefined) => void;
};

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * The "Click to upload or drag and drop" box. Underneath it is a labelled
 * file input, so Tab reaches it and Enter or Space opens the file picker;
 * dropping a file is a shortcut for mouse users.
 */
export function DocumentDropzone({ id, caption, srLabel, file, error, onFile }: DocumentDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const errorId = `${id}-error`;

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    onFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-3 rounded-xl border bg-card px-6 py-4 text-center transition-colors",
          "has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring",
          error ? "border-destructive" : "border-slate-200",
          dragging && "border-ring bg-blue-50",
        )}
      >
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="sr-only"
          onChange={(event) => onFile(event.target.files?.[0])}
        />
        {caption ? <span className="text-sm font-medium text-label">{caption}</span> : null}
        <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full border-6 border-off-white bg-gray-50 text-slate-600">
          {file ? <FileImageIcon className="size-5" /> : <CloudUploadIcon className="size-5" />}
        </span>
        {file ? (
          <span className="flex flex-col gap-1 text-sm">
            {srLabel ? <span className="sr-only">{srLabel}: </span> : null}
            <span className="font-medium break-all text-foreground">{file.name}</span>
            <span className="text-slate-600">
              {formatSize(file.size)}. <span className="font-semibold text-blue-800">Click to replace</span>
            </span>
          </span>
        ) : (
          <span className="flex flex-col gap-1 text-sm text-slate-600">
            <span>
              {srLabel ? <span className="sr-only">{srLabel}: </span> : null}
              <span className="font-semibold text-blue-800">Click to upload</span> or drag and drop
            </span>
            <span className="text-xs">PNG, JPG (up to 2MB)</span>
          </span>
        )}
      </label>
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
