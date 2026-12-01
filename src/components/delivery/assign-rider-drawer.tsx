"use client";

import * as React from "react";
import { Info, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils/cn";
import type { DeliveryOrder } from "@/types/delivery";

interface RiderCandidate {
  id: string;
  initials: string;
  name: string;
  meta: string;
  etaText: string;
  isPartner?: boolean;
}

const CANDIDATES: RiderCandidate[] = [
  {
    id: "kiran",
    initials: "KB",
    name: "Kiran B.",
    meta: "MG Road pool · back from a drop, 0.9 km away",
    etaText: "at store 4 min",
  },
  {
    id: "naveen",
    initials: "ND",
    name: "Naveen D.",
    meta: "HSR pool · finishing A-038 · 2.3 km",
    etaText: "at store 11 min",
  },
  {
    id: "partner",
    initials: "Pp",
    name: "Partner pickup",
    meta: "Hand A-029 to a partner rider · ₹62",
    etaText: "at store 7 min",
    isPartner: true,
  },
];

interface AssignRiderDrawerProps {
  order: DeliveryOrder | null;
  onClose: () => void;
  onAssign: (orderId: string, riderName: string) => void;
}

export function AssignRiderDrawer({
  order,
  onClose,
  onAssign,
}: AssignRiderDrawerProps) {
  const [selectedId, setSelectedId] = React.useState("kiran");
  const [notifyCustomer, setNotifyCustomer] = React.useState(true);
  const [extraKmPay, setExtraKmPay] = React.useState(true);

  if (!order) return null;

  const selected =
    CANDIDATES.find((c) => c.id === selectedId) ?? CANDIDATES[0];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-surface-inverse/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-rider-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[460px] flex-col justify-between bg-surface shadow-overlay"
      >
        <div>
          <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
            <div>
              <h2 id="assign-rider-title" className="text-heading-s text-text">
                Assign a rider to {order.id}
              </h2>
              <p className="mt-1 text-body-s text-text-secondary">
                {order.store} · remade after a spill · no rider for 3 min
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

            <div className="space-y-2.5">
              {CANDIDATES.map((cand) => {
                const isSelected = cand.id === selectedId;
                return (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => setSelectedId(cand.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border p-3.5 text-left transition-colors",
                      isSelected
                        ? "border-primary bg-surface-brand"
                        : "border-border bg-surface hover:border-border-input",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-brand text-caption-bold text-primary">
                        {cand.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-label-semi text-text">{cand.name}</p>
                        <p className="truncate text-caption text-text-secondary">
                          {cand.meta}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-caption-bold text-text tnum">
                      {cand.etaText}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5">
                <Checkbox
                  checked={notifyCustomer}
                  onCheckedChange={(v) => setNotifyCustomer(Boolean(v))}
                />
                <span className="text-label-semi text-text">
                  Tell the customer the new time · about 10:12 am
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5">
                <Checkbox
                  checked={extraKmPay}
                  onCheckedChange={(v) => setExtraKmPay(Boolean(v))}
                />
                <span className="text-label-semi text-text">
                  Add ₹40 to {selected.name}’s pay for the extra km
                </span>
              </label>
            </div>

            <div className="flex items-start gap-3 rounded-[12px] border border-info/20 bg-info-surface p-3.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
              <div>
                <p className="text-label-semi text-text">
                  Auto-assign widened to 2.5 km at minute 3
                </p>
                <p className="mt-0.5 text-caption text-text-secondary">
                  Nobody accepted; this is why it came to the ops desk.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-border p-6">
          <Button
            type="button"
            variant="workspace"
            size="default"
            onClick={onClose}
            className="h-12"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={() => onAssign(order.id, selected.name)}
            className="h-12 gap-2"
          >
            <UserPlus className="h-4 w-4" />
            <span>Assign {selected.name}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
