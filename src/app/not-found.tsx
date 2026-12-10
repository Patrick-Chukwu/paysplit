import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusPage } from "@/components/ui/status-page";

export const metadata: Metadata = { title: "Page not found · PaySplit" };

export default function NotFound() {
  return (
    <StatusPage
      title="Page not found"
      description="The page you are looking for does not exist or has moved."
      actions={
        <Button asChild size="lg">
          <Link href="/dashboard">Go to your dashboard</Link>
        </Button>
      }
    />
  );
}
