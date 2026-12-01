export type DeliverySectionTab =
  | "overview"
  | "live"
  | "riders"
  | "zones"
  | "payouts"
  | "incidents"
  | "analytics";

export type DeliveryStage =
  | "Finding a rider"
  | "Running late"
  | "At the door"
  | "On the way"
  | "Picked up";

export interface DeliveryOrder {
  id: string;
  store: string;
  rider: string | null;
  stage: DeliveryStage;
  stageMeta: string;
  atRisk: boolean;
  riskReason?: string;
  distanceLabel: string;
  etaLabel: string;
  ageLabel: string;
  fee: number;
  routeKm: string;
  customerName: string;
  customerPhoneMasked: string;
  address: string;
  noteToRider?: string;
  handoverCode: string;
  mapX: number;
  mapY: number;
}

export type RiderStatus =
  | "on_drop"
  | "late"
  | "idle"
  | "break"
  | "offline";

export interface RiderDocumentItem {
  id: string;
  title: string;
  subtitle: string;
  numberLabel: string;
  validTo: string;
  status: "Verified" | "Expires soon" | "Pending" | "Missing";
}

export interface DeliveryRider {
  id: string;
  code: string;
  name: string;
  initials: string;
  phoneMasked: string;
  store: string;
  status: RiderStatus;
  statusLabel: string;
  dropsToday: number;
  rating: number;
  totalDeliveries: number;
  onTimePct: number;
  dropsThisWeek: number;
  vehicleLabel: string;
  joinedDate: string;
  shiftToday: string;
  weeklyOnTime: Array<{ week: string; pct: number }>;
  documents: RiderDocumentItem[];
  earnings: {
    base: number;
    distance: number;
    incentives: number;
    tips: number;
    total: number;
  };
}

export interface DeliveryZoneBand {
  id: string;
  name: string;
  fromKm: number;
  toKm: number;
  fee: number;
  sharePct: number;
  colorClass: string;
}

export interface DeliveryZoneStore {
  id: string;
  code: string;
  name: string;
  city: string;
  manager: string;
  radiusKm: number | null;
  zonesCount: number | null;
  ridersCount: number | null;
  status: "On" | "Off" | "Not launched";
  statusNote: string;
  minOrder: number;
  freeAbove: number;
  hours: string;
  bands: DeliveryZoneBand[];
}

export interface DeliverySettingsState {
  storeToggles: Array<{
    code: string;
    name: string;
    meta: string;
    enabled: boolean;
  }>;
  freeAbove: number;
  minOrder: number;
  nearestRadiusKm: number;
  broadcastTarget: string;
  escalateAfterMin: number;
}

export interface FailedDeliveryRow {
  id: string;
  orderId: string;
  time: string;
  store: string;
  rider: string;
  riderRating: number;
  reason: "Customer unreachable" | "Wrong address" | "Damaged";
  detail: string;
  refundAmount: number;
  refundRef: string;
  nextStep: string;
}

export interface RiderPayoutRow {
  id: string;
  initials: string;
  name: string;
  store: string;
  rating: number;
  note?: string;
  drops: number;
  base: number;
  distance: number;
  incentives: number;
  tips: number;
  totalDue: number;
  status: "Ready" | "On hold";
}

export interface DeliveryIncident {
  id: string;
  severity: "Medium" | "High" | "Low";
  openedAgo: string;
  openedBy: string;
  title: string;
  summary: string;
  orderId: string;
  store: string;
  rider: string;
  impactLabel: string;
  impactValue: string;
  actionTaken: string;
  primaryCta: string;
  status: "open" | "closed";
  customerName?: string;
  customerMeta?: string;
  promisedTime?: string;
}
