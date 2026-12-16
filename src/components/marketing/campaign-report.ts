import { MarketingApi } from "@/lib/api/marketing";
import { downloadCsv } from "@/lib/utils/csv";
import type { CampaignTableItem } from "@/types/marketing";

export function downloadCampaignReport(campaigns: CampaignTableItem[]) {
  downloadCsv(`marketing-report-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Code", "Campaign", "Type", "Audience", "Status", "Schedule", "Sent", "Conversions", "Revenue"],
    ...campaigns.map((c) => [c.code, c.name, c.type, c.audience, c.status, c.schedule, c.sent, c.conv, c.revenue]),
  ]);
}

export async function loadAllCampaigns(): Promise<CampaignTableItem[]> {
  const all: CampaignTableItem[] = [];
  for (let page = 1; ; page++) {
    const res = await MarketingApi.getCampaigns({ page, limit: 50 });
    all.push(...res.items);
    if (res.items.length === 0 || all.length >= res.total) return all;
  }
}
