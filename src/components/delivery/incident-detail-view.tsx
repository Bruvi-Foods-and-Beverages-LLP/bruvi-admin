"use client";

import * as React from "react";
import Link from "next/link";
import { Check, CheckCircle2, Gift } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField, FormSelect } from "@/components/ui/form-field";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader } from "@/components/delivery/delivery-header-and-tabs";
import { cn } from "@/lib/utils/cn";
import {
  clockIst,
  dateIst,
  errorMessage,
  isNotFound,
  isUuid,
  rupees,
  shortStore,
  useDeliveryIncident,
  useResolveIncident,
  type IncidentDetail,
} from "@/lib/delivery/fleet-api";

const CAUSES = [
  "Traffic on the route",
  "Store prep delay",
  "Spill / remake",
  "Customer unreachable",
  "Wrong address",
  "Rider app or phone issue",
  "Vehicle breakdown",
  "Other",
];
const FAULTS = ["No one at fault", "Rider delay", "Store delay", "Customer", "Partner"];

const SEVERITY_TONE = {
  HIGH: "bg-error-surface text-error",
  MEDIUM: "bg-warning-surface text-warning",
  LOW: "bg-info-surface text-info",
} as const;

const IMPACT_LABEL: Record<IncidentDetail["impactType"], string> = {
  GOODWILL: "Goodwill credit",
  COST: "Cost to BRUVI",
  REFUND: "Refund",
  NONE: "No money impact",
};

function openFor(minutes: number | null) {
  if (minutes === null) return "open";
  if (minutes < 60) return `open ${minutes} min`;
  const h = Math.floor(minutes / 60);
  return h < 24 ? `open ${h} h ${minutes % 60} min` : `open ${Math.floor(h / 24)} d`;
}

export function IncidentDetailView({ incidentId }: { incidentId: string }) {
  const valid = isUuid(incidentId);
  const query = useDeliveryIncident(incidentId, valid);
  const notFound = !valid || isNotFound(query.error);
  const inc = query.data;

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      {notFound || !inc ? (
        <>
          <DeliveryModuleHeader
            breadcrumb={[
              { label: "Delivery", href: "/delivery" },
              { label: "Incidents", href: "/delivery/incidents" },
            ]}
            title={notFound ? "Incident not found" : "Incident"}
          />
          {notFound ? (
            <Card className="rounded-[16px]">
              <ModuleEmptyState
                icon="alert"
                title="Incident not found"
                description="This incident doesn't exist or belongs to a store you don't manage."
                actionLabel="Back to incidents"
                actionHref="/delivery/incidents"
              />
            </Card>
          ) : (
            <ModuleQueryBody error={query.error} retry={() => query.refetch()} label="Loading incident…" />
          )}
        </>
      ) : (
        <IncidentBody inc={inc} />
      )}
    </div>
  );
}

