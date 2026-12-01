import type { Metadata } from "next";
import { SettingsRolesView } from "@/components/settings/settings-roles-view";

export const metadata: Metadata = {
  title: "Roles & Permissions · Settings · BRUVI HQ",
  description: "HQ role overview, SSO, 2FA, session timeouts, and Finance IP allow-list.",
};

export default function SettingsRolesPage() {
  return <SettingsRolesView />;
}
