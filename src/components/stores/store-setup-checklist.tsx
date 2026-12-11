"use client";

import { Check, Info } from "lucide-react";

interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  actionText?: string;
  onAction?: () => void;
}

interface StoreSetupChecklistProps {
  city?: string;
  /** Short summary of the saved menu choice, or null when not set up yet */
  menuSummary: string | null;
  onSetupMenu: () => void;
  /** Short summary of the saved opening hours, or null when not set up yet */
  hoursSummary: string | null;
  onSetupHours: () => void;
  managerName?: string;
}

export function StoreSetupChecklist({
  city,
  menuSummary,
  onSetupMenu,
  hoursSummary,
  onSetupHours,
  managerName,
}: StoreSetupChecklistProps) {
  const items: ChecklistItem[] = [
    {
      id: "menu",
      title: "Menu",
      description: menuSummary ?? "Every catalogue category · Ready to customize",
      completed: menuSummary !== null,
      actionText: menuSummary !== null ? "Edit" : "Setup",
      onAction: onSetupMenu,
    },
    {
      id: "hours",
      title: "Hours",
      description: hoursSummary ?? "Not set · suggest 7:00 am – 11:00 pm",
      completed: hoursSummary !== null,
      actionText: hoursSummary !== null ? "Edit" : "Set",
      onAction: onSetupHours,
    },
    {
      id: "devices",
      title: "Devices",
      description: "Pair POS, KDS, kiosk and printers after the store is created",
      completed: false,
    },
    {
      id: "staff",
      title: "Staff",
      description: managerName ? `${managerName} (manager)` : "No manager assigned",
      completed: !!managerName,
    },
    {
      id: "payments",
      title: "Payments",
      description: "Razorpay sub-account · UPI terminal · not connected yet",
      completed: false,
    },
  ];

  const completedCount = items.filter((i) => i.completed).length;
  const progressPct = Math.round((completedCount / items.length) * 100);

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. Main Checklist Card (Figma 474:223170: 400w rounded-[16px], full-bleed row dividers) */}
      <div className="w-full rounded-[16px] border border-border bg-surface overflow-hidden flex flex-col">
        {/* Header (Figma 474:223171: padding 20px, gap 12px) */}
        <div className="p-5 flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-sans text-[18px] leading-[26px] font-extrabold text-text">
              Setup checklist
            </h2>
            <span className="text-caption text-text-secondary tnum shrink-0">
              {completedCount} of {items.length} ready
            </span>
          </div>

          {/* Progress Bar (Figma 474:223175: 8px height, 4px radius, bg-track + bg-success) */}
          <div className="h-2 w-full bg-track rounded-[4px] overflow-hidden">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-success transition-all duration-300"
            />
          </div>

          {/* Subtitle (Figma 474:223177) */}
          <p className="text-caption text-text-secondary">
            You can create the store now and finish these before launch.
          </p>
        </div>

        {/* Checklist Rows (Figma 474:223178: full-bleed top border, padding 13px 20px 12px 20px) */}
        <div className="flex flex-col">
          {items.map((item) => (
            <div
              key={item.id}
              className="border-t border-border px-5 pt-[13px] pb-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Completed 24px circle vs 24px unchecked ring */}
                {item.completed ? (
                  <div className="h-6 w-6 rounded-full bg-success text-white flex items-center justify-center shrink-0">
                    <Check className="h-4 w-4 stroke-[2.5]" />
                  </div>
                ) : (
                  <div className="h-6 w-6 rounded-full border-[1.5px] border-border-input shrink-0" />
                )}

                <div className="flex flex-col min-w-0">
                  <span className="text-body-s font-bold text-text truncate">
                    {item.title}
                  </span>
                  <span className="text-caption text-text-secondary">
                    {item.description}
                  </span>
                </div>
              </div>

              {item.actionText && (
                <button
                  type="button"
                  onClick={item.onAction}
                  className="text-label text-text-brand hover:underline shrink-0 cursor-pointer"
                >
                  {item.actionText}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 2. City Logistics Callout (rounded-[16px] bg-surface-brand) */}
      <div className="w-full rounded-[16px] bg-surface-brand border border-sky-300 p-4 flex items-start gap-3">
        <Info className="h-5 w-5 text-focus shrink-0 mt-0.5" />
        <p className="text-body-s text-primary leading-relaxed">
          {city
            ? `${city} is a designated regional zone. Stock will ship from the nearest fulfillment hub until a local distribution route is established.`
            : "Select or add a city to automatically assign the supply route and replenishment fulfillment hub."}
        </p>
      </div>
    </div>
  );
}
