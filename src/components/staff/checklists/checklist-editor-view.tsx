"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Camera,
  Eye,
  GripVertical,
  History,
  Info,
  Loader2,
  Pencil,
  Plus,
  Send,
  Thermometer,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { AddChecklistItemDrawer } from "@/components/staff/checklists/add-checklist-item-drawer";
import { ChecklistTodayCard } from "@/components/staff/checklists/checklist-today-card";
import {
  StaffChecklistsApi,
  type ChecklistDetailResponse,
  type ChecklistItem,
  type ChecklistItemType,
} from "@/lib/api/staff-checklists";
import { cn } from "@/lib/utils/cn";

const TYPE_LABELS: Record<ChecklistItemType, string> = {
  TICK: "Tick",
  NUMBER: "Number",
  CHOICE: "Choice",
  PHOTO: "Photo",
  TIME: "Time",
  SIGN_OFF: "Sign-off",
};

const KIND_LABELS: Record<string, string> = {
  OPENING: "Opening",
  CLEANING: "Cleaning",
  CLOSING: "Closing",
  FOOD_SAFETY: "Food safety",
  CUSTOM: "Custom",
};

export function ChecklistEditorView({ checklistId }: { checklistId: string }) {
  const router = useRouter();
  const [data, setData] = React.useState<ChecklistDetailResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [publishing, setPublishing] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [versionsOpen, setVersionsOpen] = React.useState(false);
  const [drawerState, setDrawerState] = React.useState<{
    sectionId: string;
    sectionTitle: string;
    item?: ChecklistItem | null;
  } | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const load = React.useCallback(async () => {
    try {
      const res = await StaffChecklistsApi.getDetail(checklistId);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [checklistId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleToggleSetting = async (
    field: "storeChangesAllowed" | "prepEarlyAllowed",
    value: boolean,
  ) => {
    if (!data) return;
    try {
      const updated = await StaffChecklistsApi.update(checklistId, { [field]: value });
      setData(updated);
      showToast("Settings saved");
    } catch {
      showToast("Could not save setting");
    }
  };

  const handlePublish = async () => {
    if (!data || publishing) return;
    setPublishing(true);
    try {
      const updated = await StaffChecklistsApi.publish(checklistId);
      setData(updated);
      showToast(`Published v${updated.template.liveVersion}`);
    } catch {
      showToast("Could not publish checklist");
    } finally {
      setPublishing(false);
    }
  };

  const handleAddSection = async () => {
    const title = window.prompt("Section title (e.g. Bar setup, Food safety):");
    if (!title || title.trim().length < 2) return;
    try {
      await StaffChecklistsApi.createSection(checklistId, title.trim());
      await load();
      showToast(`Added section "${title.trim()}"`);
    } catch {
      showToast("Could not add section");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
        <Skeleton className="h-16 w-full rounded-[16px]" />
        <Skeleton className="h-96 w-full rounded-[16px]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-[640px] rounded-[16px] border border-border bg-white p-6">
        <p className="text-[14px] font-bold text-text">Checklist not found</p>
        <Link href="/staff/checklists" className="mt-2 inline-block text-[13px] text-primary hover:underline">
          Back to checklists
        </Link>
      </div>
    );
  }

  const { template, sections, totalStores, roles } = data;
  const roleLabel = (id: string) => roles.find((r) => r.id === id)?.label ?? id;
  const storesLabel =
    template.storeScope === "ALL"
      ? `All ${totalStores} stores`
      : `${template.storeIds.length} selected stores`;
  const rolesLabel = template.roleIds.map((r) => roleLabel(r)).join(", ");

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      {/* Header matching A146.1 */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-text-muted">
            <Link href="/staff" className="hover:text-text">
              Staff
            </Link>
            <span>/</span>
            <Link href="/staff/checklists" className="hover:text-text">
              Checklists
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
              {template.title} checklist
            </h1>
            {template.status === "LIVE" && (
              <span className="inline-flex items-center rounded-full bg-success-surface px-2.5 py-0.5 text-[11px] font-bold text-success">
                Live · v{template.liveVersion}
              </span>
            )}
            {template.hasUnpublishedChanges && (
              <span className="inline-flex items-center rounded-full bg-warning-surface px-2.5 py-0.5 text-[11px] font-bold text-warning">
                Draft v{template.draftVersion} · {template.changesCount} changes
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => setVersionsOpen(true)}
            className="gap-1.5"
          >
            <History className="h-4 w-4 text-text-muted" />
            <span>Versions</span>
          </Button>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => setPreviewOpen(true)}
            className="gap-1.5"
          >
            <Eye className="h-4 w-4 text-text-muted" />
            <span>Preview in app</span>
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => void handlePublish()}
            disabled={publishing}
            className="gap-1.5"
          >
            {publishing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>Publish v{template.draftVersion}</span>
          </Button>
        </div>
      </div>

      <StaffTabBar active="checklists" />

      {toast && (
        <div className="rounded-[12px] bg-gray-900 text-white px-4 py-2.5 text-[13px] font-medium flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2-Column Layout matching A146.1 */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: Sections & Items */}
        <div className="space-y-4">
          {sections.map((section) => {
            const newInSection = section.items.filter((i) => i.badgeState === "NEW").length;
            return (
              <Card
                key={section.id}
                className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-extrabold text-text">
                      {section.title}
                    </h2>
                    <p className="text-[12px] text-text-muted">
                      {section.items.length} {section.items.length === 1 ? "item" : "items"}
                      {newInSection > 0 ? ` · ${newInSection} new in draft` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDrawerState({ sectionId: section.id, sectionTitle: section.title })
                    }
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-text hover:text-primary cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add item</span>
                  </button>
                </div>

                {section.items.length === 0 ? (
                  <div className="px-6 py-8 text-center text-[13px] text-text-muted">
                    No items in this section yet.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {section.items.map((item) => {
                      const failSummary: string[] = [];
                      if (item.failActions?.recheckMinutes) failSummary.push("recheck");
                      if (item.failActions?.tellManager) failSummary.push("tell manager");
                      if (item.failActions?.raiseIssue) failSummary.push("raise issue");

                      return (
                        <div
                          key={item.id}
                          className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-background-subtle/50 transition-colors"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <GripVertical className="mt-1 h-4 w-4 shrink-0 text-gray-300" />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[13px] font-bold text-text">
                                  {item.label}
                                </span>
                                {item.badgeState === "NEW" && (
                                  <Badge className="rounded-full bg-info-surface text-info border-0 px-2 py-0 text-[10px] font-bold">
                                    New
                                  </Badge>
                                )}
                                {item.badgeState === "CHANGED" && (
                                  <Badge className="rounded-full bg-warning-surface text-warning border-0 px-2 py-0 text-[10px] font-bold">
                                    Changed
                                  </Badge>
                                )}
                              </div>
                              {item.helpText && (
                                <p className="text-[12px] text-text-muted mt-0.5 truncate">
                                  {item.helpText}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            {failSummary.length > 0 && (
                              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-text-muted">
                                <Thermometer className="h-3.5 w-3.5" />
                                <span>On fail: {failSummary.join(", ")}</span>
                              </span>
                            )}
                            {item.photoRequired && (
                              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-text-muted">
                                <Camera className="h-3.5 w-3.5" />
                                <span>Photo</span>
                              </span>
                            )}
                            {item.restrictedRoleIds.length > 0 && (
                              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-text-muted">
                                <Users className="h-3.5 w-3.5" />
                                <span>
                                  {item.restrictedRoleIds
                                    .map((r) => roleLabel(r))
                                    .join(", ")}
                                </span>
                              </span>
                            )}
                            <span className="inline-flex h-6 items-center rounded-full bg-background-subtle px-2.5 text-[11px] font-bold text-text-secondary">
                              {TYPE_LABELS[item.itemType] ?? item.itemType}
                            </span>
                            <button
                              type="button"
                              aria-label={`Edit ${item.label}`}
                              onClick={() =>
                                setDrawerState({
                                  sectionId: section.id,
                                  sectionTitle: section.title,
                                  item,
                                })
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-[8px] text-text-muted hover:bg-gray-100 hover:text-text cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}

          <button
            type="button"
            onClick={() => void handleAddSection()}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:underline cursor-pointer px-1"
          >
            <Plus className="h-4 w-4" />
            <span>Add section</span>
          </button>
        </div>

        {/* Right: today at each store, Settings, Schedule */}
        <div className="space-y-4">
          <ChecklistTodayCard checklistId={checklistId} initial={data.today} />
          <Card className="rounded-[16px] border border-border bg-white p-5 space-y-4">
            <h3 className="font-display text-[17px] font-extrabold text-text">Settings</h3>
            <div className="space-y-3.5 divide-y divide-border">
              <div className="pt-1">
                <p className="text-[13px] font-bold text-text">Kind</p>
                <p className="text-[12px] text-text-muted">
                  {KIND_LABELS[template.kind] ?? template.kind}
                </p>
              </div>
              <div className="pt-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-text">Store changes</p>
                  <p className="text-[11px] text-text-muted">
                    Store managers can add items and move times
                  </p>
                </div>
                <Switch
                  checked={template.storeChangesAllowed}
                  onCheckedChange={(v) => void handleToggleSetting("storeChangesAllowed", v)}
                />
              </div>
              <div className="pt-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-text">Prep early</p>
                  <p className="text-[11px] text-text-muted">
                    Items can be ticked before it opens
                  </p>
                </div>
                <Switch
                  checked={template.prepEarlyAllowed}
                  onCheckedChange={(v) => void handleToggleSetting("prepEarlyAllowed", v)}
                />
              </div>
            </div>
          </Card>

          <Card className="rounded-[16px] border border-border bg-white p-5 space-y-4">
            <h3 className="font-display text-[17px] font-extrabold text-text">Schedule</h3>
            <div className="space-y-3 divide-y divide-border text-[12px]">
              <div>
                <p className="text-[13px] font-bold text-text">{storesLabel}</p>
                <p className="text-text-muted">{rolesLabel || "No roles selected"}</p>
              </div>
              <div className="pt-3">
                <p className="text-[13px] font-bold text-text">
                  Opens {template.whenLabel.toLowerCase()}
                </p>
                <p className="text-text-muted">
                  {template.scheduleMode === "FIXED_TIMES" && template.fixedOpenTime
                    ? `Fixed at ${template.fixedOpenTime}`
                    : "Moves with each store's opening time"}
                </p>
              </div>
              <div className="pt-3">
                <p className="text-[13px] font-bold text-text">{template.dueLabel}</p>
                <p className="text-text-muted">Late after {template.lateAfterMin} min</p>
              </div>
            </div>
            <Button
              type="button"
              variant="workspace"
              onClick={() => router.push(`/staff/checklists/${checklistId}/schedule`)}
              className="w-full h-10 gap-2"
            >
              <Calendar className="h-4 w-4 text-text-muted" />
              <span>Edit schedule</span>
            </Button>
          </Card>

          <div className="flex items-start gap-3 rounded-[16px] border border-info/20 bg-info-surface p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
            <div>
              <p className="text-[13px] font-bold text-text">
                Publishing v{template.draftVersion} changes tomorrow&apos;s runs
              </p>
              <p className="mt-0.5 text-[12px] text-text-secondary">
                Runs already open today keep v{template.liveVersion}.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* A146.2 Add/Edit Checklist Item Drawer */}
      {drawerState && (
        <AddChecklistItemDrawer
          open
          templateId={checklistId}
          templateTitle={template.title}
          draftVersion={template.draftVersion}
          sectionId={drawerState.sectionId}
          sectionTitle={drawerState.sectionTitle}
          roles={roles}
          editingItem={drawerState.item}
          onClose={() => setDrawerState(null)}
          onSaved={() => {
            setDrawerState(null);
            void load();
            showToast(drawerState.item ? "Item updated" : "Item added to draft");
          }}
        />
      )}

      {/* Preview in app modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2340]/40">
          <div className="w-full max-w-[380px] rounded-[24px] border border-border bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase text-text-muted">Staff app preview</p>
                <h3 className="font-display text-[17px] font-extrabold text-text">
                  {template.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="h-8 w-8 rounded-full border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[420px] overflow-y-auto space-y-3 pr-1">
              {sections.map((sec) => (
                <div key={sec.id} className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-text-muted">{sec.title}</p>
                  {sec.items.map((it) => (
                    <div
                      key={it.id}
                      className="rounded-[10px] border border-border px-3 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-[13px] font-semibold text-text">{it.label}</p>
                        {it.helpText && (
                          <p className="text-[11px] text-text-muted">{it.helpText}</p>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-text-secondary">
                        {TYPE_LABELS[it.itemType]}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Versions modal */}
      {versionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2340]/40">
          <div className="w-full max-w-[380px] rounded-[20px] border border-border bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[17px] font-extrabold text-text">Version history</h3>
              <button
                type="button"
                onClick={() => setVersionsOpen(false)}
                className="h-8 w-8 rounded-full border border-border flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-[13px]">
              <div className="flex items-center justify-between rounded-[10px] border border-border px-3 py-2.5">
                <span className="font-bold text-text">v{template.liveVersion}</span>
                <span className="rounded-full bg-success-surface px-2.5 py-0.5 text-[11px] font-bold text-success">
                  Live
                </span>
              </div>
              {template.hasUnpublishedChanges && (
                <div className="flex items-center justify-between rounded-[10px] border border-border px-3 py-2.5">
                  <span className="font-bold text-text">v{template.draftVersion}</span>
                  <span className="rounded-full bg-warning-surface px-2.5 py-0.5 text-[11px] font-bold text-warning">
                    Draft ({template.changesCount} changes)
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
