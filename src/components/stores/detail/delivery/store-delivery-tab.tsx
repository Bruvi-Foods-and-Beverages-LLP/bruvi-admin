"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  CloudRain,
  Copy,
  ExternalLink,
  HelpCircle,
  MapPin,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Wifi,
  X,
} from "lucide-react";
import { StoreEntity } from "@/store/slices/stores-slice";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import { HyperlocalServiceabilityMap } from "./hyperlocal-serviceability-map";

interface ReadinessCheck {
  key: string;
  label: string;
  ok: boolean;
}

interface RecentBooking {
  id: string;
  orderId: string;
  orderCode: string;
  clientOrderId: string | null;
  status: string;
  providerStatus: string | null;
  sfxOrderId: string | null;
  riderName: string | null;
  riderPhone: string | null;
  trackUrl: string | null;
  etaMinutes: number | null;
  problem: string | null;
  createdAt: string;
}

interface StoreDelivery {
  environment: "staging" | "production";
  product: string;
  storeCode: string;
  defaultStoreCode: string;
  enabled: boolean;
  enabledAt: string | null;
  canEnable: boolean;
  live: boolean;
  storeChecks: ReadinessCheck[];
  setupChecks: ReadinessCheck[];
  registration: {
    storeCode: string;
    name: string;
    contactName: string | null;
    contactPhone: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    state: string;
    pincode: string | null;
    latitude: number | null;
    longitude: number | null;
    gstin: string | null;
  };
  webhooks: {
    statusUrl: string | null;
    locationUrl: string | null;
    headerName: string;
    originFromConfig: boolean;
  };
  recent: RecentBooking[];
}

interface ServiceabilityResult {
  storeCode: string;
  environment: string;
  distanceKm: number | null;
  serviceable: boolean;
  availableRiders: number | null;
  busyRiders: number | null;
  pickupEtaMinutes: number | null;
  dropEtaMinutes: number | null;
  deliveryCostRupees: number | null;
  rainFlag: boolean;
  surgeAmount: number | null;
  reason: string | null;
  message: string | null;
}

interface VerifyCodeResult {
  ok: boolean;
  verified: boolean;
  saved: boolean;
  storeCode: string;
  environment: string;
  serviceable?: boolean;
  availableRiders?: number | null;
  message: string;
}

interface VerifyConnectionResult {
  ok: boolean;
  environment: string;
  product: string;
  message: string;
}

async function deliveryRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const message = json?.message;
    throw new Error(
      (typeof message === "string" && message) ||
        (Array.isArray(message) && message.join(", ")) ||
        `Request failed (${res.status})`
    );
  }
  return (json && "data" in json ? json.data : json) as T;
}

const STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Booking", className: "bg-info-surface text-info" },
  BOOKING_FAILED: { label: "Booking failed", className: "bg-error-surface text-error" },
  BOOKED: { label: "Finding rider", className: "bg-info-surface text-info" },
  ALLOTTED: { label: "Rider assigned", className: "bg-info-surface text-info" },
  IN_TRANSIT: { label: "On the way", className: "bg-info-surface text-info" },
  AT_DROP: { label: "At customer", className: "bg-info-surface text-info" },
  DELIVERED: { label: "Delivered", className: "bg-success-surface text-success" },
  ON_HOLD: { label: "On hold", className: "bg-warning-surface text-warning" },
  FAILED: { label: "Failed", className: "bg-error-surface text-error" },
  RETURNED: { label: "Returned", className: "bg-error-surface text-error" },
  CANCELLED: { label: "Cancelled", className: "bg-gray-100 text-text-muted" },
};

const SYNCABLE_STATUSES = new Set(["BOOKED", "ALLOTTED", "IN_TRANSIT", "AT_DROP", "ON_HOLD"]);
const REBOOKABLE_STATUSES = new Set(["BOOKING_FAILED", "FAILED", "RETURNED", "CANCELLED"]);

function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="h-8 px-3 rounded-[8px] border border-border-input bg-surface text-caption-bold text-text hover:bg-gray-50 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

