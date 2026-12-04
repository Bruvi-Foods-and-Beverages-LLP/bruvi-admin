"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Loader2, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { useChecklistEvents } from "@/hooks/use-staff-events";
import {
  StaffChecklistsApi,
  type ChecklistKind,
  type ChecklistListItem,
  type ChecklistRole,
  type ChecklistsListResponse,
} from "@/lib/api/staff-checklists";
import { cn } from "@/lib/utils/cn";

const KIND_LABELS: Record<ChecklistKind, string> = {
  OPENING: "Opening",
  CLEANING: "Cleaning",
  CLOSING: "Closing",
  FOOD_SAFETY: "Food safety",
  CUSTOM: "Custom",
};

/** The directory's compact form of a long role name. */
const SHORT_ROLE_LABELS: Record<string, string> = { store_manager: "Store mgr" };

function formatRoles(roleIds: string[], roles: ChecklistRole[]): string {
  if (!roleIds || roleIds.length === 0) return "Not set";
  if (roleIds.length >= 4 && !roleIds.includes("store_manager")) return "Everyone on shift";
  return roleIds
    .map((r, idx) => {
      const lbl = SHORT_ROLE_LABELS[r] ?? roles.find((role) => role.id === r)?.label ?? r;
      return idx === 0 ? lbl : lbl.toLowerCase();
    })
    .join(", ");
}

