"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { useDeliveryIncidentsVM } from "@/hooks/use-delivery-viewmodel";
import { MOCK_LOW_RATINGS } from "@/lib/delivery/mock-data";
import { cn } from "@/lib/utils/cn";

export function RiderIncidentsView() {
  const router = useRouter();
  const { incidents } = useDeliveryIncidentsVM();
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const openIncidents = incidents.filter((i) => i.status === "open");
  const closedIncidents = incidents.filter((i) => i.status === "closed");

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        overline="BRUVI DELIVERY · INCIDENTS · FRI 2 OCT 9:41 AM"
        title="Rider incidents"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast("Exported rider incidents CSV")}
              className="px-4"
            >
              Export
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => router.push("/delivery/incidents/INC-0412")}
              className="px-4"
            >
              Log an incident
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="incidents" />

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

      {/* Open now header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-title text-text">Open now</h2>
          <span className="text-caption text-text-secondary tnum">
            {openIncidents.length} incidents · both opened in the last 15
            minutes · neither is a repeat
          </span>
        </div>
        <Link
          href="/delivery/failed"
          className="text-label-semi text-primary hover:underline"
        >
          Failed deliveries →
        </Link>
      </div>

      {/* Open Incidents Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {openIncidents.map((inc) => (
          <Card
            key={inc.id}
            className="flex flex-col justify-between gap-4 rounded-[16px] p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                      inc.severity === "High"
                        ? "bg-error-surface text-error"
                        : "bg-warning-surface text-warning",
                    )}
                  >
                    {inc.severity}
                  </span>
                  <span className="text-caption text-text-muted tnum">
                    {inc.id} · {inc.openedAgo}
                  </span>
                </div>
                <span className="text-caption text-text-muted">
                  {inc.openedBy}
                </span>
              </div>

              <h3 className="mt-3 text-heading-s text-text">{inc.title}</h3>
              <p className="mt-1.5 text-body-s text-text-secondary">
                {inc.summary}
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-3 border-y border-border py-3 text-caption">
                <div>
                  <p className="text-overline uppercase text-text-muted">ORDER</p>
                  <p className="mt-0.5 text-label-semi text-text tnum">
                    {inc.orderId}
                  </p>
                </div>
                <div>
                  <p className="text-overline uppercase text-text-muted">STORE</p>
                  <p className="mt-0.5 text-label-semi text-text">
                    {inc.store}
                  </p>
                </div>
                <div>
                  <p className="text-overline uppercase text-text-muted">RIDER</p>
                  <p className="mt-0.5 text-label-semi text-text tnum">
                    {inc.rider}
                  </p>
                </div>
                <div>
                  <p className="text-overline uppercase text-text-muted">
                    {inc.impactLabel}
                  </p>
                  <p className="mt-0.5 text-label-semi text-text tnum">
                    {inc.impactValue}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-overline uppercase text-text-muted">
                    ACTION TAKEN
                  </p>
                  <p className="mt-0.5 text-caption text-text-secondary">
                    {inc.actionTaken}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="workspace"
                    size="compact"
                    onClick={() => router.push(`/delivery/incidents/${inc.id}`)}
                  >
                    Open {inc.orderId}
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="compact"
                    onClick={() => router.push(`/delivery/incidents/${inc.id}`)}
                  >
                    {inc.primaryCta}
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Bottom 2-Column Section: Closed this week + Rated under 4 ★ */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="overflow-hidden rounded-[16px]">
          <div className="flex items-start justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-title text-text">Closed this week</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                {closedIncidents.length} most recent · median 3 h 20 m to close
              </p>
            </div>
            <Link
              href="/delivery/failed"
              className="text-label-semi text-primary hover:underline"
            >
              All incidents →
            </Link>
          </div>

          <div className="divide-y divide-border">
            {closedIncidents.map((inc) => (
              <div
                key={inc.id}
                onClick={() => router.push(`/delivery/incidents/${inc.id}`)}
                className="flex cursor-pointer items-center justify-between gap-4 px-5 py-3.5 hover:bg-background-subtle/40"
              >
                <div className="min-w-0">
                  <p className="text-label-semi text-text">{inc.title}</p>
                  <p className="mt-0.5 truncate text-caption text-text-secondary">
                    {inc.summary}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                      inc.severity === "High" &&
                        "bg-error-surface text-error",
                      inc.severity === "Medium" &&
                        "bg-warning-surface text-warning",
                      inc.severity === "Low" && "bg-info-surface text-info",
                    )}
                  >
                    {inc.severity}
                  </span>
                  <span className="w-20 text-right text-caption text-text-muted tnum">
                    {inc.openedAgo}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-3 rounded-[16px] p-5">
          <div>
            <h2 className="text-title text-text">Rated under 4 ★</h2>
            <p className="mt-0.5 text-caption text-text-secondary tnum">
              4 of 1,842 drops this week
            </p>
          </div>

          <div className="divide-y divide-border">
            {MOCK_LOW_RATINGS.map((lr) => (
              <div key={lr.id} className="flex items-start gap-3 py-3">
                <span className="inline-flex shrink-0 items-center rounded-[12px] bg-warning-surface px-2 py-0.5 text-caption-bold text-warning tnum">
                  {lr.stars}
                </span>
                <div>
                  <p className="text-label-semi text-text">{lr.quote}</p>
                  <p className="mt-0.5 text-caption text-text-muted tnum">
                    {lr.meta}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-caption text-text-secondary">
            No rider’s running average is below 4.4 ★, so none triggers a
            review. Three of the four sit in Whitefield and MG Road — the same
            two zones running slowest today.
          </p>

          <Link
            href="/delivery/riders"
            className="text-label-semi text-primary hover:underline"
          >
            Open rider ratings →
          </Link>
        </Card>
      </div>
    </div>
  );
}
