"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { useAuthStore } from "@/stores/use-auth-store";

/**
 * HQ Delivery: own-fleet dispatch, riders, zones, settings and incidents
 * (`/v1/admin/delivery/*`). Every number on the delivery screens comes from here; the backend
 * computes the KPIs from the delivery ledger. Money is in paise.
 */

export type DeliveryChannel = "OWN_FLEET" | "SWIGGY" | "ZOMATO";
export type DeliveryStatus =
  | "SEARCHING"
  | "ASSIGNED"
  | "AT_STORE"
  | "PICKED_UP"
  | "AT_DROP"
  | "DELIVERED"
  | "FAILED"
  | "CANCELLED"
  | "RETURNED";
export type DeliveryStage =
  | "Finding a rider"
  | "Rider assigned"
  | "At the store"
  | "On the way"
  | "At the door"
  | "Running late";
export type RiderLiveStatus = "on_drop" | "late" | "idle" | "break" | "offline" | "onboarding" | "suspended";

export interface DeliveryItem {
  id: string;
  ref: string;
  orderId: string | null;
  channel: DeliveryChannel;
  fleetProvider: string | null;
  outletId: string;
  store: string;
  riderId: string | null;
  riderName: string | null;
  status: DeliveryStatus;
  stage: DeliveryStage | null;
  stageMeta: string | null;
  atRisk: boolean;
  riskReason: string | null;
  late: boolean;
  minutesLate: number | null;
  searchingMinutes: number | null;
  distanceKm: number | null;
  remainingKm: number | null;
  placedAt: string;
  promisedAt: string | null;
  etaAt: string | null;
  deliveredAt: string | null;
  ageMinutes: number | null;
  feePaise: number;
  tipPaise: number;
  orderValuePaise: number;
  customerName: string | null;
  customerPhoneMasked: string | null;
  address: string | null;
  noteToRider: string | null;
  handoverCode: string | null;
  failureReason: string | null;
  failureDetail: string | null;
  rating: number | null;
}

export interface AttentionItem {
  key: string;
  tone: "error" | "warning" | "muted";
  title: string;
  detail: string;
  cta: string;
  href?: string;
  deliveryId?: string;
}

