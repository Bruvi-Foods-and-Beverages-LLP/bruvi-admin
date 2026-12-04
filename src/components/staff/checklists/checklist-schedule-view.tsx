"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import {
  StaffChecklistsApi,
  type ChecklistDay,
  type ChecklistDetailResponse,
  type ChecklistRepeatMode,
} from "@/lib/api/staff-checklists";
import { cn } from "@/lib/utils/cn";

const DAYS: Array<{ code: ChecklistDay; label: string }> = [
  { code: "MON", label: "Mon" },
  { code: "TUE", label: "Tue" },
  { code: "WED", label: "Wed" },
  { code: "THU", label: "Thu" },
  { code: "FRI", label: "Fri" },
  { code: "SAT", label: "Sat" },
  { code: "SUN", label: "Sun" },
];

const REPEATS: Array<{ mode: ChecklistRepeatMode; label: string }> = [
  { mode: "ONCE_A_DAY", label: "Once a day" },
  { mode: "EVERY_HOUR", label: "Every hour" },
  { mode: "SET_TIMES", label: "Set times" },
];

const OPENS_OPTIONS = [
  { min: -60, label: "60 min before open" },
  { min: -30, label: "30 min before open" },
  { min: -15, label: "15 min before open" },
  { min: 0, label: "At store open" },
];

const DUE_OPTIONS = [
  { min: 15, label: "15 min after open" },
  { min: 25, label: "25 min after open" },
  { min: 45, label: "45 min after open" },
  { min: 60, label: "60 min after open" },
];

const LATE_OPTIONS = [5, 10, 15, 30];

