"use client";

import * as React from "react";
import { Bell, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import {
  StaffAnnouncementsApi,
  errorText,
  type AnnouncementReaders,
  type ReaderState,
} from "@/lib/api/staff-announcements";

/** Render with `key={announcementId}` so each announcement starts on its default store and "Not read". */
export interface AnnouncementReadersDrawerProps {
  /** Open for this announcement; null = closed. */
  announcementId: string | null;
  canEdit: boolean;
  /** Bumped when a live event arrives, to refetch. */
  refreshKey: number;
  onClose: () => void;
  onEdit: (announcementId: string) => void;
  /** Something changed (a reminder, a take-down): toast it and reload the list. */
  onChanged: (message: string) => void;
}

const STATE_BADGE: Record<ReaderState, { label: string; className: string }> = {
  NOT_READ: { label: "Not read", className: "bg-warning-surface text-warning" },
  READ: { label: "Read", className: "bg-info-surface text-info" },
  GOT_IT: { label: "Got it", className: "bg-success-surface text-success" },
};

export function AnnouncementReadersDrawer({
  announcementId,
  canEdit,
  refreshKey,
  onClose,
  onEdit,
  onChanged,
}: AnnouncementReadersDrawerProps) {
  const [filter, setFilter] = React.useState<ReaderState>("NOT_READ");
  const [storeId, setStoreId] = React.useState<string | null>(null);
  const [data, setData] = React.useState<AnnouncementReaders | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<"remind" | "takeDown" | null>(null);

  React.useEffect(() => {
    if (!announcementId) return;
    let cancelled = false;
    StaffAnnouncementsApi.readers(announcementId, storeId)
      .then((d) => {
        if (!cancelled) {
          setData(d);
          setError(null);
        }
      })
      .catch((err) => !cancelled && setError(errorText(err, "Couldn't load readers.")));
    return () => {
      cancelled = true;
    };
  }, [announcementId, storeId, refreshKey]);

  React.useEffect(() => {
    if (!announcementId) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [announcementId, onClose]);

  if (!announcementId) return null;

  const people = data?.people ?? [];
  const filteredPeople = people.filter((p) => {
    if (filter === "NOT_READ") return p.state === "NOT_READ";
    if (filter === "READ") return p.state === "READ" || p.state === "GOT_IT";
    return p.state === "GOT_IT";
  });

  const remind = async () => {
    if (!data) return;
    setBusy("remind");
    try {
      const r = await StaffAnnouncementsApi.remind(data.id);
      onChanged(r.reminded ? `Reminded ${r.reminded} ${r.reminded === 1 ? "person" : "people"} about "${data.title}"` : "Everyone has read it");
      setData(await StaffAnnouncementsApi.readers(data.id, storeId));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const takeDown = async () => {
    if (!data || !window.confirm(`Take "${data.title}" out of the staff app now?`)) return;
    setBusy("takeDown");
    try {
      await StaffAnnouncementsApi.takeDown(data.id);
      onChanged(`Took down "${data.title}"`);
      onClose();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const remindLabel = data?.remind.target === "NOT_GOT_IT" ? "people without “Got it”" : "people";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="readers-drawer-title"
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div className="min-w-0">
            <h2 id="readers-drawer-title" className="font-display text-[20px] font-extrabold leading-7 text-text">
              {data?.title ?? " "}
            </h2>
            <p className="mt-0.5 text-[12px] text-text-muted">{data?.subtitle ?? " "}</p>
            {data && data.status === "LIVE" && canEdit && (
              <div className="mt-2 flex gap-3 text-[12px] font-bold">
                <button type="button" className="text-primary hover:underline cursor-pointer" onClick={() => onEdit(data.id)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="text-error hover:underline cursor-pointer disabled:opacity-50"
                  disabled={busy !== null}
                  onClick={() => void takeDown()}
                >
                  {busy === "takeDown" ? "Taking down…" : "Take down"}
                </button>
              </div>
            )}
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
          {error && (
            <div className="rounded-[10px] bg-error-surface px-3 py-2 text-[12px] font-medium text-error">{error}</div>
          )}

          {!data ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-[12px]" />
              <Skeleton className="h-8 w-2/3 rounded-full" />
              <Skeleton className="h-40 w-full rounded-[12px]" />
            </div>
          ) : (
            <>
              {/* 3 Stat Boxes */}
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Delivered" value={data.deliveredCount} />
                <Stat label="Read" value={data.readCount} />
                <Stat label="Got it" value={data.gotItCount} muted={!data.mustRead} />
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "NOT_READ" as const, label: `Not read · ${data.notReadCount}` },
                    { key: "READ" as const, label: `Read · ${data.readCount}` },
                    { key: "GOT_IT" as const, label: `Got it · ${data.gotItCount}` },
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
              {data.store ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    {data.stores.length > 1 ? (
                      <select
                        value={data.store.id}
                        onChange={(e) => setStoreId(e.target.value)}
                        aria-label="Store"
                        className="font-display text-[15px] font-extrabold text-text bg-transparent outline-none cursor-pointer max-w-[260px] truncate"
                      >
                        {data.stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                            {s.notRead ? ` · ${s.notRead} not read` : ""}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <h3 className="font-display text-[15px] font-extrabold text-text">{data.store.name}</h3>
                    )}
                    <span className="text-[12px] text-text-muted tnum shrink-0">{data.store.readSummary}</span>
                  </div>

                  {filteredPeople.length === 0 ? (
                    <p className="py-6 text-center text-[13px] text-text-muted">
                      No one in this filter at {data.store.name}.
                    </p>
                  ) : (
                    <div className="divide-y divide-border border-t border-b border-border">
                      {filteredPeople.map((person) => {
                        const badge = STATE_BADGE[person.state];
                        return (
                          <div key={person.id} className="py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[13px] font-bold text-text">{person.name}</p>
                              <p className="text-[11px] text-text-muted">{person.meta}</p>
                            </div>
                            <Badge className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0", badge.className)}>
                              {badge.label}
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {data.otherNotReadCount > 0 && filter === "NOT_READ" && (
                    <p className="text-[13px] font-bold text-primary pt-1 tnum">
                      + {data.otherNotReadCount} {data.otherNotReadCount === 1 ? "person" : "people"} at{" "}
                      {data.otherStoresCount} other {data.otherStoresCount === 1 ? "store" : "stores"}
                    </p>
                  )}
                </div>
              ) : (
                <p className="py-6 text-center text-[13px] text-text-muted">
                  {data.status === "SCHEDULED" ? "It hasn't gone out yet." : "Nobody matched who it was for."}
                </p>
              )}

              {data.remind.label && <p className="text-[12px] text-text-muted">{data.remind.label}</p>}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
          <Button type="button" variant="workspace" onClick={onClose} className="flex-1 h-10">
            Close
          </Button>
          {data && data.status === "LIVE" && data.remind.count > 0 && (
            <Button
              type="button"
              variant="default"
              onClick={() => void remind()}
              disabled={!data.remind.allowed || busy !== null}
              title={
                data.remind.nextAllowedAt
                  ? `You can remind again after ${new Date(data.remind.nextAllowedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`
                  : `Push a reminder to ${data.remind.count} ${remindLabel}`
              }
              className="flex-1 h-10 gap-1.5"
            >
              <Bell className="h-4 w-4" />
              <span className="tnum">{busy === "remind" ? "Sending…" : `Remind ${data.remind.count} ${data.remind.count === 1 ? "person" : "people"}`}</span>
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}

function Stat({ label, value, muted }: { label: string; value: number; muted?: boolean }) {
  return (
    <div className="rounded-[12px] border border-border p-3.5">
      <p className="text-[11px] font-semibold text-text-muted">{label}</p>
      <p className={cn("mt-1 font-display text-[22px] font-extrabold tnum", muted ? "text-text-muted" : "text-text")}>{value}</p>
    </div>
  );
}