export interface DeliveryOverview {
  generatedAt: string;
  kpis: {
    completedToday: number;
    onTimePct: number | null;
    onTimeTargetPct: number;
    firstPlacedAt: string | null;
    outForDelivery: number;
    atRisk: number;
    avgDeliveryMinutes: number | null;
    ridersOnline: number;
    ridersRoster: number;
    ridersOffShift: number;
    revenuePaise: number;
    revenueDeliveries: number;
  };
  unitEconomics: {
    drops: number;
    feeAvgPaise: number | null;
    costAvgPaise: number | null;
    marginPaise: number | null;
    windowDays: number;
    riderBasePaise: number;
    riderPerKmPaise: number;
    riderFreeKm: number;
  };
  live: DeliveryItem[];
  channelMix: Array<{ channel: DeliveryChannel; delivered: number; sharePct: number }>;
  attention: AttentionItem[];
  pausedStores: Array<{ outletId: string; name: string; reason: string | null }>;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Store, drop and rider positions. `approx` marks a point placed from the route because no GPS fix or drop pin exists yet. */
export interface DeliveryGeo {
  store: GeoPoint;
  drop: GeoPoint & { approx: boolean };
  rider: (GeoPoint & { approx: boolean }) | null;
}

export type LiveItem = DeliveryItem & { city: string | null; geo: DeliveryGeo | null };

export interface StoreOption {
  id: string;
  name: string;
  code: string;
}

export interface LiveDispatch {
  generatedAt: string;
  items: LiveItem[];
  waiting: LiveItem[];
  summary: {
    total: number;
    atRisk: number;
    waiting: number;
    ridersOnDrop: number;
    ridersIdle: number;
    storesDelivering: number;
    cities: string[];
  };
  stores: StoreOption[];
  map: {
    stores: Array<GeoPoint & { outletId: string; name: string; city: string | null; radiusKm: number }>;
    idleRiders: Array<GeoPoint & { riderId: string; name: string; onBreak: boolean; city: string | null; approx: boolean }>;
  };
  settings: { autoAssignPaused: boolean; escalateAfterMin: number; nearestRadiusKm: number };
}

export interface DeliveryDetail extends DeliveryItem {
  zone: { name: string; fromKm: number; toKm: number } | null;
  promise: {
    promisedAt: string | null;
    expectedAt: string | null;
    minutesToSpare: number | null;
    doorToDoorMinutes: number | null;
    steps: Array<{ key: string; label: string; done: boolean }>;
  };
  rider: {
    id: string | null;
    code?: string;
    name: string;
    initials: string;
    phoneMasked: string | null;
    vehicleLabel?: string;
    shiftSince?: string | null;
    status?: RiderLiveStatus;
    statusLabel?: string;
    rating?: number | null;
    dropsToday?: number;
    partner?: boolean;
  } | null;
  money: {
    orderValuePaise: number;
    feePaise: number;
    tipPaise: number;
    riderPayPaise: number;
    partnerCommissionPaise: number;
    refundPaise: number;
    freeAbovePaise: number | null;
    toFreeDeliveryPaise: number | null;
  };
  timeline: Array<{ id: string; status: string | null; title: string; detail: string | null; actorType: string; at: string }>;
  incidents: Array<{ id: string; code: string; status: string; title: string; severity: string }>;
  geo: DeliveryGeo | null;
}

export interface RiderCandidate {
  riderId: string;
  name: string;
  initials: string;
  sameStore: boolean;
  onBreak: boolean;
  breakUntil: string | null;
  finishing: string | null;
  distanceKm: number | null;
  idleMinutes: number | null;
  meta: string;
}

export interface RiderListItem {
  id: string;
  code: string;
  name: string;
  initials: string;
  phoneMasked: string | null;
  outletId: string | null;
  store: string;
  fleetProvider: string;
  status: RiderLiveStatus;
  statusLabel: string;
  dropsToday: number;
  rating: number | null;
  vehicleLabel: string;
}

export interface RidersList {
  generatedAt: string;
  summary: { roster: number; online: number; onDrop: number; offShift: number; onboarding: number; avgRating: number | null };
  items: RiderListItem[];
  total: number;
  stores: StoreOption[];
}

export interface RiderDocument {
  type: string;
  title: string;
  numberMasked: string | null;
  validTo: string | null;
  status: "PENDING" | "VERIFIED" | "REJECTED" | "EXPIRES_SOON";
  verifiedAt: string | null;
}

export interface RiderDetail {
  id: string;
  code: string;
  name: string;
  initials: string;
  phoneMasked: string | null;
  appLanguage: string;
  outletId: string | null;
  store: string;
  fleetProvider: string;
  onboardingStatus: "DOCUMENTS" | "TRAINING" | "ACTIVE" | "SUSPENDED" | "OFFBOARDED";
  vehicleType: string;
  vehicleNumber: string | null;
  vehicleLabel: string;
  joinedOn: string;
  status: RiderLiveStatus;
  statusLabel: string;
  shift: { startedAt: string; outlet: string | null; onBreak: boolean; breakUntil: string | null } | null;
  kpis: {
    rating: number | null;
    ratedCount: number;
    totalDeliveries: number;
    onTimePct: number | null;
    fleetOnTimePct: number | null;
    dropsToday: number;
    deliveredToday: number;
    activeNow: number;
    dropsThisWeek: number;
  };
  onTimeTargetPct: number;
  weeklyOnTime: Array<{ weekStart: string; delivered: number; pct: number | null }>;
  today: Array<{
    id: string;
    ref: string;
    status: DeliveryStatus;
    handedOverAt: string | null;
    etaAt: string | null;
    outcome: string;
    tone: "info" | "success" | "warning" | "error";
    distanceKm: number | null;
    feePaise: number;
    tipPaise: number;
  }>;
  documents: RiderDocument[];
  requiredDocsVerified: boolean;
  earnings: {
    weekStart: string;
    payDate: string;
    drops: number;
    basePaise: number;
    distancePaise: number;
    incentivesPaise: number;
    tipsPaise: number;
    totalPaise: number;
    riderBasePaise: number;
    riderPerKmPaise: number;
    riderFreeKm: number;
  };
}

export interface ZoneBand {
  id: string;
  name: string;
  fromKm: number;
  toKm: number;
  feePaise: number;
  drops: number;
  sharePct: number;
}

export interface ZoneItem {
  outletId: string;
  code: string;
  name: string;
  city: string | null;
  manager: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  status: "ACTIVE" | "PAUSED" | "DRAFT" | "NONE";
  statusNote: string;
  radiusKm: number | null;
  zonesCount: number | null;
  ridersCount: number;
  minOrderPaise: number;
  freeAbovePaise: number | null;
  keepPartnerOutside: boolean;
  hours: string | null;
  dropsToday: number;
  bands: ZoneBand[];
}

export interface ZonesList {
  summary: {
    storesDelivering: number;
    storesTotal: number;
    storesEnrolled: number;
    deliveringCities: string[];
    zonesMapped: number;
    ridersInZones: number;
    roster: number;
    freeAbovePaise: number | null;
    feeBandsPaise: number[];
  };
  items: ZoneItem[];
  partner: { swiggyStores: number; zomatoStores: number };
}

export interface ZoneDetail extends ZoneItem {
  partnerStats: { ordersPerDay: number; commissionPerWeekPaise: number; avgOrderPaise: number | null };
  suggestedBands: Array<{ name: string; fromKm: number; toKm: number; feePaise: number; ordersPerDay: number }>;
  ridersNeeded: number | null;
  avgFeePaise: number;
  riderCostPerDropPaise: number;
  checks: Array<{ key: string; label: string; ok: boolean }>;
}

export interface ZoneUpdate {
  status?: "ACTIVE" | "PAUSED" | "DRAFT";
  pausedReason?: string | null;
  radiusKm: number;
  minOrderPaise: number;
  freeAbovePaise: number | null;
  keepPartnerOutside?: boolean;
  bands: Array<{ name: string; toKm: number; feePaise: number }>;
}

export interface DeliverySettingsData {
  settings: {
    defaultMinOrderPaise: number;
    defaultFreeAbovePaise: number | null;
    promiseMinutes: number;
    onTimeTargetPct: number;
    nearestRadiusKm: number;
    broadcastTarget: "STORE_POOL" | "CITY_POOL" | "PARTNER";
    escalateAfterMin: number;
    autoAssignPaused: boolean;
    riderBasePaise: number;
    riderPerKmPaise: number;
    riderFreeKm: number;
    updatedAt: string;
  };
  stores: Array<{ outletId: string; name: string; code: string; status: ZoneItem["status"]; enabled: boolean; canEnable: boolean; meta: string }>;
  partnerOnlyStores: number;
  networkBands: Array<{ name: string; fromKm: number; toKm: number; feePaise: number }>;
  networkBandsOutletId: string | null;
  hours: string[];
  economics: { drops: number; feeAvgPaise: number | null; costAvgPaise: number | null; marginPaise: number | null; windowDays: number };
  currentRule: { deliveryId: string; ref: string; store: string; searchingMinutes: number | null; escalateAfterMin: number } | null;
  lastChange: { at: string; action: string; by: string | null } | null;
  ridersOnRoster: number;
}

export type SettingsUpdate = Partial<
  Pick<
    DeliverySettingsData["settings"],
    | "defaultMinOrderPaise"
    | "defaultFreeAbovePaise"
    | "promiseMinutes"
    | "onTimeTargetPct"
    | "nearestRadiusKm"
    | "broadcastTarget"
    | "escalateAfterMin"
    | "autoAssignPaused"
  >
>;

export interface IncidentItem {
  id: string;
  code: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  category: string;
  title: string;
  summary: string | null;
  status: "OPEN" | "RESOLVED";
  openedAt: string;
  openMinutes: number | null;
  openedBy: string | null;
  resolvedAt: string | null;
  impactType: "GOODWILL" | "COST" | "REFUND" | "NONE";
  impactPaise: number;
  actionTaken: string | null;
  cause: string | null;
  fault: string | null;
  resolutionNote: string | null;
  flagRiderCoaching: boolean;
  deliveryId: string | null;
  orderRef: string | null;
  outletId: string | null;
  store: string | null;
  riderId: string | null;
  riderName: string | null;
  customerName: string | null;
  promisedAt: string | null;
  deliveryStatus: DeliveryStatus | null;
}

export interface IncidentDetail extends IncidentItem {
  customerLateThisMonth: number | null;
  timeline: Array<{ id: string; title: string; detail: string | null; by: string | null; at: string }>;
}

export interface CreateRiderInput {
  fullName: string;
  phone: string;
  dateOfBirth?: string;
  appLanguage: string;
  homeOutletId: string;
  vehicleType: "BIKE" | "SCOOTER" | "BICYCLE" | "EV";
  vehicleNumber?: string;
}

// ---------------------------------------------------------------------------------------------

const BASE = "/admin/delivery";
const LIVE_REFRESH_MS = 10_000;

function useUserKey() {
  return useAuthStore((s) => s.user?.id);
}

export const deliveryKeys = {
  all: (u?: string) => ["delivery-fleet", u] as const,
};

export function useDeliveryOverview() {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "overview"],
    enabled: !!user,
    refetchInterval: LIVE_REFRESH_MS,
    queryFn: ({ signal }) => apiClient.get<DeliveryOverview>(`${BASE}/overview`, { signal }),
  });
}