function formatMinutesAsClock(totalMin: number): string {
  const normalized = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${h}:${String(m).padStart(2, "0")}`;
}

export function ChecklistScheduleView({ checklistId }: { checklistId: string }) {
  const router = useRouter();
  const [data, setData] = React.useState<ChecklistDetailResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [storeScope, setStoreScope] = React.useState<"ALL" | "CUSTOM">("ALL");
  const [storeIds, setStoreIds] = React.useState<string[]>([]);
  const [roleIds, setRoleIds] = React.useState<string[]>([]);
  const [scheduleMode, setScheduleMode] = React.useState<"STORE_HOURS" | "FIXED_TIMES">("STORE_HOURS");
  const [opensOffsetMin, setOpensOffsetMin] = React.useState(-30);
  const [dueOffsetMin, setDueOffsetMin] = React.useState(25);
  const [lateAfterMin, setLateAfterMin] = React.useState(10);
  const [fixedOpenTime, setFixedOpenTime] = React.useState("06:00");
  const [fixedDueTime, setFixedDueTime] = React.useState("06:55");
  const [daysOfWeek, setDaysOfWeek] = React.useState<ChecklistDay[]>([]);
  const [repeatMode, setRepeatMode] = React.useState<ChecklistRepeatMode>("ONCE_A_DAY");
  const [reminders, setReminders] = React.useState({
    beforeDue10m: true,
    atDue: true,
    whenLate: true,
    whenMissed: true,
  });

  React.useEffect(() => {
    StaffChecklistsApi.getDetail(checklistId)
      .then((res) => {
        setData(res);
        const t = res.template;
        setStoreScope(t.storeScope);
        setStoreIds(t.storeIds);
        setRoleIds(t.roleIds);
        setScheduleMode(t.scheduleMode);
        setOpensOffsetMin(t.opensOffsetMin);
        setDueOffsetMin(t.dueOffsetMin);
        setLateAfterMin(t.lateAfterMin);
        if (t.fixedOpenTime) setFixedOpenTime(t.fixedOpenTime);
        if (t.fixedDueTime) setFixedDueTime(t.fixedDueTime);
        setDaysOfWeek(t.daysOfWeek);
        setRepeatMode(t.repeatMode);
        setReminders(t.reminders);
      })
      .finally(() => setLoading(false));
  }, [checklistId]);

  const toggleItem = <T,>(list: T[], val: T, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await StaffChecklistsApi.update(checklistId, {
        storeScope,
        storeIds,
        roleIds,
        scheduleMode,
        opensOffsetMin,
        dueOffsetMin,
        lateAfterMin,
        fixedOpenTime: scheduleMode === "FIXED_TIMES" ? fixedOpenTime : null,
        fixedDueTime: scheduleMode === "FIXED_TIMES" ? fixedDueTime : null,
        daysOfWeek,
        repeatMode,
        reminders,
      });
      router.push(`/staff/checklists/${checklistId}`);
    } finally {
      setSaving(false);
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

  if (!data) return null;

  const { template, stores, totalStores } = data;
  const sampleStore = stores[0];
  const baseOpenMinutes = 6 * 60 + 30; // 6:30 am store open preview
  const previewWindow =
    scheduleMode === "FIXED_TIMES"
      ? `${fixedOpenTime} – ${fixedDueTime}`
      : `${formatMinutesAsClock(baseOpenMinutes + opensOffsetMin)} – ${formatMinutesAsClock(baseOpenMinutes + dueOffsetMin)}`;

  const nextDays = Array.from({ length: 5 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() + idx + 1);
    const dayCode = (["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][d.getDay()] ?? "MON") as ChecklistDay;
    return {
      label: d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
      active: daysOfWeek.includes(dayCode),
    };
  });

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      {/* Header matching A146.3 */}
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
            <span>/</span>
            <Link href={`/staff/checklists/${checklistId}`} className="hover:text-text">
              {template.title}
            </Link>
          </div>
          <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
            Schedule &amp; stores
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => router.push(`/staff/checklists/${checklistId}`)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => void handleSave()}
            disabled={saving}
            className="gap-1.5"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>Save schedule</span>
          </Button>
        </div>
      </div>

      <StaffTabBar active="checklists" />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left Column */}
        <div className="space-y-4">
          {/* Stores */}
          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
            <div>
              <h2 className="font-display text-[17px] font-extrabold text-text">Stores</h2>
              <p className="text-[12px] text-text-muted">Where the checklist runs</p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setStoreScope("ALL")}
                className={cn(
                  "w-full rounded-[12px] border p-4 text-left flex items-start gap-3 transition-colors cursor-pointer",
                  storeScope === "ALL"
                    ? "border-primary bg-surface-brand/40"
                    : "border-border bg-white hover:bg-background-subtle",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                    storeScope === "ALL" ? "border-primary" : "border-border-input",
                  )}
                >
                  {storeScope === "ALL" && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-text">All stores</p>
                  <p className="text-[12px] text-text-muted">
                    {totalStores} now · new stores get it when they open
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStoreScope("CUSTOM")}
                className={cn(
                  "w-full rounded-[12px] border p-4 text-left flex items-start gap-3 transition-colors cursor-pointer",
                  storeScope === "CUSTOM"
                    ? "border-primary bg-surface-brand/40"
                    : "border-border bg-white hover:bg-background-subtle",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                    storeScope === "CUSTOM" ? "border-primary" : "border-border-input",
                  )}
                >
                  {storeScope === "CUSTOM" && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-text">Choose stores</p>
                  <p className="text-[12px] text-text-muted">Pick by store one by one</p>
                </div>
              </button>

              {storeScope === "CUSTOM" && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {stores.map((s) => {
                    const active = storeIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleItem(storeIds, s.id, setStoreIds)}
                        className={cn(
                          "h-8 rounded-full border px-3 text-[12px] font-bold cursor-pointer",
                          active
                            ? "border-surface-inverse bg-surface-inverse text-white"
                            : "border-border-input bg-white text-text",
                        )}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>

          {/* Who does it */}
          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-3">
            <h2 className="font-display text-[17px] font-extrabold text-text">Who does it</h2>
            <div className="flex flex-wrap gap-2">
              {(data?.roles ?? []).map((r) => {
                const active = roleIds.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleItem(roleIds, r.id, setRoleIds)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer",
                      active
                        ? "border-surface-inverse bg-surface-inverse text-white"
                        : "border-border-input bg-white text-text hover:bg-background-subtle",
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[12px] text-text-muted">
              Shows to everyone clocked in with these roles. One person submits it.
            </p>
          </Card>

          {/* When */}
          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
            <h2 className="font-display text-[17px] font-extrabold text-text">When</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setScheduleMode("STORE_HOURS")}
                className={cn(
                  "w-full rounded-[12px] border p-4 text-left flex items-start gap-3 transition-colors cursor-pointer",
                  scheduleMode === "STORE_HOURS"
                    ? "border-primary bg-surface-brand/40"
                    : "border-border bg-white hover:bg-background-subtle",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                    scheduleMode === "STORE_HOURS" ? "border-primary" : "border-border-input",
                  )}
                >
                  {scheduleMode === "STORE_HOURS" && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-text">Around store hours</p>
                  <p className="text-[12px] text-text-muted">
                    Moves with each store&apos;s open and close times
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setScheduleMode("FIXED_TIMES")}
                className={cn(
                  "w-full rounded-[12px] border p-4 text-left flex items-start gap-3 transition-colors cursor-pointer",
                  scheduleMode === "FIXED_TIMES"
                    ? "border-primary bg-surface-brand/40"
                    : "border-border bg-white hover:bg-background-subtle",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                    scheduleMode === "FIXED_TIMES" ? "border-primary" : "border-border-input",
                  )}
                >
                  {scheduleMode === "FIXED_TIMES" && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-text">Fixed clock times</p>
                  <p className="text-[12px] text-text-muted">Same time at every store</p>
                </div>
              </button>
            </div>

            {scheduleMode === "STORE_HOURS" ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Opens</label>
                  <select
                    value={opensOffsetMin}
                    onChange={(e) => setOpensOffsetMin(Number(e.target.value))}
                    className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none cursor-pointer"
                  >
                    {OPENS_OPTIONS.map((o) => (
                      <option key={o.min} value={o.min}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Due</label>
                  <select
                    value={dueOffsetMin}
                    onChange={(e) => setDueOffsetMin(Number(e.target.value))}
                    className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none cursor-pointer"
                  >
                    {DUE_OPTIONS.map((o) => (
                      <option key={o.min} value={o.min}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Late after</label>
                  <select
                    value={lateAfterMin}
                    onChange={(e) => setLateAfterMin(Number(e.target.value))}
                    className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none cursor-pointer"
                  >
                    {LATE_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m} min
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Opens at</label>
                  <input
                    type="time"
                    value={fixedOpenTime}
                    onChange={(e) => setFixedOpenTime(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Due at</label>
                  <input
                    type="time"
                    value={fixedDueTime}
                    onChange={(e) => setFixedDueTime(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Late after</label>
                  <select
                    value={lateAfterMin}
                    onChange={(e) => setLateAfterMin(Number(e.target.value))}
                    className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text"
                  >
                    {LATE_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m} min
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <label className="block text-[12px] font-bold text-text">Days</label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => {
                  const active = daysOfWeek.includes(d.code);
                  return (
                    <button
                      key={d.code}
                      type="button"
                      onClick={() => toggleItem(daysOfWeek, d.code, setDaysOfWeek)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[12px] font-bold cursor-pointer",
                        active
                          ? "border-surface-inverse bg-surface-inverse text-white"
                          : "border-border-input bg-white text-text",
                      )}
                    >
                      {active && <Check className="h-3 w-3 stroke-[2.5]" />}
                      <span>{d.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="block text-[12px] font-bold text-text">Repeats</label>
              <div className="flex flex-wrap gap-2">
                {REPEATS.map((rep) => {
                  const active = repeatMode === rep.mode;
                  return (
                    <button
                      key={rep.mode}
                      type="button"
                      onClick={() => setRepeatMode(rep.mode)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold cursor-pointer",
                        active
                          ? "border-surface-inverse bg-surface-inverse text-white"
                          : "border-border-input bg-white text-text",
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      <span>{rep.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Reminders */}
          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-3.5">
            <h2 className="font-display text-[17px] font-extrabold text-text">Reminders</h2>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <Checkbox
                checked={reminders.beforeDue10m}
                onCheckedChange={(v) => setReminders((r) => ({ ...r, beforeDue10m: Boolean(v) }))}
                className="mt-0.5"
              />
              <div>
                <p className="text-[13px] font-bold text-text">10 min before due</p>
                <p className="text-[12px] text-text-muted">Everyone eligible on shift</p>
              </div>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <Checkbox
                checked={reminders.atDue}
                onCheckedChange={(v) => setReminders((r) => ({ ...r, atDue: Boolean(v) }))}
                className="mt-0.5"
              />
              <div>
                <p className="text-[13px] font-bold text-text">At due time</p>
                <p className="text-[12px] text-text-muted">Shift lead</p>
              </div>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <Checkbox
                checked={reminders.whenLate}
                onCheckedChange={(v) => setReminders((r) => ({ ...r, whenLate: Boolean(v) }))}
                className="mt-0.5"
              />
              <div>
                <p className="text-[13px] font-bold text-text">When late</p>
                <p className="text-[12px] text-text-muted">Store manager</p>
              </div>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <Checkbox
                checked={reminders.whenMissed}
                onCheckedChange={(v) => setReminders((r) => ({ ...r, whenMissed: Boolean(v) }))}
                className="mt-0.5"
              />
              <div>
                <p className="text-[13px] font-bold text-text">Missed</p>
                <p className="text-[12px] text-text-muted">
                  If not submitted before the next run or close · store manager and area manager
                </p>
              </div>
            </label>
          </Card>
        </div>

        {/* Right Column: Next 7 days preview */}
        <div className="space-y-4">
          <Card className="rounded-[16px] border border-border bg-white p-5 space-y-4">
            <div>
              <h3 className="font-display text-[17px] font-extrabold text-text">
                Next 5 days at {sampleStore?.name ?? "store"}
              </h3>
              <p className="text-[12px] text-text-muted">
                From store hours ({sampleStore?.code ?? "STR"})
              </p>
            </div>
            <div className="divide-y divide-border">
              {nextDays.map((d) => (
                <div key={d.label} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-bold text-text">{d.label}</p>
                    <p className="text-[11px] text-text-muted">
                      {d.active ? "Open 6:30 am" : "Off schedule"}
                    </p>
                  </div>
                  <span className="text-[13px] font-bold text-text tnum">
                    {d.active ? previewWindow : "—"}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
