import type { Metadata } from "next";
import { SettingsTaxView } from "@/components/settings/settings-tax-view";

export const metadata: Metadata = {
  title: "Tax & GST Settings · BRUVI HQ",
  description: "State GSTIN registrations, HSN/SAC tax mapping, and tax-inclusive pricing.",
};

export default function GstSettingsPage() {
  return <SettingsTaxView />;
}