function IncidentBody({ inc }: { inc: IncidentDetail }) {
  const resolve = useResolveIncident(inc.id);
  const open = inc.status === "OPEN";
  const [cause, setCause] = React.useState(inc.cause ?? CAUSES[0]);
  const [fault, setFault] = React.useState(inc.fault ?? FAULTS[0]);
  const [note, setNote] = React.useState(inc.resolutionNote ?? "");
  const [flag, setFlag] = React.useState(inc.flagRiderCoaching);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const submit = () =>
    resolve.mutate(
      { cause, fault, note: note.trim() || undefined, flagRiderCoaching: flag },
      { onSuccess: () => showToast(`${inc.code} resolved`), onError: (e) => showToast(errorMessage(e)) },
    );

  const delivered = inc.deliveryStatus === "DELIVERED";
  const steps = [
    ...inc.timeline.map((t) => ({ key: t.id, title: t.title, sub: [clockIst(t.at), t.by, t.detail].filter(Boolean).join(" · "), state: "done" as const })),
    ...(open
      ? [
          {
            key: "next",
            title: delivered ? "Delivered" : "Waiting for handover",
            sub: delivered ? "The order is delivered · resolve the incident below" : "Close the incident after handover",
            state: delivered ? ("active" as const) : ("upcoming" as const),
          },
        ]
      : []),
  ];
  const lastDone = steps.filter((s) => s.state === "done").length - 1;

  return (
    <>
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Incidents", href: "/delivery/incidents" },
        ]}
        title={inc.code}
        badge={
          <span
            className={cn(
              "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
              open ? SEVERITY_TONE[inc.severity] : "bg-success-surface text-success",
            )}
          >
            {inc.severity.charAt(0) + inc.severity.slice(1).toLowerCase()} · {open ? openFor(inc.openMinutes) : `resolved ${dateIst(inc.resolvedAt)}`}
          </span>
        }
        actions={
          <>
            {inc.deliveryId && (
              <Button asChild variant="workspace" size="compact" className="px-4">
                <Link href={`/delivery/orders/${inc.deliveryId}`}>Open delivery</Link>
              </Button>
            )}
            {open && (
              <Button type="button" variant="default" size="compact" onClick={submit} disabled={resolve.isPending} className="gap-2 px-4">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{resolve.isPending ? "Resolving…" : "Resolve"}</span>
              </Button>
            )}
          </>
        }
      />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer text-text-inverse-muted hover:text-text-inverse">
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">
                {inc.title}
                {inc.orderRef ? ` · ${inc.orderRef}` : ""}
              </h2>
              {inc.summary && <p className="mt-0.5 text-caption text-text-secondary">{inc.summary}</p>}
            </div>

            {steps.length === 0 ? (
              <ModuleEmptyState compact icon="time" title="No updates yet" description="Calls, credits and rider updates are logged here." />
            ) : (
              <div className="space-y-0">
                {steps.map((step, idx) => {
                  const state = open && step.state === "done" && idx === lastDone && steps.length === lastDone + 1 ? "active" : step.state;
                  return (
                    <div key={step.key} className="relative flex items-start gap-3.5 pb-5 last:pb-0">
                      {idx < steps.length - 1 && <span aria-hidden className="absolute top-7 bottom-0 left-3.5 w-px bg-border" />}
                      <span
                        className={cn(
                          "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-caption-bold tnum",
                          state === "done" && "bg-success text-text-inverse",
                          state === "active" && "bg-primary text-text-inverse",
                          state === "upcoming" && "border border-border bg-surface text-text-muted",
                        )}
                      >
                        {state === "done" ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : idx + 1}
                      </span>
                      <div>
                        <p className="text-label-semi text-text">{step.title}</p>
                        {step.sub && <p className="mt-0.5 text-caption text-text-secondary">{step.sub}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <h2 className="text-title text-text">{open ? "Resolve" : "Resolution"}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Cause">
                <FormSelect className="h-12 px-4" value={cause} disabled={!open} onChange={(e) => setCause(e.target.value)}>
                  {[...new Set([cause, ...CAUSES])].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
              <FormField label="Fault">
                <FormSelect className="h-12 px-4" value={fault} disabled={!open} onChange={(e) => setFault(e.target.value)}>
                  {FAULTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
            </div>

            <FormField label="Note">
              <textarea
                rows={3}
                value={note}
                disabled={!open}
                maxLength={1000}
                placeholder="What happened and what the customer was offered"
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-[12px] border border-border-input bg-surface p-3.5 text-body-s text-text outline-none focus:border-2 focus:border-primary disabled:bg-background-subtle"
              />
            </FormField>

            <label className={cn("inline-flex items-center gap-2.5", open ? "cursor-pointer" : "cursor-default")}>
              <Checkbox checked={flag} disabled={!open || !inc.riderId} onCheckedChange={(v) => setFlag(Boolean(v))} />
              <span className="text-label-semi text-text">Flag the rider for coaching</span>
            </label>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">{inc.orderRef ? `Order ${inc.orderRef}` : "Details"}</h2>
            <div className="space-y-2.5 text-body-s">
              {[
                ["Store", inc.store ? shortStore(inc.store) : "—"],
                ["Promised", inc.promisedAt ? clockIst(inc.promisedAt) : "—"],
                ["Rider", inc.riderName ?? "—"],
                ["Opened", `${dateIst(inc.openedAt)} · ${clockIst(inc.openedAt)}${inc.openedBy ? ` · ${inc.openedBy}` : ""}`],
                ["Impact", inc.impactPaise > 0 ? `${IMPACT_LABEL[inc.impactType]} · ${rupees(inc.impactPaise)}` : IMPACT_LABEL[inc.impactType]],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3">
                  <span className="text-text-secondary">{k}</span>
                  <span className="text-right text-label-semi text-text tnum">{v}</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3">
                <span className="text-text-secondary">Customer</span>
                <span className={cn("text-right text-label-semi tnum", (inc.customerLateThisMonth ?? 0) >= 3 ? "text-warning" : "text-text")}>
                  {[
                    inc.customerName ?? "—",
                    inc.customerLateThisMonth ? `${inc.customerLateThisMonth} late this month` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
            </div>
          </Card>

          {(inc.customerLateThisMonth ?? 0) >= 3 && (
            <div className="flex items-start gap-3 rounded-[16px] border border-info/20 bg-info-surface p-4">
              <Gift className="mt-0.5 h-4 w-4 shrink-0 text-info" />
              <div>
                <p className="text-label-semi text-text tnum">{inc.customerLateThisMonth} late deliveries in a month</p>
                <p className="mt-0.5 text-caption text-text-secondary">Consider a goodwill credit on the customer&apos;s next order.</p>
              </div>
            </div>
          )}

          {inc.actionTaken && (
            <Card className="flex flex-col gap-2 rounded-[16px] p-5">
              <p className="text-overline uppercase text-text-muted">ACTION TAKEN</p>
              <p className="text-body-s text-text">{inc.actionTaken}</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