function formatEdited(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function ChecklistsDirectoryView() {
  const router = useRouter();
  const [data, setData] = React.useState<ChecklistsListResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [showArchived, setShowArchived] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await StaffChecklistsApi.list(showArchived);
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load checklists.");
    } finally {
      setLoading(false);
    }
  }, [showArchived]);

  React.useEffect(() => {
    void load();
  }, [load]);

  // Live: ticks and submits on the staff app update "Today" and the KPIs without a reload.
  useChecklistEvents(
    React.useCallback(() => {
      StaffChecklistsApi.list(showArchived)
        .then(setData)
        .catch(() => {
          // keep what is shown; the next change tries again
        });
    }, [showArchived]),
  );

  const todayStr = new Date()
    .toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
    .toUpperCase();

  const kpis = data?.kpis;
  const totalStores = data?.totalStores ?? 0;

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      {/* Header matching A146 */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-sans text-[11px] leading-4 font-semibold tracking-[0.06em] uppercase text-text-muted">
            STAFF · ALL {totalStores} STORES · {todayStr}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
              Checklists
            </h1>
            {kpis && kpis.missedCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-error-surface px-3 py-1 text-[12px] font-bold text-error">
                {kpis.missedCount} missed today
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => router.push("/staff/checklists/report")}
            className="gap-1.5"
          >
            <Eye className="h-4 w-4 text-text-muted" />
            <span>Report</span>
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => setCreateOpen(true)}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>New checklist</span>
          </Button>
        </div>
      </div>

      <StaffTabBar active="checklists" />

      {errorMsg && (
        <div className="rounded-[12px] border border-error/30 bg-error-surface px-4 py-3 text-[13px] text-error flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button type="button" variant="workspace" size="sm" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      )}

      {/* KPI Strip (4 cards matching A146) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] leading-4 font-semibold text-text-muted">
            On time today
          </span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : `${kpis?.onTimePct ?? 100}%`}
          </span>
          <span className="font-sans text-[12px] leading-4 text-text-muted truncate">
            {kpis ? `${kpis.onTimeRuns} of ${kpis.totalRuns} runs so far` : "Loading…"}
          </span>
        </Card>

        <div className="rounded-[16px] border border-warning/20 bg-[#FEF5E7] p-5 flex flex-col justify-between gap-2">
          <span className="font-sans text-[12px] leading-4 font-semibold text-text-secondary">
            Late
          </span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : kpis?.lateCount ?? 0}
          </span>
          <span className="font-sans text-[12px] leading-4 text-text-secondary truncate">
            {kpis?.lateDetail ?? "No late runs today"}
          </span>
        </div>

        <div className="rounded-[16px] border border-error/20 bg-[#FDECEC] p-5 flex flex-col justify-between gap-2">
          <span className="font-sans text-[12px] leading-4 font-semibold text-text-secondary">
            Missed
          </span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : kpis?.missedCount ?? 0}
          </span>
          <span className="font-sans text-[12px] leading-4 text-text-secondary truncate">
            {kpis?.missedDetail ?? "All runs on track"}
          </span>
        </div>

        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] leading-4 font-semibold text-text-muted">
            Failed readings
          </span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : kpis?.failedReadingsCount ?? 0}
          </span>
          <span className="font-sans text-[12px] leading-4 text-text-muted truncate">
            {kpis?.failedReadingsDetail ?? "All readings within range"}
          </span>
        </Card>
      </div>

      {/* Checklist templates table */}
      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[17px] font-extrabold text-text">
              {showArchived ? "Archived checklists" : "Checklist templates"}
            </h2>
            <p className="text-[12px] text-text-muted mt-0.5">
              What store teams see under Today&apos;s tasks in the staff app
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className="text-[13px] font-bold text-text hover:text-primary cursor-pointer"
          >
            {showArchived
              ? "Back to templates"
              : `Archived · ${data?.archivedCount ?? 0}`}
          </button>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">Checklist</th>
                <th className="py-3 px-3 text-right">Items</th>
                <th className="py-3 px-4">Stores · Who</th>
                <th className="py-3 px-3">When</th>
                <th className="py-3 px-3">Today</th>
                <th className="py-3 pl-3 pr-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="py-3.5 px-6">
                      <Skeleton className="h-10 w-full rounded-[8px]" />
                    </td>
                  </tr>
                ))
              ) : (data?.checklists ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[13px] text-text-muted">
                    {showArchived
                      ? "No archived checklists."
                      : "No checklist templates yet. Click + New checklist to create one."}
                  </td>
                </tr>
              ) : (
                (data?.checklists ?? []).map((item: ChecklistListItem) => {
                  const isLive = item.status === "LIVE";
                  const subtitleParts = [
                    KIND_LABELS[item.kind],
                    item.status === "DRAFT"
                      ? `draft v${item.draftVersion}`
                      : `v${item.liveVersion}`,
                    item.isLocked
                      ? "locked"
                      : item.kind === "OPENING" && item.editedAt
                        ? `edited ${formatEdited(item.editedAt)}`
                        : null,
                  ].filter(Boolean);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => router.push(`/staff/checklists/${item.id}`)}
                      className="bg-white hover:bg-background-subtle transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <div className="flex flex-col">
                          <span className="font-sans text-[13px] font-bold text-text">
                            {item.title}
                          </span>
                          <span className="font-sans text-[11px] text-text-muted">
                            {subtitleParts.join(" · ")}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-sans text-[13px] font-bold text-text tnum">
                        {item.itemCount}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-sans text-[13px] font-semibold text-text">
                            {item.status === "DRAFT" && item.roleIds.length === 0
                              ? "—"
                              : item.storeScope === "ALL"
                                ? `All ${item.storesCount}`
                                : `${item.storesCount} stores`}
                          </span>
                          <span className="font-sans text-[11px] text-text-muted">
                            {formatRoles(item.roleIds, data?.roles ?? [])}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        {item.whenLabel ? (
                          <div className="flex flex-col">
                            <span className="font-sans text-[13px] font-semibold text-text">
                              {item.whenLabel}
                            </span>
                            {item.dueLabel && (
                              <span className="font-sans text-[11px] text-text-muted">
                                {item.dueLabel}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[13px] text-text-muted">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary tnum">
                        {item.todayLabel}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <Badge
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0",
                            isLive
                              ? "bg-success-surface text-success"
                              : "bg-gray-100 text-text-secondary",
                          )}
                        >
                          {isLive ? "Live" : item.status === "DRAFT" ? "Draft" : "Archived"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <CreateChecklistDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => {
          setCreateOpen(false);
          router.push(`/staff/checklists/${id}`);
        }}
      />
    </div>
  );
}

function CreateChecklistDrawer({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const [title, setTitle] = React.useState("");
  const [kind, setKind] = React.useState<ChecklistKind>("CUSTOM");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError("Enter a checklist name.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await StaffChecklistsApi.create({ title: title.trim(), kind });
      setTitle("");
      onCreated(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create checklist.");
      setBusy(false);
    }
  };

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
        className="relative z-10 flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <h2 className="font-display text-[20px] font-extrabold text-text">New checklist</h2>
            <p className="mt-0.5 text-[13px] text-text-muted">
              Create a template and add items for store teams
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-1 flex-col justify-between">
          <div className="px-6 py-5 space-y-5">
            {error && (
              <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Checklist name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Afternoon restock"
                autoFocus
                className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[12px] font-bold text-text">Kind</label>
              <div className="flex flex-wrap gap-2">
                {(["OPENING", "CLEANING", "CLOSING", "FOOD_SAFETY", "CUSTOM"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={cn(
                      "h-8 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer",
                      kind === k
                        ? "border-surface-inverse bg-surface-inverse text-white"
                        : "border-border-input bg-white text-text hover:bg-background-subtle",
                    )}
                  >
                    {KIND_LABELS[k]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-border px-6 py-4">
            <Button type="button" variant="workspace" onClick={onClose} className="flex-1 h-10">
              Cancel
            </Button>
            <Button type="submit" variant="default" disabled={busy} className="flex-1 h-10 gap-2">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Create checklist</span>
            </Button>
          </div>
        </form>
      </aside>
    </div>
  );
}
