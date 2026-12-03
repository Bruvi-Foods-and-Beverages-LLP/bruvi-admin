"use client";

import * as React from "react";
import { Bell, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { AnnouncementItem, ReaderState } from "@/lib/api/staff-announcements";

export interface AnnouncementReadersDrawerProps {
  announcement: AnnouncementItem | null;
  onClose: () => void;
  onRemind: (announcement: AnnouncementItem, count: number) => void;
}

const STATE_BADGE: Record<ReaderState, { label: string; className: string }> = {
  NOT_READ: { label: "Not read", className: "bg-warning-surface text-warning" },
  READ: { label: "Read", className: "bg-info-surface text-info" },
  GOT_IT: { label: "Got it", className: "bg-success-surface text-success" },
};

export function AnnouncementReadersDrawer({
  announcement,
  onClose,
  onRemind,
}: AnnouncementReadersDrawerProps) {
  const [filter, setFilter] = React.useState<ReaderState>("NOT_READ");

  React.useEffect(() => {
    if (announcement) setFilter("NOT_READ");
  }, [announcement]);

  if (!announcement) return null;

  const notReadCount = Math.max(0, announcement.deliveredCount - announcement.readCount);
  const people = announcement.readers?.people ?? [];
  const filteredPeople = people.filter((p) => {
    if (filter === "NOT_READ") return p.state === "NOT_READ";
    if (filter === "READ") return p.state === "READ" || p.state === "GOT_IT";
    return p.state === "GOT_IT";
  });

  const subtitle = [
    announcement.audienceStore === "All 12 stores" ? "All stores" : announcement.audienceStore,
    announcement.mustRead ? "must read" : null,
    announcement.sentLabel ? `sent ${announcement.sentLabel.toLowerCase()}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="readers-drawer-title"
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <h2
              id="readers-drawer-title"
              className="font-display text-[20px] font-extrabold leading-7 text-text"
            >
              {announcement.title}
            </h2>
            <p className="mt-0.5 text-[12px] text-text-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close readers drawer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* 3 Stat Boxes */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-[12px] border border-border p-3.5">
              <p className="text-[11px] font-semibold text-text-muted">Delivered</p>
              <p className="mt-1 font-display text-[22px] font-extrabold text-text tnum">
                {announcement.deliveredCount}
              </p>
            </div>
            <div className="rounded-[12px] border border-border p-3.5">
              <p className="text-[11px] font-semibold text-text-muted">Read</p>
              <p className="mt-1 font-display text-[22px] font-extrabold text-text tnum">
                {announcement.readCount}
              </p>
            </div>
            <div className="rounded-[12px] border border-border p-3.5">
              <p className="text-[11px] font-semibold text-text-muted">Got it</p>
              <p className="mt-1 font-display text-[22px] font-extrabold text-text tnum">
                {announcement.gotItCount}
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "NOT_READ" as const, label: `Not read · ${notReadCount}` },
                { key: "READ" as const, label: `Read · ${announcement.readCount}` },
                { key: "GOT_IT" as const, label: `Got it · ${announcement.gotItCount}` },
              ] as const
            ).map((pill) => {
              const active = filter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setFilter(pill.key)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer tnum",
                    active
                      ? "border-surface-inverse bg-surface-inverse text-white"
                      : "border-border-input bg-white text-text hover:bg-background-subtle",
                  )}
                >
                  {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>

          {/* Store Readers List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[15px] font-extrabold text-text">
                {announcement.readers?.storeName ?? announcement.audienceStore}
              </h3>
              {announcement.readers?.storeReadSummary && (
                <span className="text-[12px] text-text-muted tnum">
                  {announcement.readers.storeReadSummary}
                </span>
              )}
            </div>

            {filteredPeople.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-text-muted">
                No staff in this filter for {announcement.readers?.storeName ?? "this store"}.
              </p>
            ) : (
              <div className="divide-y divide-border border-t border-b border-border">
                {filteredPeople.map((person) => {
                  const badge = STATE_BADGE[person.state];
                  return (
                    <div
                      key={person.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-[13px] font-bold text-text">{person.name}</p>
                        <p className="text-[11px] text-text-muted">{person.meta}</p>
                      </div>
                      <Badge
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0",
                          badge.className,
                        )}
                      >
                        {badge.label}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}

            {announcement.readers && announcement.readers.otherNotReadCount > 0 && filter === "NOT_READ" && (
              <p className="text-[13px] font-bold text-primary pt-1">
                + {announcement.readers.otherNotReadCount} people at {announcement.readers.otherStoresCount} other stores
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
          <Button type="button" variant="workspace" onClick={onClose} className="flex-1 h-10">
            Close
          </Button>
          {notReadCount > 0 && (
            <Button
              type="button"
              variant="default"
              onClick={() => onRemind(announcement, notReadCount)}
              className="flex-1 h-10 gap-1.5"
            >
              <Bell className="h-4 w-4" />
              <span>Remind {notReadCount} people</span>
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
