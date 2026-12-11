"use client";

import React from "react";
import { useAppSelector } from "@/store";
import { MarketingHeader } from "@/components/marketing/marketing-header";
import { MarketingOverview } from "@/components/marketing/marketing-overview";
import { CampaignsListView } from "@/components/marketing/campaigns-list-view";
import { CreateCampaignModal } from "@/components/marketing/create-campaign-modal";
import { CouponsOverview } from "@/components/marketing/coupons/coupons-overview";
import { AudiencesView } from "@/components/marketing/audiences-view";
import { PushDispatchView } from "@/components/marketing/push-dispatch-view";

/**
 * Marketing & Campaigns Operations Center (Figma Node 474:241272 - A080 Campaign Dashboard)
 * Conforms strictly to 1136px design grid, 4px spacing units, Archivo & Manrope typography tokens.
 */
export default function MarketingPage() {
  const { activeTab } = useAppSelector((state) => state.marketing);

  return (
    <div className="w-full flex flex-col gap-6 pb-10">
      {/* 1. Header with Dynamic Overline, Title, Action Buttons and 5 Navigation Tabs (Figma 474:241312) */}
      <MarketingHeader />

      {/* 2. Main Tab View Content */}
      <main className="w-full flex flex-col gap-6">
        {activeTab === "overview" && <MarketingOverview />}
        {activeTab === "campaigns" && <CampaignsListView />}
        {activeTab === "audiences" && <AudiencesView />}
        {activeTab === "coupons" && <CouponsOverview />}
        {activeTab === "push" && <PushDispatchView />}
      </main>

      {/* 3. A082 Create Campaign Modal */}
      <CreateCampaignModal />
    </div>
  );
}