function detailsForShadowfax(d: StoreDelivery, storeCode: string): string {
  const r = d.registration;
  return [
    `Product: Shadowfax Hyperlocal Dedicated Store`,
    `Environment: ${d.environment}`,
    `Store code (store_code): ${storeCode}`,
    `Store name: ${r.name}`,
    `Address: ${[r.addressLine1, r.addressLine2].filter(Boolean).join(", ")}, ${r.city}, ${r.state} ${r.pincode ?? ""}`.trim(),
    `Map pin: ${r.latitude ?? "?"}, ${r.longitude ?? "?"}`,
    `Store contact: ${[r.contactName, r.contactPhone].filter(Boolean).join(" · ") || "?"}`,
    r.gstin ? `GSTIN: ${r.gstin}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

function CheckList({ checks }: { checks: ReadinessCheck[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {checks.map((c) => (
        <li key={c.key} className="flex items-center gap-2 text-body-s text-text">
          {c.ok ? (
            <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
          ) : (
            <Circle className="h-4 w-4 text-warning shrink-0" />
          )}
          <span className={c.ok ? "text-text-muted" : "text-text font-medium"}>{c.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function StoreDeliveryTab({ store }: { store: StoreEntity }) {
  const [data, setData] = React.useState<StoreDelivery | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Store code editor & verification
  const [storeCodeDraft, setStoreCodeDraft] = React.useState("");
  const [isVerifyingCode, setIsVerifyingCode] = React.useState(false);
  const [codeVerifyResult, setCodeVerifyResult] = React.useState<VerifyCodeResult | null>(null);

  // Connection verify
  const [verifying, setVerifying] = React.useState(false);
  const [verifyResult, setVerifyResult] = React.useState<VerifyConnectionResult | null>(null);

  // Live serviceability check + map drop pin
  const [checkingSvc, setCheckingSvc] = React.useState(false);
  const [svcResult, setSvcResult] = React.useState<ServiceabilityResult | null>(null);
  const [dropLat, setDropLat] = React.useState("");
  const [dropLng, setDropLng] = React.useState("");
  const [orderValue, setOrderValue] = React.useState("300");

  // Row actions
  const [busyOrderId, setBusyOrderId] = React.useState<string | null>(null);

  const url = `/api/proxy/v1/admin/delivery/stores/${encodeURIComponent(store.id)}`;

  const seedDropPin = React.useCallback((d: StoreDelivery) => {
    const sLat = d.registration.latitude ?? 12.9716;
    const sLng = d.registration.longitude ?? 77.6412;
    setDropLat((prev) => prev || (sLat + 0.008).toFixed(6));
    setDropLng((prev) => prev || (sLng + 0.008).toFixed(6));
  }, []);

  const load = React.useCallback(async () => {
    const d = await deliveryRequest<StoreDelivery>(url);
    setData(d);
    setStoreCodeDraft(d.storeCode);
    seedDropPin(d);
    return d;
  }, [url, seedDropPin]);

  React.useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    deliveryRequest<StoreDelivery>(url)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setStoreCodeDraft(d.storeCode);
        seedDropPin(d);
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load delivery"))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [url, seedDropPin]);

  const toggle = async () => {
    if (!data) return;
    setIsSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await deliveryRequest<StoreDelivery>(url, {
        method: "PUT",
        body: JSON.stringify({ enabled: !data.enabled }),
      });
      setData(updated);
      setStoreCodeDraft(updated.storeCode);
      setNotice(updated.enabled ? "Shadowfax Hyperlocal enabled for this store." : "Shadowfax Hyperlocal disabled for this store.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update delivery");
    } finally {
      setIsSaving(false);
    }
  };

  const verifyAndSaveStoreCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    const trimmed = storeCodeDraft.trim();
    if (trimmed.length < 2) {
      setError("Store code must be at least 2 characters.");
      return;
    }
    setIsVerifyingCode(true);
    setError(null);
    setNotice(null);
    try {
      const res = await deliveryRequest<VerifyCodeResult>(`${url}/verify-code`, {
        method: "POST",
        body: JSON.stringify({ storeCode: trimmed, save: true }),
      });
      setCodeVerifyResult(res);
      if (res.verified) {
        await load();
        setNotice(`Verified & saved store_code "${res.storeCode}" with Shadowfax.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify store code");
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const saveStoreCodeOnly = async () => {
    if (!data) return;
    const trimmed = storeCodeDraft.trim();
    if (trimmed.length < 2) {
      setError("Store code must be at least 2 characters.");
      return;
    }
    setIsVerifyingCode(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await deliveryRequest<StoreDelivery>(url, {
        method: "PUT",
        body: JSON.stringify({ storeCode: trimmed }),
      });
      setData(updated);
      setStoreCodeDraft(updated.storeCode);
      setCodeVerifyResult(null);
      setNotice(`Saved store_code "${updated.storeCode}". Click Verify & Save once Shadowfax maps it.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save store code");
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const verifyConnection = async () => {
    setVerifying(true);
    setError(null);
    try {
      const res = await deliveryRequest<VerifyConnectionResult>("/api/proxy/v1/admin/delivery/connection/verify", {
        method: "POST",
      });
      setVerifyResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify Shadowfax connection");
    } finally {
      setVerifying(false);
    }
  };

  const checkServiceability = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckingSvc(true);
    setError(null);
    try {
      const payload: Record<string, number> = {};
      if (dropLat.trim() && dropLng.trim()) {
        const lat = Number(dropLat.trim());
        const lng = Number(dropLng.trim());
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          throw new Error("Drop latitude and longitude must be valid numbers.");
        }
        payload.dropLatitude = lat;
        payload.dropLongitude = lng;
      }
      const val = Number(orderValue.trim());
      if (Number.isFinite(val) && val > 0) payload.orderValue = val;

      const res = await deliveryRequest<ServiceabilityResult>(`${url}/serviceability`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setSvcResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Serviceability check failed");
    } finally {
      setCheckingSvc(false);
    }
  };

  const handleRowAction = async (orderId: string, action: "sync" | "rebook") => {
    setBusyOrderId(orderId);
    setError(null);
    setNotice(null);
    try {
      await deliveryRequest(`/api/proxy/v1/admin/orders/${encodeURIComponent(orderId)}/delivery/${action}`, {
        method: "POST",
      });
      await load();
      setNotice(action === "sync" ? "Synced latest status from Shadowfax." : "Rebooked rider with Shadowfax.");
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not ${action} order`);
    } finally {
      setBusyOrderId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 w-full">
        <div className="h-28 rounded-[16px] border border-border bg-gray-50 animate-pulse" aria-busy="true" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-96 rounded-[16px] border border-border bg-gray-50 animate-pulse" aria-busy="true" />
          <div className="lg:col-span-7 h-96 rounded-[16px] border border-border bg-gray-50 animate-pulse" aria-busy="true" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-[16px] border border-border bg-surface px-6 py-12 text-center text-body-s text-text-muted">
        {error ?? "Delivery settings are unavailable."}
      </div>
    );
  }

  const missingStore = data.storeChecks.filter((c) => !c.ok);
  const missingSetup = data.setupChecks.filter((c) => !c.ok);
  const codeDirty = storeCodeDraft.trim() !== data.storeCode;

  const storeLat = data.registration.latitude ?? 12.9716;
  const storeLng = data.registration.longitude ?? 77.6412;
  const parsedDropLat = Number(dropLat);
  const parsedDropLng = Number(dropLng);
  const mapDropLat = Number.isFinite(parsedDropLat) && parsedDropLat !== 0 ? parsedDropLat : storeLat + 0.008;
  const mapDropLng = Number.isFinite(parsedDropLng) && parsedDropLng !== 0 ? parsedDropLng : storeLng + 0.008;

  return (
    <div className="flex flex-col gap-6 w-full">
      {error && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-[12px] bg-error-surface px-4 py-3 text-body-s text-error">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="cursor-pointer" aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {notice && (
        <div role="status" className="flex items-start justify-between gap-3 rounded-[12px] bg-success-surface px-4 py-3 text-body-s text-success">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer" aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 1. Hero status & master switch */}
      <section className="rounded-[16px] border border-border bg-surface p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "h-12 w-12 rounded-[14px] flex items-center justify-center shrink-0",
                data.live ? "bg-success-surface text-success" : data.enabled ? "bg-warning-surface text-warning" : "bg-gray-100 text-text-muted"
              )}
            >
              <Truck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-heading-s text-text">Shadowfax Hyperlocal</h3>
                <span
                  className={cn(
                    "inline-flex items-center h-5 px-2 rounded-full text-caption-bold uppercase tracking-wide",
                    data.environment === "production" ? "bg-success-surface text-success" : "bg-info-surface text-info"
                  )}
                >
                  {data.environment}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center h-5 px-2 rounded-full text-caption-bold",
                    data.live
                      ? "bg-success-surface text-success"
                      : data.enabled
                        ? "bg-warning-surface text-warning"
                        : "bg-gray-100 text-text-muted"
                  )}
                >
                  {data.live ? "Live" : data.enabled ? "Awaiting setup" : "Off"}
                </span>
              </div>
              <p className="text-body-s text-text-muted mt-1">
                {data.live
                  ? `Auto-dispatching Dedicated Store riders in ${data.registration.city} when delivery orders are accepted.`
                  : data.enabled
                    ? "Switched on for this store, but waiting on the readiness items below."
                    : "Off. Delivery orders from this store stay store-managed."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={verifyConnection}
              disabled={verifying}
              className="h-9 px-3 rounded-[10px] border border-border-input bg-surface text-caption-bold text-text hover:bg-gray-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Wifi className={cn("h-3.5 w-3.5", verifying && "animate-pulse")} />
              <span>{verifying ? "Checking..." : "Test API"}</span>
            </button>

            <Switch
              checked={data.enabled}
              onCheckedChange={() => void toggle()}
              disabled={isSaving || (!data.enabled && !data.canEnable)}
              aria-label="Enable Shadowfax Hyperlocal for this store"
            />
          </div>
        </div>

        {verifyResult && (
          <div
            className={cn(
              "rounded-[12px] px-4 py-2.5 text-caption flex items-center justify-between gap-2",
              verifyResult.ok ? "bg-success-surface text-success" : "bg-error-surface text-error"
            )}
          >
            <span className="font-medium">{verifyResult.message}</span>
            <button type="button" onClick={() => setVerifyResult(null)} className="cursor-pointer" aria-label="Close">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {missingStore.length > 0 && (
          <div className="rounded-[12px] border border-warning/40 bg-warning-surface px-4 py-3 flex flex-col gap-2">
            <p className="text-body-s font-bold text-text">Complete store profile before enabling</p>
            <CheckList checks={data.storeChecks} />
            <Link href={`/stores/${store.id}/edit`} className="text-caption-bold text-primary hover:underline self-start">
              Edit store details
            </Link>
          </div>
        )}
      </section>

      {/* 2. Store Code & Live Serviceability Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Store Code & Onboarding (5 cols) */}
        <section className="lg:col-span-5 h-full rounded-[16px] border border-border bg-surface p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-heading-s text-text">Dedicated Store Code</h3>
                {codeVerifyResult?.verified && (
                  <span className="inline-flex items-center gap-1 h-5 px-2 rounded-full bg-success-surface text-success text-caption-bold">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-caption text-text-muted mt-0.5">
                Shadowfax Hyperlocal hub mapping ({data.registration.city})
              </p>
            </div>
          </div>

          <form onSubmit={verifyAndSaveStoreCode} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-caption-bold text-text-muted uppercase tracking-wider">store_code</span>
              <input
                type="text"
                value={storeCodeDraft}
                onChange={(e) => {
                  setStoreCodeDraft(e.target.value);
                  setCodeVerifyResult(null);
                }}
                placeholder={data.defaultStoreCode}
                className="w-full h-10 px-3 rounded-[10px] border border-border-input bg-surface text-body-s font-mono font-semibold text-text focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={isVerifyingCode || storeCodeDraft.trim().length < 2}
                className="flex-1 h-9 px-3 rounded-[10px] bg-primary text-white text-caption-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <BadgeCheck className="h-4 w-4" />
                <span>{isVerifyingCode ? "Verifying..." : "Verify & Save"}</span>
              </button>
              {codeDirty && (
                <button
                  type="button"
                  onClick={saveStoreCodeOnly}
                  disabled={isVerifyingCode}
                  className="h-9 px-3 rounded-[10px] border border-border-input bg-surface text-caption-bold text-text hover:bg-gray-50 cursor-pointer disabled:opacity-40"
                >
                  Save only
                </button>
              )}
            </div>

            {storeCodeDraft.trim() !== data.defaultStoreCode && (
              <button
                type="button"
                onClick={() => {
                  setStoreCodeDraft(data.defaultStoreCode);
                  setCodeVerifyResult(null);
                }}
                className="text-caption text-primary hover:underline self-start cursor-pointer"
              >
                Use suggested code ({data.defaultStoreCode})
              </button>
            )}
          </form>

          {codeVerifyResult && (
            <div
              className={cn(
                "rounded-[12px] border px-3.5 py-2.5 text-caption flex items-start gap-2",
                codeVerifyResult.verified
                  ? "border-success/30 bg-success-surface/60 text-success"
                  : "border-error/30 bg-error-surface/60 text-error"
              )}
            >
              {codeVerifyResult.verified ? (
                <BadgeCheck className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{codeVerifyResult.message}</span>
            </div>
          )}

          {/* Store summary */}
          <div className="rounded-[12px] bg-gray-50 border border-border p-3.5 text-caption text-text-muted flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-text font-medium">
              <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate">{data.registration.addressLine1}</span>
            </div>
            <span>
              {data.registration.city}, {data.registration.state} {data.registration.pincode ?? ""}
            </span>
            <span>
              Pin: {storeLat.toFixed(4)}, {storeLng.toFixed(4)} · Phone: {data.registration.contactPhone ?? "—"}
            </span>
          </div>

          {/* How to get store_code guide */}
          <details className="group mt-auto rounded-[12px] border border-border bg-gray-50/70 overflow-hidden">
            <summary className="px-3.5 py-2.5 flex items-center justify-between cursor-pointer list-none text-caption-bold text-text">
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-primary" />
                How to get your store_code
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-text-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-3.5 pb-3.5 pt-1 border-t border-border/60 text-caption text-text-muted flex flex-col gap-2">
              <p>
                Shadowfax Hyperlocal <code className="font-mono text-text">store_code</code>s are assigned by Shadowfax
                onboarding (not self-serve):
              </p>
              <ol className="list-decimal pl-4 flex flex-col gap-1">
                <li>Copy this store&apos;s onboarding details below.</li>
                <li>
                  Email them to <code className="font-mono text-text">hello@shadowfax.in</code> (or your account
                  manager).
                </li>
                <li>Paste the assigned code above and click <strong>Verify &amp; Save</strong>.</li>
              </ol>
              <div className="pt-1">
                <CopyButton value={detailsForShadowfax(data, storeCodeDraft.trim() || data.storeCode)} label="Copy onboarding details" />
              </div>
            </div>
          </details>
        </section>

        {/* Live Serviceability Check + Interactive Map (7 cols) */}
        <section className="lg:col-span-7 h-full rounded-[16px] border border-border bg-surface p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-heading-s text-text">Live Serviceability &amp; Coverage Map</h3>
              <p className="text-caption text-text-muted mt-0.5">
                Click or drag the green drop pin on the map, then check Shadowfax rider availability, fee &amp; ETA.
              </p>
            </div>
            <Activity className="h-5 w-5 text-text-muted shrink-0" />
          </div>

          <HyperlocalServiceabilityMap
            storeName={data.registration.name}
            storeLat={storeLat}
            storeLng={storeLng}
            dropLat={mapDropLat}
            dropLng={mapDropLng}
            onDropChange={(lat, lng) => {
              setDropLat(String(lat));
              setDropLng(String(lng));
            }}
            serviceable={svcResult ? svcResult.serviceable : null}
            distanceKm={svcResult?.distanceKm ?? null}
          />

          <form onSubmit={checkServiceability} className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-caption text-text-muted">Drop Latitude</span>
                <input
                  type="text"
                  value={dropLat}
                  onChange={(e) => setDropLat(e.target.value)}
                  className="h-9 px-2.5 rounded-[8px] border border-border-input bg-surface text-caption font-mono text-text"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-caption text-text-muted">Drop Longitude</span>
                <input
                  type="text"
                  value={dropLng}
                  onChange={(e) => setDropLng(e.target.value)}
                  className="h-9 px-2.5 rounded-[8px] border border-border-input bg-surface text-caption font-mono text-text"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-caption text-text-muted">Order Value (₹)</span>
                <input
                  type="number"
                  min={1}
                  value={orderValue}
                  onChange={(e) => setOrderValue(e.target.value)}
                  className="h-9 px-2.5 rounded-[8px] border border-border-input bg-surface text-caption font-mono text-text"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={checkingSvc || missingSetup.length > 0}
              className="h-10 px-4 rounded-[10px] bg-primary text-white text-caption-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{checkingSvc ? "Checking Shadowfax..." : "Check Live Serviceability"}</span>
            </button>
          </form>

          {svcResult && (
            <div
              className={cn(
                "rounded-[12px] border p-4 flex flex-col gap-3 text-caption",
                svcResult.serviceable ? "border-success/30 bg-success-surface/50" : "border-error/30 bg-error-surface/50"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn("text-body-s font-bold", svcResult.serviceable ? "text-success" : "text-error")}>
                  {svcResult.serviceable ? "Serviceable" : "Not Serviceable"}
                </span>
                {svcResult.rainFlag && (
                  <span className="inline-flex items-center gap-1 text-warning font-semibold">
                    <CloudRain className="h-3.5 w-3.5" />
                    Rain mode{svcResult.surgeAmount ? ` (+₹${svcResult.surgeAmount})` : ""}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-text">
                <div>
                  <span className="text-text-muted block">Distance</span>
                  <span className="font-bold">{svcResult.distanceKm != null ? `${svcResult.distanceKm} km` : "—"}</span>
                </div>
                <div>
                  <span className="text-text-muted block">Delivery Fee</span>
                  <span className="font-bold">
                    {svcResult.deliveryCostRupees != null ? `₹${svcResult.deliveryCostRupees}` : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-text-muted block">Pickup ETA</span>
                  <span className="font-bold">
                    {svcResult.pickupEtaMinutes != null ? `${svcResult.pickupEtaMinutes}m` : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-text-muted block">Free Riders</span>
                  <span className="font-bold">{svcResult.availableRiders ?? "—"}</span>
                </div>
                <div>
                  <span className="text-text-muted block">Busy Riders</span>
                  <span className="font-bold">{svcResult.busyRiders ?? "—"}</span>
                </div>
              </div>

              {svcResult.message && <p className="text-text-muted">{svcResult.message}</p>}
            </div>
          )}
        </section>
      </div>

      {/* 3. Recent Hyperlocal bookings */}
      <section className="rounded-[16px] border border-border bg-surface overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3">
          <div>
            <h3 className="text-heading-s text-text">Recent Hyperlocal Bookings</h3>
            <p className="text-caption text-text-muted mt-0.5">Last 7 days · {data.recent.length} shipments</p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="h-8 px-3 rounded-[8px] border border-border-input bg-surface text-caption-bold text-text hover:bg-gray-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {data.recent.length === 0 ? (
          <p className="px-6 py-10 text-center text-body-s text-text-muted">
            No Hyperlocal bookings yet. Shipments appear here automatically once a delivery order is accepted.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {data.recent.map((s) => {
              const meta = STATUS[s.status] ?? { label: s.status, className: "bg-gray-100 text-text-muted" };
              const busy = busyOrderId === s.orderId;
              return (
                <li key={s.id} className="px-6 py-3.5 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/orders/${s.orderId}`}
                    className="text-body-s font-bold text-text hover:text-primary w-20 shrink-0"
                  >
                    {s.orderCode}
                  </Link>

                  <span className={cn("inline-flex items-center h-6 px-2.5 rounded-full text-caption-bold shrink-0", meta.className)}>
                    {meta.label}
                  </span>

                  <div className="flex-1 min-w-[180px] flex flex-col">
                    <span className="text-caption text-text truncate" title={s.problem ?? undefined}>
                      {s.problem ??
                        ([s.riderName, s.riderPhone, s.sfxOrderId ? `SFX #${s.sfxOrderId}` : null]
                          .filter(Boolean)
                          .join(" · ") ||
                          s.clientOrderId ||
                          "—")}
                    </span>
                    {s.etaMinutes != null && !s.problem && (
                      <span className="text-caption text-text-muted">ETA ~{s.etaMinutes} min</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {s.trackUrl && (
                      <a
                        href={s.trackUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="h-7 px-2.5 rounded-[8px] border border-border-input text-caption-bold text-text hover:bg-gray-50 inline-flex items-center gap-1"
                      >
                        <span>Track</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {SYNCABLE_STATUSES.has(s.status) && s.sfxOrderId && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRowAction(s.orderId, "sync")}
                        className="h-7 px-2.5 rounded-[8px] border border-border-input text-caption-bold text-text hover:bg-gray-50 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={cn("h-3 w-3", busy && "animate-spin")} />
                        <span>Sync</span>
                      </button>
                    )}
                    {REBOOKABLE_STATUSES.has(s.status) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRowAction(s.orderId, "rebook")}
                        className="h-7 px-2.5 rounded-[8px] bg-primary text-white text-caption-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Rebook</span>
                      </button>
                    )}
                    <span className="text-caption text-text-muted ml-1">
                      {new Date(s.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 4. Backend & Webhook setup */}
      <details className="group rounded-[16px] border border-border bg-surface overflow-hidden" open={missingSetup.length > 0}>
        <summary className="px-6 py-4 flex items-center justify-between cursor-pointer list-none">
          <div>
            <h3 className="text-heading-s text-text">Hyperlocal Account &amp; Webhook Setup</h3>
            <p className="text-caption text-text-muted mt-0.5">
              Shared across all city stores{missingSetup.length ? ` · ${missingSetup.length} backend item(s) pending` : " · ready"}
            </p>
          </div>
          <ChevronDown className="h-4 w-4 text-text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-6 pb-5 flex flex-col gap-4 border-t border-border pt-4">
          <CheckList checks={data.setupChecks} />
          <p className="text-caption text-text-muted">
            Share these callback URLs with Shadowfax (POST or PUT for status) using header{" "}
            <code className="font-mono text-text">{data.webhooks.headerName}</code> set to your backend&apos;s{" "}
            <code className="font-mono text-text">SHADOWFAX_WEBHOOK_SECRET</code>.
          </p>
          {[
            { label: "Status callback", value: data.webhooks.statusUrl },
            { label: "Location push (optional)", value: data.webhooks.locationUrl },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <span className="text-caption text-text-muted w-40 shrink-0">{item.label}</span>
              <code className="flex-1 min-w-0 truncate rounded-[8px] bg-gray-50 border border-border px-2.5 py-1.5 text-caption text-text">
                {item.value ?? "Set PUBLIC_API_BASE_URL on the backend"}
              </code>
              {item.value && <CopyButton value={item.value} />}
            </div>
          ))}
          {!data.webhooks.originFromConfig && data.webhooks.statusUrl && (
            <p className="text-caption text-warning">
              Set <code className="font-mono">PUBLIC_API_BASE_URL</code> on the backend so these show the public https origin.
            </p>
          )}
        </div>
      </details>
    </div>
  );
}
