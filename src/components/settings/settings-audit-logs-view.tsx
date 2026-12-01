"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, Check, Copy, Search, X } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

interface AuditFieldChange {
  field: string;
  before: string;
  after: string;
  changed?: boolean;
}

interface AuditEventRow {
  id: string;
  eventId: string;
  eventType: string;
  time: string;
  fullTime: string;
  actor: string;
  actorRole: string;
  action: string;
  detailTitle: string;
  target: string;
  targetHref?: string;
  store: string;
  ipDevice: string;
  reason: string;
  changes: AuditFieldChange[];
}

const AUDIT_EVENTS: AuditEventRow[] = [
  {
    id: "ae-1",
    eventId: "evt_01J9QK7M2B4R",
    eventType: "refund.approved",
    time: "9:40 am",
    fullTime: "9:40:12 AM",
    actor: "Meera K.",
    actorRole: "Store manager",
    action: "Approved refund",
    detailTitle: "Refund approved",
    target: "RF-30418 · order C-205",
    targetHref: "/orders",
    store: "Indiranagar · BLR-IND",
    ipDevice: "10.4.12.21 · POS-IND-01",
    reason: "Wrong milk · customer asked for oat",
    changes: [
      { field: "status", before: '"pending"', after: '"approved"', changed: true },
      { field: "approved_by", before: "null", after: '"meera.k"', changed: true },
      { field: "updated_at", before: "09:39:51", after: "09:40:12", changed: true },
      { field: "amount", before: "241.50", after: "241.50" },
      { field: "method", before: '"upi_source"', after: '"upi_source"' },
      { field: "approval_tier", before: '"store_manager"', after: '"store_manager"' },
    ],
  },
  {
    id: "ae-2",
    eventId: "evt_01J9QK6A9D10",
    eventType: "order.cancelled",
    time: "9:39 am",
    fullTime: "9:39:05 AM",
    actor: "Rohan M.",
    actorRole: "Cashier",
    action: "Cancelled order · refund issued",
    detailTitle: "Order cancelled",
    target: "C-204 · ₹195",
    targetHref: "/orders",
    store: "Koramangala · BLR-KOR",
    ipDevice: "10.4.18.11 · POS-KOR-02",
    reason: "Customer changed mind before brew",
    changes: [
      { field: "status", before: '"confirmed"', after: '"cancelled"', changed: true },
      { field: "refund_status", before: '"none"', after: '"issued"', changed: true },
    ],
  },
  {
    id: "ae-3",
    eventId: "evt_01J9QK4E3X88",
    eventType: "device.offline",
    time: "9:37 am",
    fullTime: "9:37:44 AM",
    actor: "System",
    actorRole: "Device monitor",
    action: "Marked KDS offline",
    detailTitle: "KDS marked offline",
    target: "KDS-BLR-02",
    store: "Koramangala · BLR-KOR",
    ipDevice: "Heartbeat monitor",
    reason: "No heartbeat received for 120 s",
    changes: [
      { field: "state", before: '"online"', after: '"offline"', changed: true },
    ],
  },
  {
    id: "ae-4",
    eventId: "evt_01J9QK1C7P22",
    eventType: "transfer.dispatched",
    time: "9:20 am",
    fullTime: "9:20:18 AM",
    actor: "Suresh P.",
    actorRole: "Warehouse",
    action: "Dispatched transfer → Indiranagar",
    detailTitle: "Transfer dispatched",
    target: "TO-2026-0891",
    store: "WH-BLR-01",
    ipDevice: "103.21.58.14 · WH-TERM-02",
    reason: "Morning cold-chain replenishment",
    changes: [
      { field: "status", before: '"packed"', after: '"in_transit"', changed: true },
    ],
  },
  {
    id: "ae-5",
    eventId: "evt_01J9QJ9T4M11",
    eventType: "inventory.auto_86",
    time: "9:12 am",
    fullTime: "9:12:00 AM",
    actor: "System",
    actorRole: "Inventory rule",
    action: "Auto-86 · stock hit 0",
    detailTitle: "Auto-86 triggered",
    target: "Vanilla syrup · Indiranagar",
    store: "Indiranagar · BLR-IND",
    ipDevice: "BOM ledger rule",
    reason: "On-hand quantity reached 0 ml",
    changes: [
      { field: "modifier_available", before: "true", after: "false", changed: true },
    ],
  },
  {
    id: "ae-6",
    eventId: "evt_01J9QH8B1V09",
    eventType: "channel.paused",
    time: "8:05 am",
    fullTime: "8:05:19 AM",
    actor: "Meera K.",
    actorRole: "Store manager",
    action: "Paused delivery channel",
    detailTitle: "Delivery channel paused",
    target: "Swiggy & Zomato",
    store: "Indiranagar · BLR-IND",
    ipDevice: "10.4.12.21 · POS-IND-01",
    reason: "Morning rush queue over 18 min",
    changes: [
      { field: "delivery_enabled", before: "true", after: "false", changed: true },
    ],
  },
  {
    id: "ae-7",
    eventId: "evt_01J9QH8A0R02",
    eventType: "equipment.reported",
    time: "8:05 am",
    fullTime: "8:05:02 AM",
    actor: "Arjun S.",
    actorRole: "Barista",
    action: "Reported equipment issue",
    detailTitle: "Equipment issue reported",
    target: "Grouphead 2 · Grinder",
    store: "Indiranagar · BLR-IND",
    ipDevice: "Staff App iOS",
    reason: "Pressure drop on shot pull",
    changes: [
      { field: "ticket_status", before: "null", after: '"open"', changed: true },
    ],
  },
  {
    id: "ae-8",
    eventId: "evt_01J9QH3K8L91",
    eventType: "catalog.override",
    time: "7:58 am",
    fullTime: "7:58:33 AM",
    actor: "Kavya R.",
    actorRole: "HQ Ops",
    action: "Set item unavailable (override)",
    detailTitle: "Store override updated",
    target: "Iced Matcha · Indiranagar",
    store: "Indiranagar · BLR-IND",
    ipDevice: "49.207.12.18 · HQ Admin",
    reason: "Uji matcha batch awaiting QC",
    changes: [
      { field: "available", before: "true", after: "false", changed: true },
    ],
  },
  {
    id: "ae-9",
    eventId: "evt_01J9QG9F2N44",
    eventType: "warehouse.grn_posted",
    time: "7:10 am",
    fullTime: "7:10:09 AM",
    actor: "Suresh P.",
    actorRole: "Warehouse",
    action: "Posted GRN · Oat milk 480",
    detailTitle: "GRN posted",
    target: "GRN-1093 · Oatside",
    store: "WH-BLR-01",
    ipDevice: "103.21.58.14 · WH-TERM-01",
    reason: "Cold-chain QC passed (4.2 °C)",
    changes: [
      { field: "grn_status", before: '"draft"', after: '"posted"', changed: true },
    ],
  },
];

