import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { NotificationsView } from "@/features/notifications/components/notifications-view";

export const metadata: Metadata = { title: "Notifications · PaySplit" };

export default function NotificationsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Notifications" breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Notifications" }]} />
      <NotificationsView />
    </div>
  );
}