export function useDeliveryTabs() {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "tabs"],
    enabled: !!user,
    staleTime: 15_000,
    retry: false,
    queryFn: ({ signal }) => apiClient.get<{ live: number; riders: number; openIncidents: number }>(`${BASE}/tabs`, { signal }),
  });
}

export function useLiveDispatch(params: { outletId?: string; search?: string; atRiskOnly?: boolean }) {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "live", params],
    enabled: !!user,
    refetchInterval: LIVE_REFRESH_MS,
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      apiClient.get<LiveDispatch>(`${BASE}/live`, {
        signal,
        params: {
          outletId: params.outletId || undefined,
          search: params.search?.trim() || undefined,
          atRiskOnly: params.atRiskOnly ? "true" : undefined,
        },
      }),
  });
}

export function useDeliveryDetail(id: string, enabled = true) {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "delivery", id],
    enabled: !!user && enabled,
    refetchInterval: LIVE_REFRESH_MS,
    retry: false,
    queryFn: ({ signal }) => apiClient.get<DeliveryDetail>(`${BASE}/deliveries/${id}`, { signal }),
  });
}

export function useRiderCandidates(deliveryId: string | null) {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "candidates", deliveryId],
    enabled: !!user && !!deliveryId,
    queryFn: ({ signal }) =>
      apiClient.get<{ deliveryId: string; ref: string; items: RiderCandidate[] }>(`${BASE}/deliveries/${deliveryId}/candidates`, { signal }),
  });
}