/**
 * A157 Settings — Audit Logs (Figma node 474:260314)
 */
export function SettingsAuditLogsView() {
  const [query, setQuery] = React.useState("");
  const [selectedEvent, setSelectedEvent] = React.useState<AuditEventRow | null>(
    AUDIT_EVENTS[0]
  );
  const [copiedJson, setCopiedJson] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return AUDIT_EVENTS;
    return AUDIT_EVENTS.filter(
      (ev) =>
        ev.actor.toLowerCase().includes(q) ||
        ev.action.toLowerCase().includes(q) ||
        ev.target.toLowerCase().includes(q) ||
        ev.store.toLowerCase().includes(q)
    );
  }, [query]);

  const handleCopyJson = () => {
    if (!selectedEvent) return;
    navigator.clipboard
      ?.writeText(JSON.stringify(selectedEvent, null, 2))
      .catch(() => undefined);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  return (
    <SettingsShell
      active="audit-logs"
      overline="SETTINGS · SECURITY"
      title="Audit logs"
    >
      {/* Search + Date Bar */}
      <div className="flex flex-wrap items-center gap-2.5 mb-5">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search actor, order, transfer, SKU..."
            className="w-full h-9 rounded-[12px] border border-border-input bg-surface pl-9 pr-3 text-body-s text-text placeholder:text-gray-400 focus:outline-none focus:border-2 focus:border-primary"
          />
        </div>

        <div className="h-9 px-3.5 rounded-[12px] border border-border-input bg-surface inline-flex items-center gap-2 text-label text-text">
          <Calendar className="h-4 w-4 text-text-secondary" />
          <span>Today · 2 Oct</span>
        </div>
      </div>

      {/* Audit Events Table */}
      <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse">
            <thead>
              <tr className="h-9 border-b border-border bg-background-subtle/70 text-left">
                <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted w-24">
                  Time
                </th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                  Actor
                </th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                  Action
                </th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                  Target
                </th>
                <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                  Store
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((ev) => {
                const isSelected = selectedEvent?.id === ev.id;
                return (
                  <tr
                    key={ev.id}
                    onClick={() => setSelectedEvent(ev)}
                    className={cn(
                      "h-16 transition-colors cursor-pointer",
                      isSelected
                        ? "bg-surface-brand/55"
                        : "hover:bg-background-subtle/40"
                    )}
                  >
                    <td className="px-6 text-caption text-text-muted tnum">
                      {ev.time}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-col">
                        <span className="text-label text-text">{ev.actor}</span>
                        <span className="text-caption text-text-muted">
                          {ev.actorRole}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 text-body-s text-text">{ev.action}</td>
                    <td className="px-3 text-label text-text">{ev.target}</td>
                    <td className="px-6 text-body-s text-text-secondary">
                      {ev.store}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="border-t border-border px-6 py-3 text-caption text-text-muted tnum">
          1–{filtered.length} of 1,846 events today
        </div>
      </section>

      {/* Slide-over Audit Event Detail Drawer */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-text/30 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="audit-drawer-title"
        >
          <div className="w-full max-w-[460px] h-full bg-surface shadow-overlay border-l border-border flex flex-col">
            <div className="px-6 py-5 border-b border-border flex items-start justify-between gap-4">
              <div>
                <span className="text-overline text-text-muted tnum">
                  AUDIT EVENT · {selectedEvent.fullTime}
                </span>
                <h2 id="audit-drawer-title" className="text-heading-s text-text mt-1">
                  {selectedEvent.detailTitle}
                </h2>
                <p className="text-caption text-text-muted mt-0.5">
                  {selectedEvent.eventId} · {selectedEvent.eventType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close audit detail"
                className="h-8 w-8 rounded-[10px] flex items-center justify-center text-text-muted hover:text-text hover:bg-background-subtle cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-6">
              {/* Metadata Grid */}
              <dl className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-body-s text-text-muted">Actor</dt>
                  <dd className="text-label text-text text-right">
                    {selectedEvent.actor} · {selectedEvent.actorRole}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-body-s text-text-muted">Target</dt>
                  <dd className="text-label text-text text-right">
                    {selectedEvent.target}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-body-s text-text-muted">Store</dt>
                  <dd className="text-label text-text text-right">
                    {selectedEvent.store}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-body-s text-text-muted">IP / device</dt>
                  <dd className="text-label text-text text-right tnum">
                    {selectedEvent.ipDevice}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-body-s text-text-muted">Reason</dt>
                  <dd className="text-label text-text text-right">
                    {selectedEvent.reason}
                  </dd>
                </div>
              </dl>

              {/* Changes Diff Table */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-title text-text">Changes</h3>
                  <span className="text-caption text-text-muted tnum">
                    {selectedEvent.changes.filter((c) => c.changed).length} fields changed
                  </span>
                </div>

                <div className="rounded-[12px] border border-border overflow-hidden">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="h-8 bg-background-subtle border-b border-border text-left">
                        <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                          Field
                        </th>
                        <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                          Before
                        </th>
                        <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                          After
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {selectedEvent.changes.map((ch) => (
                        <tr key={ch.field} className="h-10">
                          <td className="px-3 text-caption text-text-secondary">
                            {ch.field}
                          </td>
                          <td className="px-3">
                            {ch.changed ? (
                              <span className="inline-flex rounded-[6px] bg-error-surface px-1.5 py-0.5 text-caption text-error tnum">
                                {ch.before}
                              </span>
                            ) : (
                              <span className="text-caption text-text tnum">
                                {ch.before}
                              </span>
                            )}
                          </td>
                          <td className="px-3">
                            {ch.changed ? (
                              <span className="inline-flex rounded-[6px] bg-success-surface px-1.5 py-0.5 text-caption text-success tnum">
                                {ch.after}
                              </span>
                            ) : (
                              <span className="text-caption text-text tnum">
                                {ch.after}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-surface grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="workspace"
                size="compact"
                onClick={handleCopyJson}
                className="gap-1.5"
              >
                {copiedJson ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedJson ? "Copied JSON" : "Copy event JSON"}</span>
              </Button>
              <Button variant="default" size="compact" asChild>
                <Link href={selectedEvent.targetHref || "/orders"}>
                  Open target
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </SettingsShell>
  );
}
