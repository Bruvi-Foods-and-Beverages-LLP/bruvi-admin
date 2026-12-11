"use client";

import * as React from "react";
import { TabBar, TabBarItem } from "@/components/ui/tab-bar";

export type StoreDetailTab = "overview" | "hours" | "menu" | "devices" | "staff" | "delivery";

export const STORE_DETAIL_TABS: readonly TabBarItem<StoreDetailTab>[] = [
  { id: "overview", label: "Overview" },
  { id: "hours", label: "Hours" },
  { id: "menu", label: "Menu" },
  { id: "devices", label: "Devices" },
  { id: "staff", label: "Staff" },
  { id: "delivery", label: "Delivery" },
];

interface StoreDetailTabsProps {
  activeTab: StoreDetailTab;
  onTabChange: (tab: StoreDetailTab) => void;
}

export function StoreDetailTabs({ activeTab, onTabChange }: StoreDetailTabsProps) {
  return (
    <TabBar
      items={STORE_DETAIL_TABS}
      activeId={activeTab}
      onChange={onTabChange}
      ariaLabel="Store detail sections"
    />
  );
}
