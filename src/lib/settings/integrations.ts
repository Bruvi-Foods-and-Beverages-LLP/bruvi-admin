export interface IntegrationStatus {
  id: string;
  name: string;
  category: string;
  configured: boolean;
  href?: string;
}

export type PartnerStatus = "N/A" | "CONNECTED" | "PAUSED" | "ERROR";
export type PartnerTone = "neutral" | "brand" | "orange" | "red" | "blue" | "green";

export interface PartnerDeliveryConfig {
  storeIds: Record<string, string>;
  syncMenu: boolean;
  syncIntervalMin: 5 | 15 | 30 | 60;
  priceMarkupPct: number;
  roundToRupees: 1 | 5 | 10;
  hideOutOfStock: boolean;
  pauseOnBusy: boolean;
  pauseWhenRidersFree: boolean;
}

export interface SlackConfig {
  channels: { opsAlerts: string; financeRecon: string };
}

export interface PartnerIntegration {
  key: string;
  name: string;
  category: string;
  description: string;
  monogram: string;
  tone: PartnerTone;
  status: PartnerStatus;
  config: Record<string, unknown>;
  connected_at: string | null;
  last_synced_at: string | null;
  revision: number;
  updated_at: string;
}

export interface IntegrationOverview {
  providers: IntegrationStatus[];
  partners: PartnerIntegration[];
  stores: Array<{ id: string; name: string; code: string }>;
  inboundWebhooks: Array<{ provider: string; configured: boolean }>;
}

export interface IntegrationLogEntry {
  id: string;
  action: string;
  integration_key: string;
  actor_name: string;
  occurred_at: string;
}
