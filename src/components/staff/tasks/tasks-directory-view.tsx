"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, RefreshCw, Thermometer, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { NewTaskDrawer } from "@/components/staff/tasks/new-task-drawer";
import { useTasksEvents } from "@/hooks/use-staff-events";
import {
  errorText,
  StaffTasksApi,
  type TaskOption,
  type TaskRule,
  type TaskRuleStatus,
  type TasksDashboardData,
} from "@/lib/api/staff-tasks";
import { cn } from "@/lib/utils/cn";

const STATUS_STYLE: Record<TaskRuleStatus, { label: string; className: string }> = {
  LIVE: { label: "Live", className: "bg-success-surface text-success" },
  SCHEDULED: { label: "Scheduled", className: "bg-info-surface text-info" },
  PAUSED: { label: "Paused", className: "bg-gray-100 text-text-secondary" },
};

function formatRoles(roles: string[], options: TaskOption[]): string {
  return roles
    .map((r, i) => {
      const lbl = options.find((o) => o.id === r)?.label ?? r.replace(/_/g, " ");
      return i === 0 ? lbl : lbl.toLowerCase();
    })
    .join(", ");
}

export function TasksDirectoryView() {
  const router = useRouter();
  const [data, setData] = React.useState<TasksDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<TaskRule | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const load = React.useCallback(() => {
    return StaffTasksApi.getDashboard()
      .then((res) => {
        setData(res);
        setLoadError(null);
      })
      .catch((err) => setLoadError(errorText(err, "Could not load tasks.")))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  // Runs done or missed at any store, and rule changes from other admins.
  const refreshTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useTasksEvents(
    React.useCallback(() => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => void load(), 600);
    }, [load]),
    ["tasks", "temperature"],
  );

  const handleSaved = (task: TaskRule, created: boolean) => {
    setDrawerOpen(false);
    setEditingTask(null);
    showToast(created ? `Created "${task.title}"` : `Updated "${task.title}"`);
    void load();
  };

  const handleStatus = async (task: TaskRule, action: "pause" | "resume" | "archive") => {
    try {
      if (action === "pause") await StaffTasksApi.pauseRule(task.id);
      else if (action === "resume") await StaffTasksApi.resumeRule(task.id);
      else await StaffTasksApi.archiveRule(task.id);
      setDrawerOpen(false);
      setEditingTask(null);
      showToast(
        action === "pause" ? `Paused "${task.title}"` : action === "resume" ? `Resumed "${task.title}"` : `Archived "${task.title}"`,
      );
      void load();
    } catch (err) {
      showToast(errorText(err));
    }
  };

  const todayStr = new Date()
    .toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
    .toUpperCase();

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      {/* Header matching A147 */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-sans text-[11px] leading-4 font-semibold tracking-[0.06em] uppercase text-text-muted">
            STAFF · {data ? `ALL ${data.totalStores} STORES` : "ALL STORES"} · {todayStr}
          </span>
          <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
            Tasks
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => router.push("/staff/tasks/temperature")}
            className="gap-1.5"
          >
            <Thermometer className="h-4 w-4 text-text-muted" />
            <span>Temperature checks</span>
          </Button>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => router.push("/staff/tasks/issues")}
            className="gap-1.5"
          >
            <AlertTriangle className="h-4 w-4 text-text-muted" />
            <span>Issue categories</span>
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => {
              setEditingTask(null);
              setDrawerOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>New task</span>
          </Button>
        </div>
      </div>

      <StaffTabBar active="tasks" />

      {toast && (
        <div className="rounded-[12px] bg-gray-900 text-white px-4 py-2.5 text-[13px] font-medium flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loadError && (
        <div className="rounded-[12px] bg-error-surface px-4 py-2.5 text-[13px] text-error flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <Button type="button" variant="workspace" size="compact" onClick={() => void load()} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try again</span>
          </Button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Due today</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : data?.kpis.dueToday ?? 0}
          </span>
          <span className="font-sans text-[12px] text-text-muted">
            {data?.kpis.dueTodayDetail ?? "Tasks and checklist runs"}
          </span>
        </Card>

        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Done so far</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : data?.kpis.doneSoFar ?? 0}
          </span>
          <span className="font-sans text-[12px] text-text-muted">
            {data?.kpis.doneSoFarDetail ?? "All on time"}
          </span>
        </Card>

        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Next up</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : data?.kpis.nextUp ?? "—"}
          </span>
          <span className="font-sans text-[12px] text-text-muted truncate">
            {data?.kpis.nextUpDetail ?? "—"}
          </span>
        </Card>

        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Paused rules</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : data?.kpis.pausedRules ?? 0}
          </span>
          <span className="font-sans text-[12px] text-text-muted truncate">
            {data?.kpis.pausedRulesDetail ?? "None"}
          </span>
        </Card>
      </div>

      {/* Task rules Table */}
      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-display text-[17px] font-extrabold text-text">Task rules</h2>
          <p className="text-[12px] text-text-muted mt-0.5">
            Tasks show in Today&apos;s tasks next to checklists
          </p>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">Task</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">When</th>
                <th className="py-3 px-3">Stores · Who</th>
                <th className="py-3 px-3">Opens in app</th>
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
              ) : !(data?.tasks ?? []).length ? (
                <tr>
                  <td colSpan={6} className="py-10 px-6 text-center text-[13px] text-text-muted">
                    No task rules yet. Add one with New task.
                  </td>
                </tr>
              ) : (
                (data?.tasks ?? []).map((task) => {
                  const badge = STATUS_STYLE[task.status] ?? STATUS_STYLE.LIVE;
                  return (
                    <tr
                      key={task.id}
                      onClick={() => {
                        if (task.type === "TEMPERATURE") {
                          router.push("/staff/tasks/temperature");
                        } else {
                          setEditingTask(task);
                          setDrawerOpen(true);
                        }
                      }}
                      className="bg-white hover:bg-background-subtle transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <div className="flex flex-col">
                          <span className="font-sans text-[13px] font-bold text-text">
                            {task.title}
                          </span>
                          <span className="font-sans text-[11px] text-text-muted">
                            {task.subtitle}
                            {task.today && task.today.total > 0 ? ` · today ${task.today.done}/${task.today.total}` : ""}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary">
                        {task.typeLabel}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex flex-col">
                          <span className="font-sans text-[13px] font-semibold text-text">
                            {task.whenPrimary}
                          </span>
                          <span className="font-sans text-[11px] text-text-muted">
                            {task.whenSecondary}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex flex-col">
                          <span className="font-sans text-[13px] font-semibold text-text">
                            {task.storesLabel}
                          </span>
                          <span className="font-sans text-[11px] text-text-muted">
                            {formatRoles(task.roles, data?.roles ?? [])}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary">
                        {task.opensInApp}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <Badge
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0",
                            badge.className,
                          )}
                        >
                          {badge.label}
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

      <NewTaskDrawer
        open={drawerOpen}
        editingTask={editingTask}
        onClose={() => {
          setDrawerOpen(false);
          setEditingTask(null);
        }}
        stores={data?.stores ?? []}
        roles={data?.roles ?? []}
        onSaved={handleSaved}
        onStatus={handleStatus}
      />
    </div>
  );
}