/** Invalidate every delivery query after a write so all screens re-read the ledger. */
function useInvalidateDelivery() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["delivery-fleet"] });
}

export function useAssignRider() {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: { deliveryId: string; riderId: string; notifyCustomer: boolean; extraPayPaise: number }) =>
      apiClient.post<DeliveryDetail>(`${BASE}/deliveries/${v.deliveryId}/assign`, {
        riderId: v.riderId,
        notifyCustomer: v.notifyCustomer,
        extraPayPaise: v.extraPayPaise,
      }),
    onSuccess: invalidate,
  });
}

export function useRiders(params: { outletId?: string; status?: string; search?: string; sort?: "drops" | "rating" | "name" }) {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "riders", params],
    enabled: !!user,
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    queryFn: ({ signal }) =>
      apiClient.get<RidersList>(`${BASE}/riders`, {
        signal,
        params: {
          outletId: params.outletId || undefined,
          status: params.status || undefined,
          search: params.search?.trim() || undefined,
          sort: params.sort,
        },
      }),
  });
}

export function useRiderDetail(id: string, enabled = true) {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "rider", id],
    enabled: !!user && enabled,
    retry: false,
    queryFn: ({ signal }) => apiClient.get<RiderDetail>(`${BASE}/riders/${id}`, { signal }),
  });
}

export function useCreateRider() {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: CreateRiderInput) => apiClient.post<RiderDetail>(`${BASE}/riders`, v),
    onSuccess: invalidate,
  });
}

export function useUpdateRider(id: string) {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: Record<string, unknown>) => apiClient.patch<RiderDetail>(`${BASE}/riders/${id}`, v),
    onSuccess: invalidate,
  });
}

export function useUpdateRiderDocument(id: string) {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: { docType: string; status: "PENDING" | "VERIFIED" | "REJECTED"; numberMasked?: string; validTo?: string | null }) =>
      apiClient.put<RiderDetail>(`${BASE}/riders/${id}/documents/${v.docType}`, {
        status: v.status,
        numberMasked: v.numberMasked,
        validTo: v.validTo,
      }),
    onSuccess: invalidate,
  });
}

