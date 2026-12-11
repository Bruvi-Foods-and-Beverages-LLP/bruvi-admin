"use client";

import * as React from "react";
import { Info, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ModuleEmptyState } from "@/components/feedback/module-state";
import { cn } from "@/lib/utils/cn";
import {
  errorMessage,
  rupees,
  shortStore,
  useAssignRider,
  useRiderCandidates,
  type DeliveryItem,
} from "@/lib/delivery/fleet-api";

/** Extra pay offered when the chosen rider rides beyond the nearest-rider radius. */
const EXTRA_KM_PAY_PAISE = 4000;

interface AssignRiderDrawerProps {
  delivery: Pick<DeliveryItem, "id" | "ref" | "store" | "searchingMinutes" | "riskReason"> | null;
  onClose: () => void;
  onAssigned: (message: string) => void;
}

export function AssignRiderDrawer({ delivery, onClose, onAssigned }: AssignRiderDrawerProps) {
  const candidates = useRiderCandidates(delivery?.id ?? null);
  const assign = useAssignRider();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [notifyCustomer, setNotifyCustomer] = React.useState(true);
  const [extraKmPay, setExtraKmPay] = React.useState(false);

  const items = React.useMemo(() => candidates.data?.items ?? [], [candidates.data]);
  const available = items.filter((c) => !c.onBreak);

  React.useEffect(() => {
    if (!delivery) return;
    setSelectedId(null);
    setExtraKmPay(false);
    assign.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delivery?.id]);

  React.useEffect(() => {
    if (!selectedId && available.length > 0) setSelectedId(available[0].riderId);
  }, [available, selectedId]);

  if (!delivery) return null;

  const selected = items.find((c) => c.riderId === selectedId) ?? null;

  const submit = () => {
    if (!selected) return;
    assign.mutate(
      {
        deliveryId: delivery.id,
        riderId: selected.riderId,
        notifyCustomer,
        extraPayPaise: extraKmPay ? EXTRA_KM_PAY_PAISE : 0,
      },
      { onSuccess: () => onAssigned(`Assigned ${selected.name} to ${delivery.ref}`) },
    );
  };

  const searching =
    delivery.searchingMinutes !== null && delivery.searchingMinutes !== undefined
      ? `no rider for ${delivery.searchingMinutes} min`
      : delivery.riskReason;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-surface-inverse/45 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-rider-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[460px] flex-col justify-between bg-surface shadow-overlay"
      >
        <div className="min-h-0 overflow-y-auto">
          <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
            <div>
              <h2 id="assign-rider-title" className="text-heading-s text-text">
                Assign a rider to {delivery.ref}
              </h2>
              <p className="mt-1 text-body-s text-text-secondary">
                {[shortStore(delivery.store), searching].filter(Boolean).join(" · ")}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[12px] text-text-muted hover:bg-background-subtle hover:text-text"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 px-6 pt-2">
            <p className="text-label-semi text-text">Nearest riders</p>

            {candidates.isPending ? (
              <div className="space-y-2.5" role="status" aria-label="Loading riders">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[62px] animate-pulse rounded-[12px] bg-background-subtle" />
                ))}
              </div>
            ) : candidates.error ? (
              <p role="alert" className="text-caption text-error">
                {errorMessage(candidates.error)}
              </p>
            ) : items.length === 0 ? (
              <div className="rounded-[12px] border border-border">
                <ModuleEmptyState
                  compact
                  icon="users"
                  title="No riders on shift"
                  description="Nobody is on shift near this store. Start a rider's shift from the Riders tab, or wait for one to finish a drop."
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((cand) => {
                  const isSelected = cand.riderId === selectedId;
                  return (
                    <button
                      key={cand.riderId}
                      type="button"
                      disabled={cand.onBreak}
                      onClick={() => setSelectedId(cand.riderId)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                        isSelected ? "border-primary bg-surface-brand" : "border-border bg-surface hover:border-border-input",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-brand text-caption-bold text-primary">
                          {cand.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-label-semi text-text">{cand.name}</p>
                          <p className="truncate text-caption text-text-secondary">{cand.meta}</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-caption-bold text-text tnum">
                        {cand.onBreak
                          ? "on break"
                          : cand.distanceKm !== null
                            ? `${cand.distanceKm} km`
                            : cand.sameStore
                              ? "at store"
                              : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5">
                <Checkbox checked={notifyCustomer} onCheckedChange={(v) => setNotifyCustomer(Boolean(v))} />
                <span className="text-label-semi text-text">Tell the customer the new time</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5">
                <Checkbox checked={extraKmPay} onCheckedChange={(v) => setExtraKmPay(Boolean(v))} />
                <span className="text-label-semi text-text">
                  Add {rupees(EXTRA_KM_PAY_PAISE)} to {selected ? `${selected.name}’s` : "the rider’s"} pay for the extra km
                </span>
              </label>
            </div>

            {assign.error ? (
              <p role="alert" className="text-caption text-error">
                {errorMessage(assign.error)}
              </p>
            ) : (
              <div className="flex items-start gap-3 rounded-[12px] border border-info/20 bg-info-surface p-3.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
                <div>
                  <p className="text-label-semi text-text">Riders on shift, nearest first</p>
                  <p className="mt-0.5 text-caption text-text-secondary">
                    Riders already on a drop or on break can’t take this order. The assignment is logged to the order
                    timeline.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-border p-6">
          <Button type="button" variant="workspace" size="default" onClick={onClose} className="h-12">
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={submit}
            disabled={!selected || selected.onBreak || assign.isPending}
            className="h-12 gap-2"
          >
            <UserPlus className="h-4 w-4" />
            <span>{assign.isPending ? "Assigning…" : selected ? `Assign ${selected.name}` : "Assign rider"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
