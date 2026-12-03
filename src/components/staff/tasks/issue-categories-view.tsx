"use client";

import * as React from "react";
import Link from "next/link";
import { Archive, Check, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { useTasksEvents } from "@/hooks/use-staff-events";
import {
  errorText,
  StaffTasksApi,
  type CategoryPayload,
  type IssueCategory,
  type IssueDetail,
  type IssueSeverity,
  type IssueSeverityKey,
  type IssueStatus,
  type IssuesPage,
  type OpenIssue,
  type TaskOption,
} from "@/lib/api/staff-tasks";
import { cn } from "@/lib/utils/cn";

const SEVERITY_STYLE: Record<IssueSeverity, string> = {
  Low: "bg-gray-100 text-text-secondary",
  Medium: "bg-warning-surface text-warning",
  High: "bg-error-surface text-error",
  Urgent: "bg-error-surface text-error",
};

const STATUS_STYLE: Record<IssueStatus, string> = {
  OPEN: "bg-warning-surface text-warning",
  SEEN: "bg-info-surface text-info",
  IN_PROGRESS: "bg-info-surface text-info",
  FIXED: "bg-success-surface text-success",
  CLOSED: "bg-gray-100 text-text-secondary",
};

const APP_KIND_LABELS: Record<string, string> = {
  equipment: "Equipment",
  stock: "Stock",
  cleanliness: "Cleanliness",
  customer: "Customer",
  safety: "Safety",
  other: "Other",
};

const RESPOND_OPTIONS = [
  { min: 15, label: "15 min" },
  { min: 30, label: "30 min" },
  { min: 60, label: "1 h" },
  { min: 120, label: "2 h" },
  { min: 240, label: "4 h" },
  { min: 480, label: "8 h" },
  { min: 1440, label: "1 day" },
  { min: 2880, label: "2 days" },
];

const chip = (active: boolean) =>
  cn(
    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-bold transition-colors cursor-pointer",
    active
      ? "border-surface-inverse bg-surface-inverse text-white"
      : "border-border-input bg-white text-text hover:bg-background-subtle",
  );

const field =
  "h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] text-text outline-none focus:border-focus";

function ago(iso: string | null, now: number): string {
  if (!iso) return "—";
  const min = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function IssueCategoriesView() {
  const [data, setData] = React.useState<IssuesPage | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingCat, setEditingCat] = React.useState<IssueCategory | null>(null);
  const [openIssue, setOpenIssue] = React.useState<OpenIssue | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);
  const [nowMs, setNowMs] = React.useState(0);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const load = React.useCallback(() => {
    return StaffTasksApi.getIssues()
      .then((res) => {
        setData(res);
        setLoadError(null);
        setNowMs(Date.now());
      })
      .catch((err) => setLoadError(errorText(err, "Could not load issues.")))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    void load();
    const t = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(t);
  }, [load]);

  const refreshTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useTasksEvents(
    React.useCallback(() => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => void load(), 600);
    }, [load]),
    ["issues"],
  );

  const handleSaved = (cat: IssueCategory, created: boolean) => {
    setDrawerOpen(false);
    setEditingCat(null);
    showToast(created ? `Added "${cat.name}"` : `Updated "${cat.name}"`);
    void load();
  };

  const handleArchived = (cat: IssueCategory) => {
    setDrawerOpen(false);
    setEditingCat(null);
    showToast(`Archived "${cat.name}"`);
    void load();
  };

  const openIssues = data?.openIssues ?? [];

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-text-muted">
            <Link href="/staff" className="hover:text-text">
              Staff
            </Link>
            <span>/</span>
            <Link href="/staff/tasks" className="hover:text-text">
              Tasks
            </Link>
          </div>
          <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">Issue categories</h1>
        </div>

        <Button
          type="button"
          variant="default"
          size="compact"
          disabled={!data}
          onClick={() => {
            setEditingCat(null);
            setDrawerOpen(true);
          }}
          className="gap-1.5"
        >
          <Plus className="h-4 w-4" />
          <span>Add category</span>
        </Button>
      </div>

      <StaffTabBar active="tasks" />

      {toast && (
        <div className="rounded-[12px] bg-gray-900 text-white px-4 py-2.5 text-[13px] font-medium flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer" aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loadError && (
        <div className="rounded-[12px] bg-error-surface px-4 py-2.5 text-[13px] text-error flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <Button type="button" variant="workspace" size="compact" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      )}

      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-display text-[17px] font-extrabold text-text">What staff can report</h2>
          <p className="text-[12px] text-text-muted mt-0.5">Picked in Report an issue in the staff app</p>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">Category</th>
                <th className="py-3 px-3">Who is told</th>
                <th className="py-3 px-3">Respond within</th>
                <th className="py-3 px-3">Severity</th>
                <th className="py-3 pl-3 pr-6">If nobody responds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="py-3.5 px-6">
                        <Skeleton className="h-10 w-full rounded-[8px]" />
                      </td>
                    </tr>
                  ))
                : (data?.categories ?? []).map((cat) => (
                    <tr
                      key={cat.id}
                      onClick={() => {
                        setEditingCat(cat);
                        setDrawerOpen(true);
                      }}
                      className="bg-white hover:bg-background-subtle transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <p className="text-[13px] font-bold text-text">{cat.name}</p>
                        <p className="text-[11px] text-text-muted">{cat.examples}</p>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="text-[13px] font-semibold text-text">{cat.whoIsTold}</p>
                        {cat.whoSubtext && <p className="text-[11px] text-text-muted">{cat.whoSubtext}</p>}
                      </td>
                      <td className="py-3.5 px-3 text-[13px] font-bold text-text tnum">{cat.respondWithin}</td>
                      <td className="py-3.5 px-3">
                        <Badge className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0", SEVERITY_STYLE[cat.severity])}>
                          {cat.severity}
                        </Badge>
                      </td>
                      <td className="py-3.5 pl-3 pr-6">
                        <p className="text-[13px] font-semibold text-text">{cat.escalateTo}</p>
                        {cat.escalateSubtext && <p className="text-[11px] text-text-muted">{cat.escalateSubtext}</p>}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-display text-[17px] font-extrabold text-text">Open now</h2>
          <p className="text-[12px] text-text-muted mt-0.5">
            {openIssues.length} across {data?.totalStores ?? 0} stores
          </p>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">Issue</th>
                <th className="py-3 px-3">Store</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Reported</th>
                <th className="py-3 pl-3 pr-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!loading && !openIssues.length && (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-center text-[13px] text-text-muted">
                    Nothing open. Issues staff report show here.
                  </td>
                </tr>
              )}
              {openIssues.map((iss) => (
                <tr
                  key={iss.id}
                  onClick={() => setOpenIssue(iss)}
                  className="bg-white hover:bg-background-subtle transition-colors cursor-pointer"
                >
                  <td className="py-3.5 pl-6 pr-3">
                    <p className="text-[13px] font-bold text-text">{iss.title}</p>
                    <p className="text-[11px] text-text-muted">
                      {iss.code} · {iss.reporter}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-[13px] text-text-secondary">{iss.store}</td>
                  <td className="py-3.5 px-3 text-[13px] text-text-secondary">{iss.category}</td>
                  <td className="py-3.5 px-3 text-[13px] text-text-secondary tnum">
                    {ago(iss.reportedAt, nowMs)}
                    {iss.overdue && <span className="block text-[11px] font-bold text-error">No response yet</span>}
                  </td>
                  <td className="py-3.5 pl-3 pr-6">
                    <Badge className={cn("rounded-full border-0 px-2.5 py-0.5 text-[11px] font-bold", STATUS_STYLE[iss.status])}>
                      {iss.statusLabel}
                    </Badge>
                    {iss.escalatedTo && <span className="block text-[11px] text-text-muted mt-0.5">Escalated to {iss.escalatedTo}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {data && (
        <CategoryDrawer
          open={drawerOpen}
          editing={editingCat}
          routeOptions={data.routeOptions}
          appKinds={data.appKinds}
          onClose={() => {
            setDrawerOpen(false);
            setEditingCat(null);
          }}
          onSaved={handleSaved}
          onArchived={handleArchived}
        />
      )}

      {openIssue && (
        <IssueDrawer
          issue={openIssue}
          onClose={() => setOpenIssue(null)}
          onChanged={(msg) => {
            showToast(msg);
            void load();
          }}
        />
      )}
    </div>
  );
}

function CategoryDrawer({
  open,
  editing,
  routeOptions,
  appKinds,
  onClose,
  onSaved,
  onArchived,
}: {
  open: boolean;
  editing: IssueCategory | null;
  routeOptions: TaskOption[];
  appKinds: string[];
  onClose: () => void;
  onSaved: (cat: IssueCategory, created: boolean) => void;
  onArchived: (cat: IssueCategory) => void;
}) {
  const [name, setName] = React.useState("");
  const [examples, setExamples] = React.useState("");
  const [kinds, setKinds] = React.useState<string[]>([]);
  const [notifyRoles, setNotifyRoles] = React.useState<string[]>(["store_manager"]);
  const [notifyNote, setNotifyNote] = React.useState("");
  const [respondWithinMin, setRespondWithinMin] = React.useState(240);
  const [severity, setSeverity] = React.useState<IssueSeverityKey>("MEDIUM");
  const [escalateTo, setEscalateTo] = React.useState("area_manager");
  const [escalateThen, setEscalateThen] = React.useState("");
  const [escalateThenAfterMin, setEscalateThenAfterMin] = React.useState(1440);
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setSaving(false);
    setErrorMsg(null);
    setName(editing?.name ?? "");
    setExamples(editing?.examples ?? "");
    setKinds(editing?.appKinds ?? []);
    setNotifyRoles(editing?.notifyRoles.length ? editing.notifyRoles : ["store_manager"]);
    setNotifyNote(editing?.notifyNote ?? "");
    setRespondWithinMin(editing?.respondWithinMin ?? 240);
    setSeverity(editing?.severityKey ?? "MEDIUM");
    setEscalateTo(editing?.escalateToKey ?? "area_manager");
    setEscalateThen(editing?.escalateThenKey ?? "");
    setEscalateThenAfterMin(editing?.escalateThenAfterMin ?? 1440);
  }, [open, editing]);

  if (!open) return null;

  const respondOptions = RESPOND_OPTIONS.some((o) => o.min === respondWithinMin)
    ? RESPOND_OPTIONS
    : [...RESPOND_OPTIONS, { min: respondWithinMin, label: `${respondWithinMin} min` }].sort((a, b) => a.min - b.min);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setErrorMsg("Enter the category name.");
    if (!notifyRoles.length) return setErrorMsg("Pick who is told.");
    const payload: CategoryPayload = {
      name: name.trim(),
      examples: examples.trim() || null,
      appKinds: kinds,
      notifyRoles,
      notifyNote: notifyNote.trim() || null,
      respondWithinMin,
      severity,
      escalateTo,
      escalateThen: escalateThen || null,
      escalateThenAfterMin: escalateThen ? escalateThenAfterMin : null,
    };
    setSaving(true);
    setErrorMsg(null);
    try {
      const saved = editing
        ? await StaffTasksApi.updateCategory(editing.id, payload)
        : await StaffTasksApi.createCategory(payload);
      onSaved(saved, !editing);
    } catch (err) {
      setErrorMsg(errorText(err, "Could not save the category."));
      setSaving(false);
    }
  };

  const archive = async () => {
    if (!editing) return;
    if (!window.confirm(`Archive ${editing.name}? Staff can no longer pick it; its issues stay.`)) return;
    setSaving(true);
    try {
      await StaffTasksApi.archiveCategory(editing.id);
      onArchived(editing);
    } catch (err) {
      setErrorMsg(errorText(err, "Could not archive the category."));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside role="dialog" aria-modal="true" className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <h2 className="font-display text-[20px] font-extrabold text-text">{editing ? `Edit ${editing.name}` : "Add issue category"}</h2>
            <p className="mt-0.5 text-[12px] text-text-muted">Who is told and how fast, for issues staff report</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {errorMsg && <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">{errorMsg}</div>}

            <div className="space-y-1.5">
              <label htmlFor="cat-name" className="block text-[12px] font-bold text-text">
                Category name
              </label>
              <input id="cat-name" type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Packaging" className={field} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cat-examples" className="block text-[12px] font-bold text-text">
                Examples
              </label>
              <input
                id="cat-examples"
                type="text"
                maxLength={200}
                value={examples}
                onChange={(e) => setExamples(e.target.value)}
                placeholder="Damaged cups, missing lids"
                className={field}
              />
            </div>

            <div className="space-y-2">
              <span className="block text-[12px] font-bold text-text">Shows for these app tiles</span>
              <div className="flex flex-wrap gap-1.5">
                {appKinds.map((k) => {
                  const active = kinds.includes(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setKinds((prev) => (active ? prev.filter((x) => x !== k) : [...prev, k]))}
                      className={chip(active)}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      {APP_KIND_LABELS[k] ?? k}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-text-muted">A tile belongs to one category; picking it here moves it.</p>
            </div>

            <div className="space-y-2">
              <span className="block text-[12px] font-bold text-text">Who is told</span>
              <div className="flex flex-wrap gap-1.5">
                {routeOptions.map((r) => {
                  const active = notifyRoles.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setNotifyRoles((prev) => (active ? prev.filter((x) => x !== r.id) : [...prev, r.id]))}
                      className={chip(active)}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      {r.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                aria-label="Note under who is told"
                maxLength={160}
                value={notifyNote}
                onChange={(e) => setNotifyNote(e.target.value)}
                placeholder="+ vendor for machines under service contract"
                className={field}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="cat-respond" className="block text-[12px] font-bold text-text">
                  Respond within
                </label>
                <select
                  id="cat-respond"
                  value={respondWithinMin}
                  onChange={(e) => setRespondWithinMin(Number(e.target.value))}
                  className={cn(field, "cursor-pointer font-medium")}
                >
                  {respondOptions.map((o) => (
                    <option key={o.min} value={o.min}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="cat-severity" className="block text-[12px] font-bold text-text">
                  Severity
                </label>
                <select
                  id="cat-severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as IssueSeverityKey)}
                  className={cn(field, "cursor-pointer font-medium")}
                >
                  {(["LOW", "MEDIUM", "HIGH", "URGENT"] as const).map((s) => (
                    <option key={s} value={s}>
                      {s[0] + s.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cat-escalate" className="block text-[12px] font-bold text-text">
                If nobody responds
              </label>
              <select id="cat-escalate" value={escalateTo} onChange={(e) => setEscalateTo(e.target.value)} className={cn(field, "cursor-pointer font-medium")}>
                {routeOptions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="cat-then" className="block text-[12px] font-bold text-text">
                  Then
                </label>
                <select id="cat-then" value={escalateThen} onChange={(e) => setEscalateThen(e.target.value)} className={cn(field, "cursor-pointer font-medium")}>
                  <option value="">Nobody else</option>
                  {routeOptions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="cat-then-after" className="block text-[12px] font-bold text-text">
                  After
                </label>
                <select
                  id="cat-then-after"
                  disabled={!escalateThen}
                  value={escalateThenAfterMin}
                  onChange={(e) => setEscalateThenAfterMin(Number(e.target.value))}
                  className={cn(field, "cursor-pointer font-medium disabled:opacity-50")}
                >
                  {RESPOND_OPTIONS.map((o) => (
                    <option key={o.min} value={o.min}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {editing && (
              <div className="border-t border-border pt-4">
                <Button type="button" variant="workspace" size="compact" disabled={saving} onClick={() => void archive()} className="gap-1.5 text-error">
                  <Archive className="h-3.5 w-3.5" /> Archive category
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 border-t border-border px-6 py-4">
            <Button type="button" variant="workspace" onClick={onClose} className="flex-1 h-10">
              Cancel
            </Button>
            <Button type="submit" variant="default" disabled={saving} className="flex-1 h-10">
              {saving ? "Saving…" : "Save category"}
            </Button>
          </div>
        </form>
      </aside>
    </div>
  );
}

/** One issue with its timeline; HQ marks it seen, books the fix, says what to do meanwhile, closes it. */
function IssueDrawer({ issue, onClose, onChanged }: { issue: OpenIssue; onClose: () => void; onChanged: (msg: string) => void }) {
  const [detail, setDetail] = React.useState<IssueDetail | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [statusLabel, setStatusLabel] = React.useState("");
  const [meanwhile, setMeanwhile] = React.useState("");
  const [note, setNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    StaffTasksApi.getIssue(issue.id)
      .then((d) => {
        if (!live) return;
        setDetail(d);
        setStatusLabel(d.status === "IN_PROGRESS" ? d.statusLabel : "");
        setMeanwhile(d.meanwhile ?? "");
      })
      .catch((err) => live && setError(errorText(err, "Could not load the issue.")));
    return () => {
      live = false;
    };
  }, [issue.id]);

  const update = async (status: IssueStatus | undefined, msg: string) => {
    if (!detail) return;
    setSaving(true);
    setError(null);
    try {
      const next = await StaffTasksApi.updateIssue(detail.id, {
        status,
        statusLabel: status === "IN_PROGRESS" ? statusLabel.trim() || "Being fixed" : undefined,
        meanwhile: meanwhile.trim() !== (detail.meanwhile ?? "") ? meanwhile.trim() || null : undefined,
        note: note.trim() || undefined,
      });
      setDetail(next);
      setNote("");
      onChanged(msg);
    } catch (err) {
      setError(errorText(err, "Could not update the issue."));
    } finally {
      setSaving(false);
    }
  };

  const open = detail && ["OPEN", "SEEN", "IN_PROGRESS"].includes(detail.status);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside role="dialog" aria-modal="true" className="relative z-10 flex h-full w-full max-w-[480px] flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              {issue.code} · {issue.store}
            </p>
            <h2 className="font-display text-[20px] font-extrabold text-text">{issue.title}</h2>
            <p className="mt-0.5 text-[12px] text-text-muted">
              {issue.category} · {issue.severity}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-text-secondary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">{error}</div>}
          {!detail && !error && (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full rounded-[8px]" />
              <Skeleton className="h-32 w-full rounded-[8px]" />
            </div>
          )}
          {detail && (
            <>
              <div className="space-y-1">
                <p className="text-[13px] text-text whitespace-pre-line">{detail.description}</p>
                {detail.equipment && (
                  <p className="text-[12px] text-text-muted">
                    {detail.equipment.name}
                    {detail.equipment.location ? ` · ${detail.equipment.location}` : ""}
                  </p>
                )}
              </div>

              <ol className="space-y-3">
                {detail.steps.map((s) => (
                  <li key={s.key} className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        s.done ? "border-success bg-success text-white" : "border-border-input bg-white",
                      )}
                    >
                      {s.done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <div>
                      <p className={cn("text-[13px] font-bold", s.done ? "text-text" : "text-text-muted")}>{s.title}</p>
                      <p className="text-[11px] text-text-muted">
                        {[s.at ? new Date(s.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : null, s.detail]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {open && (
                <div className="space-y-3 border-t border-border pt-4">
                  <div className="space-y-1.5">
                    <label htmlFor="iss-label" className="block text-[12px] font-bold text-text">
                      What is happening
                    </label>
                    <input
                      id="iss-label"
                      type="text"
                      maxLength={80}
                      value={statusLabel}
                      onChange={(e) => setStatusLabel(e.target.value)}
                      placeholder="Technician booked for 3 pm"
                      className={field}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="iss-meanwhile" className="block text-[12px] font-bold text-text">
                      Meanwhile (shown to the store)
                    </label>
                    <input
                      id="iss-meanwhile"
                      type="text"
                      maxLength={300}
                      value={meanwhile}
                      onChange={(e) => setMeanwhile(e.target.value)}
                      placeholder="Use grinder 2 for all drinks"
                      className={field}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="iss-note" className="block text-[12px] font-bold text-text">
                      Note
                    </label>
                    <textarea
                      id="iss-note"
                      rows={2}
                      maxLength={1000}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full rounded-[10px] border border-border-input p-3 text-[13px] text-text outline-none focus:border-focus resize-none"
                    />
                  </div>
                </div>
              )}

              {detail.updates.length > 0 && (
                <div className="space-y-2 border-t border-border pt-4">
                  <p className="text-[12px] font-bold text-text">Updates</p>
                  {[...detail.updates].reverse().map((u) => (
                    <div key={u.id} className="text-[12px]">
                      <p className="text-text">{u.body || (u.hasPhoto ? "Photo added" : u.kind.toLowerCase().replace(/_/g, " "))}</p>
                      <p className="text-[11px] text-text-muted">
                        {[u.by, u.at ? new Date(u.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {detail && open && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border px-6 py-4">
            {detail.status === "OPEN" && (
              <Button type="button" variant="workspace" disabled={saving} onClick={() => void update("SEEN", "Marked seen")} className="flex-1 h-10">
                Mark seen
              </Button>
            )}
            <Button type="button" variant="workspace" disabled={saving} onClick={() => void update("IN_PROGRESS", "Issue updated")} className="flex-1 h-10">
              {detail.status === "IN_PROGRESS" ? "Save update" : "Being fixed"}
            </Button>
            <Button type="button" variant="default" disabled={saving} onClick={() => void update("FIXED", "Marked fixed")} className="flex-1 h-10">
              Fixed
            </Button>
          </div>
        )}
      </aside>
    </div>
  );
}
