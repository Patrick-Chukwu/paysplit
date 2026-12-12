import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type AuthHeadingProps = {
  title: string;
  description: ReactNode;
  /** The frames set "Create Account" and "Check Your Email" larger than the other auth titles. */
  size?: "default" | "large";
};

/** The centred title and description at the top of each auth screen. */
export function AuthHeading({ title, description, size = "default" }: AuthHeadingProps) {
  return (
    <div className="mb-8 flex flex-col gap-1 text-center">
      <h1 className={cn("font-semibold text-foreground", size === "large" ? "text-2xl" : "text-xl")}>{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
