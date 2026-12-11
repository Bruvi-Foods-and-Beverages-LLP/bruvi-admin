import type { Metadata } from "next";
import { AdminNotificationsView } from "@/components/notifications/admin-notifications-view";

export const metadata: Metadata = {
  title: "Notifications · BRUVI HQ",
  description: "General notifications and approvals for Bruvi HQ.",
};

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return <AdminNotificationsView initialTab={tab === "approvals" ? "approvals" : "general"} />;
}