export function useRiderShift(id: string) {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: { action: "START" | "END" | "BREAK" | "RESUME"; breakMinutes?: number }) =>
      apiClient.post<RiderDetail>(`${BASE}/riders/${id}/shift`, v),
    onSuccess: invalidate,
  });
}

export function useDeliveryZones() {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "zones"],
    enabled: !!user,
    queryFn: ({ signal }) => apiClient.get<ZonesList>(`${BASE}/zones`, { signal }),
  });
}

export function useDeliveryZone(outletId: string, enabled = true) {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "zone", outletId],
    enabled: !!user && enabled,
    retry: false,
    queryFn: ({ signal }) => apiClient.get<ZoneDetail>(`${BASE}/zones/${outletId}`, { signal }),
  });
}

export function useSaveZone(outletId: string) {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: ZoneUpdate) => apiClient.put<ZoneDetail>(`${BASE}/zones/${outletId}`, v),
    onSuccess: invalidate,
  });
}

export function useDeliverySettings() {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "settings"],
    enabled: !!user,
    queryFn: ({ signal }) => apiClient.get<DeliverySettingsData>(`${BASE}/settings`, { signal }),
  });
}

export function useSaveDeliverySettings() {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: SettingsUpdate) => apiClient.put<DeliverySettingsData>(`${BASE}/settings`, v),
    onSuccess: invalidate,
  });
}

export function useToggleStoreDelivery() {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: { outletId: string; enabled: boolean; reason?: string }) =>
      apiClient.put<DeliverySettingsData>(`${BASE}/settings/stores/${v.outletId}`, { enabled: v.enabled, reason: v.reason }),
    onSuccess: invalidate,
  });
}

export function useDeliveryIncidents(status?: "OPEN" | "RESOLVED") {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "incidents", status ?? "all"],
    enabled: !!user,
    queryFn: ({ signal }) =>
      apiClient.get<{ summary: { open: number; resolved: number; high: number }; items: IncidentItem[] }>(`${BASE}/incidents`, {
        signal,
        params: { status },
      }),
  });
}

export function useDeliveryIncident(id: string, enabled = true) {
  const user = useUserKey();
  return useQuery({
    queryKey: [...deliveryKeys.all(user), "incident", id],
    enabled: !!user && enabled,
    retry: false,
    queryFn: ({ signal }) => apiClient.get<IncidentDetail>(`${BASE}/incidents/${id}`, { signal }),
  });
}

export function useResolveIncident(id: string) {
  const invalidate = useInvalidateDelivery();
  return useMutation({
    mutationFn: (v: { cause: string; fault: string; note?: string; flagRiderCoaching: boolean }) =>
      apiClient.post<IncidentDetail>(`${BASE}/incidents/${id}/resolve`, v),
    onSuccess: invalidate,
  });
}

// ---------------------------------------------------------------------------------------------
// Formatting helpers shared by the delivery views

export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** ₹1,234 from paise (whole rupees). */
export function rupees(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) return "–";
  const sign = paise < 0 ? "–" : "";
  return `${sign}₹${Math.round(Math.abs(paise) / 100).toLocaleString("en-IN")}`;
}

/** "9:41 am" in IST. */
export function clockIst(iso: string | null | undefined): string {
  if (!iso) return "–";
  return new Date(iso)
    .toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true })
    .replace(/\s?([AP]M)$/i, (_, p: string) => ` ${p.toLowerCase()}`);
}

/** "12 Jan 2026" in IST. */
export function dateIst(iso: string | null | undefined): string {
  if (!iso) return "–";
  return new Date(iso.length === 10 ? `${iso}T00:00:00+05:30` : iso).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function shortStore(name: string): string {
  return name.replace(/^BRUVI\s+/i, "");
}

export const CHANNEL_LABEL: Record<DeliveryChannel, string> = {
  OWN_FLEET: "BRUVI delivery · own fleet",
  SWIGGY: "Partner delivery · Swiggy",
  ZOMATO: "Partner delivery · Zomato",
};

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong";
}

/** True when the API answered 404 (or 400 for a malformed id): render the not-found empty state. */
export function isNotFound(err: unknown): boolean {
  return err instanceof ApiClientError && (err.statusCode === 404 || err.statusCode === 400);
}
