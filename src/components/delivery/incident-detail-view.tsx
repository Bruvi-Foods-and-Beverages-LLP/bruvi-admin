"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Gift } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField, FormSelect } from "@/components/ui/form-field";
import { DeliveryModuleHeader } from "@/components/delivery/delivery-header-and-tabs";
import { useDeliveryIncidentsVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";

export function IncidentDetailView({ incidentId }: { incidentId: string }) {
  const router = useRouter();
  const { incidents, resolveIncident } = useDeliveryIncidentsVM();
  const incident =
    incidents.find((i) => i.id.toLowerCase() === incidentId.toLowerCase()) ??
    incidents[0];

  const [cause, setCause] = React.useState("Traffic on the route");
  const [fault, setFault] = React.useState("No one at fault");
  const [note, setNote] = React.useState(
    "Delivered 9:51. Customer kept the ₹60 credit. Route avoided the bridge for later drops.",
  );
  const [flagForCoaching, setFlagForCoaching] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Incidents", href: "/delivery/incidents" },
        ]}
        title={incident.id}
        badge={
          <span className="inline-flex items-center rounded-[12px] bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning">
            {incident.severity} ·{" "}
            {incident.status === "closed" ? "closed" : "open 12 min"}
          </span>
        }
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() =>
                showToast(
                  `Calling ${incident.customerName ?? "customer"} on ${incident.orderId}`,
                )
              }
              className="px-4"
            >
              Call customer
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => {
                resolveIncident(incident.id);
                router.push("/delivery/incidents");
              }}
              className="gap-2 px-4"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Resolve</span>
            </Button>
          </>
        }
      />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="cursor-pointer text-text-inverse-muted hover:text-text-inverse"
          >
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {/* 2-Column Body */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          {/* Timeline */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <h2 className="text-title text-text">
              {incident.title} · {incident.orderId}
            </h2>

            <div className="space-y-0">
              {[
                { num: 1, title: "Customer called the ops desk", sub: "9:34 am · “I was told 9:37”", status: "done" },
                { num: 2, title: "₹60 delivery credit offered", sub: "By Arjun S. · customer accepted at 9:39", status: "done" },
                { num: 3, title: "Rider stuck at Marathahalli bridge", sub: `${incident.rider.split("·")[0]?.trim() || "Anita D."} · ETA 9:49`, status: "active" },
                { num: 4, title: "Delivered", sub: "Close the incident after handover", status: "upcoming" },
              ].map((step, idx, arr) => (
                <div
                  key={step.num}
                  className="relative flex items-start gap-3.5 pb-5 last:pb-0"
                >
                  {idx < arr.length - 1 && (
                    <span
                      aria-hidden
                      className="absolute top-7 bottom-0 left-3.5 w-px bg-border"
                    />
                  )}
                  <span
                    className={cn(
                      "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-caption-bold tnum",
                      step.status === "done" && "bg-success text-text-inverse",
                      step.status === "active" &&
                        "bg-primary text-text-inverse",
                      step.status === "upcoming" &&
                        "border border-border bg-surface text-text-muted",
                    )}
                  >
                    {step.status === "done" ? (
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    ) : (
                      step.num
                    )}
                  </span>
                  <div>
                    <p className="text-label-semi text-text">{step.title}</p>
                    <p className="mt-0.5 text-caption text-text-secondary">
                      {step.sub}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Resolve Form */}
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <h2 className="text-title text-text">Resolve</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Cause">
                <FormSelect
                  className="h-12 px-4"
                  value={cause}
                  onChange={(e) => setCause(e.target.value)}
                >
                  <option value="Traffic on the route">
                    Traffic on the route
                  </option>
                  <option value="Store prep delay">Store prep delay</option>
                  <option value="Customer unreachable">
                    Customer unreachable
                  </option>
                  <option value="Spill / remake">Spill / remake</option>
                </FormSelect>
              </FormField>
              <FormField label="Fault">
                <FormSelect
                  className="h-12 px-4"
                  value={fault}
                  onChange={(e) => setFault(e.target.value)}
                >
                  <option value="No one at fault">No one at fault</option>
                  <option value="Rider delay">Rider delay</option>
                  <option value="Store delay">Store delay</option>
                  <option value="Customer">Customer</option>
                </FormSelect>
              </FormField>
            </div>

            <FormField label="Note">
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-[12px] border border-border-input bg-surface p-3.5 text-body-s text-text outline-none focus:border-2 focus:border-primary"
              />
            </FormField>

            <label className="inline-flex cursor-pointer items-center gap-2.5">
              <Checkbox
                checked={flagForCoaching}
                onCheckedChange={(v) => setFlagForCoaching(Boolean(v))}
              />
              <span className="text-label-semi text-text">
                Flag the rider for coaching
              </span>
            </label>
          </Card>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">Order {incident.orderId}</h2>
            <div className="space-y-2.5 text-body-s">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Store</span>
                <span className="text-label-semi text-text">
                  {incident.store}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Promised</span>
                <span className="text-label-semi text-text tnum">
                  {incident.promisedTime ?? "9:37 am"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Rider</span>
                <span className="text-label-semi text-text tnum">
                  {incident.rider}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Customer</span>
                <span className="text-label-semi text-warning tnum">
                  {incident.customerName ?? "Sana Q."} ·{" "}
                  {incident.customerMeta ?? "3rd late this month"}
                </span>
              </div>
            </div>
          </Card>

          <div className="flex items-start gap-3 rounded-[16px] border border-info/20 bg-info-surface p-4">
            <Gift className="mt-0.5 h-4 w-4 shrink-0 text-info" />
            <div>
              <p className="text-label-semi text-text">
                3 late deliveries in a month
              </p>
              <p className="mt-0.5 text-caption text-text-secondary">
                Sana gets a free delivery on her next order automatically.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
