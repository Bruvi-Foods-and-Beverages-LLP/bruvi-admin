"use client";

import * as React from "react";
import { useStaffEvents } from "@/hooks/use-staff-events";
import { appLabel, useStaffCatalog } from "@/lib/api/staff-catalog";
import Link from "next/link";
import { AlertTriangle, Award, Check, MapPin } from "lucide-react";
import { BruviIcon, type BruviIconName } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormSelect } from "@/components/ui/form-field";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { StaffAvatar } from "@/components/staff/staff-avatar";
import { OffboardStaffModal } from "@/components/staff/offboard-staff-modal";
import { StaffDocuments } from "@/components/staff/staff-documents";
import { ShiftEditorDrawer } from "@/components/staff/shift-editor-drawer";
import { StaffAccessTab } from "@/components/staff/detail/staff-access-tab";
import { StaffPerformanceTab } from "@/components/staff/detail/staff-performance-tab";
import { StaffScheduleTab } from "@/components/staff/detail/staff-schedule-tab";
import { StaffApi, StaffRoleApiRow } from "@/lib/api/staff";
import {
  clock,
  clockAt,
  dayLabel,
  dayMonth,
  errorMessage,
  initialsOf,
  StaffManagementApi,
  type AppKey,
  type ShiftTemplate,
  type StaffProfile,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

type DetailTab = "overview" | "schedule" | "performance" | "access";

const STATUS_BADGE: Record<StaffProfile["status"]["kind"], { label: string; tone: "success" | "warning" | "neutral" | "error" }> = {
  ON_SHIFT: { label: "On shift", tone: "success" },
  ON_BREAK: { label: "On break", tone: "warning" },
  OFF: { label: "Off today", tone: "neutral" },
  LEAVE: { label: "On leave", tone: "warning" },
  INVITED: { label: "Invited", tone: "neutral" },
  DEACTIVATED: { label: "Left BRUVI", tone: "error" },
  LEAVING: { label: "Leaving", tone: "warning" },
};

function minutesOf(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

function nowMinutes(timeZone: string) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone })
    .format(new Date())
    .split(":")
    .map(Number);
  return h * 60 + m;
}

function hoursLabel(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function StaffDetailView({ staffId }: { staffId: string }) {
  const catalog = useStaffCatalog();
  const apps = catalog?.apps ?? [];
  const [detail, setDetail] = React.useState<StaffProfile | null>(null);
  const [rolesList, setRolesList] = React.useState<StaffRoleApiRow[]>([]);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  // Today's shift progress moves with the clock.
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const [activeTab, setActiveTab] = React.useState<DetailTab>("overview");
  const [editingAccess, setEditingAccess] = React.useState(false);
  const [busyApp, setBusyApp] = React.useState<AppKey | null>(null);
  const [addingNote, setAddingNote] = React.useState(false);
  const [noteInput, setNoteInput] = React.useState("");
  const [savingNote, setSavingNote] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [offboardOpen, setOffboardOpen] = React.useState(false);
  const [editRoleId, setEditRoleId] = React.useState("");
  const [editStatus, setEditStatus] = React.useState<"ACTIVE" | "ON_LEAVE">("ACTIVE");
  const [toastMsg, setToastMsg] = React.useState<{ text: string; error?: boolean } | null>(null);
  /** Their home store's rota, when this admin may change it: enables "Add shift". */
  const [rotaAccess, setRotaAccess] = React.useState<{ storeId: string; templates: ShiftTemplate[] } | null>(null);
  const [addingShift, setAddingShift] = React.useState(false);

  const showToast = (text: string, error = false) => {
    setToastMsg({ text, error });
    setTimeout(() => setToastMsg(null), 3200);
  };

  const loadDetail = React.useCallback(async () => {
    try {
      const [profile, roles] = await Promise.all([
        StaffManagementApi.getProfile(staffId),
        StaffApi.listRoles().catch(() => ({ roles: [] as StaffRoleApiRow[] })),
      ]);
      setDetail(profile);
      setRolesList(roles.roles ?? []);
      setEditRoleId(profile.roleId ?? "");
      setEditStatus(profile.employmentStatus === "ON_LEAVE" ? "ON_LEAVE" : "ACTIVE");
      setLoadError(null);
    } catch (error) {
      setLoadError(errorMessage(error, "Could not load this staff member."));
    }
  }, [staffId]);

  // Live: the staff app (clock-in, break, documents, sign-in) and other admins change this
  // person. Only the shown profile refreshes, so an edit in progress is never overwritten.
  useStaffEvents(
    React.useCallback(() => {
      StaffManagementApi.getProfile(staffId)
        .then(setDetail)
        .catch(() => {
          // keep what is shown; the next change or focus tries again
        });
    }, [staffId]),
    staffId,
  );

  React.useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const homeStoreId = detail?.homeStore?.id ?? null;
  React.useEffect(() => {
    if (!homeStoreId) return;
    let cancelled = false;
    StaffManagementApi.listRotaStores()
      .then(async ({ stores }) => {
        if (!stores.some((s) => s.id === homeStoreId && s.canEdit)) return;
        const { templates } = await StaffManagementApi.listShiftTemplates(homeStoreId).catch(() => ({ templates: [] as ShiftTemplate[] }));
        if (!cancelled) setRotaAccess({ storeId: homeStoreId, templates });
      })
      .catch(() => {
        // no "Add shift" without rota access
      });
    return () => {
      cancelled = true;
    };
  }, [homeStoreId]);

  const handleToggleAccess = async (appKey: AppKey, nextVal: boolean) => {
    if (!detail) return;
    setBusyApp(appKey);
    try {
      await StaffApi.updateStaffAccess(detail.id, { appKey, isGranted: nextVal });
      setDetail((prev) => {
        if (!prev) return prev;
        const exists = prev.access.some((a) => a.appKey === appKey);
        const access = exists
          ? prev.access.map((a) => (a.appKey === appKey ? { ...a, isGranted: nextVal } : a))
          : [...prev.access, { appKey, scopeLabel: "", isGranted: nextVal }];
        return { ...prev, access };
      });
      showToast(`${nextVal ? "Granted" : "Removed"} ${appLabel(catalog, appKey)} access`);
    } catch (error) {
      showToast(errorMessage(error, "Could not change access."), true);
    } finally {
      setBusyApp(null);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !noteInput.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const saved = await StaffApi.addStaffNote(detail.id, noteInput.trim());
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              notes: [
                {
                  id: saved.id,
                  authorName: saved.author_name,
                  authorRole: saved.author_role,
                  body: saved.body,
                  createdAt: saved.created_at,
                },
                ...prev.notes,
              ],
            }
          : prev,
      );
      setNoteInput("");
      setAddingNote(false);
      showToast("Note added");
    } catch (error) {
      showToast(errorMessage(error, "Could not save the note."), true);
    } finally {
      setSavingNote(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || savingProfile) return;
    setSavingProfile(true);
    try {
      await StaffApi.updateStaffProfile(detail.id, {
        roleId: editRoleId && editRoleId !== detail.roleId ? editRoleId : undefined,
        employmentStatus: editStatus !== detail.employmentStatus ? editStatus : undefined,
      });
      await loadDetail();
      setEditOpen(false);
      showToast("Profile updated");
    } catch (error) {
      showToast(errorMessage(error, "Could not update the profile."), true);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelOffboarding = async () => {
    if (!detail) return;
    try {
      const res = await StaffManagementApi.cancelOffboarding(detail.id);
      await loadDetail();
      showToast(
        res.shiftsStillOpen
          ? `Last day cancelled. ${res.shiftsStillOpen} reopened shift(s) stay open on the rota.`
          : "Last day cancelled",
      );
    } catch (error) {
      showToast(errorMessage(error, "Could not cancel the last day."), true);
    }
  };

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-[640px] rounded-[16px] border border-border bg-surface p-6 shadow-card">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <div>
            <p className="text-label-semi text-text">{loadError}</p>
            <div className="mt-3 flex gap-3">
              <Button type="button" variant="workspace" size="compact" onClick={() => void loadDetail()}>
                Retry
              </Button>
              <Link href="/staff" className="self-center text-label-semi text-primary hover:underline">
                Back to people
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5">
        <Skeleton className="h-12 w-72 rounded-[12px]" />
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
          <Skeleton className="h-64 w-full rounded-[16px]" />
          <Skeleton className="h-64 w-full rounded-[16px]" />
        </div>
      </div>
    );
  }

  const tz = detail.timezone;
  const badge = STATUS_BADGE[detail.status.kind];
  const badgeText =
    detail.status.kind === "ON_SHIFT" || detail.status.kind === "ON_BREAK"
      ? `${badge.label} · since ${clockAt(detail.status.since, tz)}`
      : detail.status.kind === "LEAVING" && detail.status.lastDay
        ? `Leaving · last day ${dayMonth(detail.status.lastDay)}`
        : badge.label;
  const name = detail.name ?? "Staff member";
  const left = detail.status.kind === "DEACTIVATED";

  const shift = detail.today.shift;
  const attendance = detail.today.attendance;
  const progress = (() => {
    if (!shift) return null;
    const start = minutesOf(shift.start);
    let end = minutesOf(shift.end);
    if (end <= start) end += 24 * 60;
    let current = nowMinutes(tz);
    if (current < start && end > 24 * 60) current += 24 * 60; // after midnight on a late shift
    // A clocked-out shift stops where they clocked out.
    const stopAt = attendance?.clockOutAt ? new Date(attendance.clockOutAt).getTime() : nowMs;
    if (attendance?.clockOutAt) current -= Math.max(0, Math.round((nowMs - stopAt) / 60_000));
    const now = Math.min(Math.max(current, start), end);
    // Worked: from the real clock-in, less the break taken so far.
    let worked = 0;
    if (attendance) {
      const breakStart = attendance.breakStartedAt ? new Date(attendance.breakStartedAt).getTime() : null;
      const breakEnd = attendance.breakEndedAt ? new Date(attendance.breakEndedAt).getTime() : stopAt;
      const onBreak = breakStart !== null ? Math.max(0, Math.min(breakEnd, stopAt) - breakStart) : 0;
      worked = Math.max(0, Math.round((stopAt - new Date(attendance.clockInAt).getTime() - onBreak) / 60_000));
    }
    return { pct: Math.round(((now - start) / (end - start)) * 100), worked, left: Math.max(0, end - now) };
  })();

  const upcoming = detail.schedule.flatMap((d) => d.shifts.filter((s) => s.status !== "LEAVE"));
  const upcomingMinutes = upcoming.reduce((sum, s) => {
    let m = minutesOf(s.end) - minutesOf(s.start);
    if (m <= 0) m += 24 * 60;
    return sum + m;
  }, 0);
  const pendingSwaps = upcoming.filter((s) => s.swap).length;
  const firstDay = detail.schedule[0]?.date;
  const lastDay = detail.schedule[detail.schedule.length - 1]?.date;

  const canAddShift = Boolean(rotaAccess && rotaAccess.storeId === homeStoreId && detail.employmentStatus !== "DEACTIVATED");

  const accessCard = (
    <Card className="flex flex-col gap-3.5 rounded-[16px] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-title text-text">Access</h2>
        {!left && (
          <button
            type="button"
            onClick={() => setEditingAccess((v) => !v)}
            className="cursor-pointer text-label-semi text-primary hover:underline"
          >
            {editingAccess ? "Done" : "Edit"}
          </button>
        )}
      </div>
      <div className="space-y-3">
        {apps.map((app) => {
          const row = detail.access.find((a) => a.appKey === app.appKey);
          const isGranted = Boolean(row?.isGranted);
          const scope =
            app.appKey === "STAFF_APP" && detail.staffApp
              ? detail.staffApp.signedIn
                ? `signed in on ${phoneName(detail.staffApp)} · ${lastSeen(detail.staffApp.lastSeenAt)}`
                : "not signed in yet"
              : row?.scopeLabel || app.defaultScope;
          return (
            <div key={app.appKey} className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <BruviIcon name={app.icon as BruviIconName} size={15} className="shrink-0 text-text-muted" />
                <span className="truncate text-body-s text-text">
                  {app.label} · {scope}
                </span>
              </div>
              {editingAccess ? (
                <Switch
                  checked={isGranted}
                  disabled={busyApp === app.appKey}
                  onCheckedChange={(v) => void handleToggleAccess(app.appKey, v)}
                />
              ) : (
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                    isGranted ? "bg-success-surface text-success" : "bg-error-surface text-error",
                  )}
                >
                  {isGranted ? "Granted" : "No access"}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );

  const documentsCard = (
    <Card className="flex flex-col gap-3.5 rounded-[16px] p-5">
      <h2 className="text-title text-text">Certifications & documents</h2>
      <div className="space-y-3">
        {detail.certifications.length === 0 && detail.documents.length === 0 && (
          <p className="text-body-s text-text-secondary">No certifications or documents on file.</p>
        )}
        {detail.certifications.map((c) => (
          <div key={c.id} className="flex items-start gap-2.5">
            <Award className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
            <div className="min-w-0">
              <p className="text-label-semi text-text">{c.title}</p>
              <p className="text-caption text-text-muted">
                {[
                  c.issuedAt ? `Passed ${dayMonth(c.issuedAt.slice(0, 10))}` : null,
                  c.expiresAt ? `valid to ${dayMonth(c.expiresAt.slice(0, 10))}` : null,
                  c.status !== "VALID" && c.status !== "ACTIVE" ? c.status.toLowerCase() : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </p>
            </div>
          </div>
        ))}
        <StaffDocuments userId={detail.id} documents={detail.documents} onChanged={() => void loadDetail()} onToast={showToast} />
      </div>
    </Card>
  );

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-1.5 text-caption text-text-muted">
          <Link href="/staff" className="transition-colors hover:text-text">
            Staff
          </Link>
          <span>/</span>
          <Link href="/staff" className="transition-colors hover:text-text">
            People
          </Link>
          {detail.homeStore && (
            <>
              <span>/</span>
              <span className="text-text-secondary">{detail.homeStore.name}</span>
            </>
          )}
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3.5">
            <StaffAvatar initials={initialsOf(detail.name)} size="lg" />
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-display-s text-text">{name}</h1>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[12px] px-2.5 py-0.5 text-caption-bold tnum",
                  badge.tone === "success" && "bg-success-surface text-success",
                  badge.tone === "warning" && "bg-warning-surface text-warning",
                  badge.tone === "error" && "bg-error-surface text-error",
                  badge.tone === "neutral" && "bg-background-subtle text-text-secondary",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    badge.tone === "success" && "bg-success",
                    badge.tone === "warning" && "bg-warning",
                    badge.tone === "error" && "bg-error",
                    badge.tone === "neutral" && "bg-text-muted",
                  )}
                />
                {badgeText}
              </span>
              {detail.pinSet !== undefined && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                    detail.pinSet ? "bg-success-surface text-success" : "bg-warning-surface text-warning",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      detail.pinSet ? "bg-success" : "bg-warning",
                    )}
                  />
                  {detail.pinSet ? "PIN set" : "PIN not set"}
                </span>
              )}
              <span className="text-body-s text-text-muted tnum">
                {[detail.roleName, detail.homeStore?.name, detail.empCode].filter(Boolean).join(" · ")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="workspace"
              size="compact"
              disabled
              title="Messaging staff from HQ is not available yet."
              className="px-4"
            >
              Message
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              disabled={left}
              onClick={() => setEditOpen(true)}
              className="px-4"
            >
              Edit profile
            </Button>
          </div>
        </div>
      </div>

      {detail.offboarding && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-warning/30 bg-warning-surface p-4">
          <p className="text-body-s text-text">
            Last day <strong>{dayMonth(detail.offboarding.lastDay)}</strong> · {detail.offboarding.reasonLabel}
            {detail.offboarding.eligibleToRehire ? " · eligible to rehire" : " · not eligible to rehire"}. Access ends after
            the last day.
          </p>
          <Button type="button" variant="workspace" size="compact" onClick={() => void handleCancelOffboarding()}>
            Cancel last day
          </Button>
        </div>
      )}

      {/* Tabs */}
      <nav className="flex w-full items-end gap-6 border-b border-border">
        {[
          { id: "overview" as const, label: "Overview" },
          { id: "schedule" as const, label: "Schedule" },
          { id: "performance" as const, label: "Performance" },
          { id: "access" as const, label: "Access & documents" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "-mb-px cursor-pointer border-b-2 pb-2.5 text-label transition-colors",
              activeTab === tab.id
                ? "border-primary text-label-semi text-text"
                : "border-transparent text-text-secondary hover:text-text",
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {toastMsg && (
        <div
          role="status"
          className={cn(
            "fixed right-6 top-20 z-50 flex items-center gap-3 rounded-[12px] px-4 py-2.5 text-caption-bold text-white shadow-floating",
            toastMsg.error ? "bg-error" : "bg-primary",
          )}
        >
          <span>{toastMsg.text}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="opacity-80 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {activeTab === "overview" ? (
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left Column */}
        <div className="flex min-w-0 flex-col gap-4">
          {(
            <Card className="flex flex-col gap-4 rounded-[16px] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-overline uppercase text-text-muted">TODAY · {dayMonth(detail.today.date).toUpperCase()}</p>
                  <p className="mt-1 text-heading-s text-text tnum">
                    {shift ? `${clock(shift.start)} – ${clock(shift.end)}` : "No shift today"}
                  </p>
                  {shift && (
                    <p className="mt-0.5 text-caption text-text-secondary">
                      {[shift.stationName ?? `${shift.stationKind} station`, shift.breakMinutes ? `${shift.breakMinutes} min break` : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>

                {attendance && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[12px] bg-success-surface px-2.5 py-1 text-caption-bold text-success tnum">
                      <Check className="h-3.5 w-3.5" />
                      Clocked in {clockAt(attendance.clockInAt, tz)}
                      {attendance.clockOutAt ? ` · out ${clockAt(attendance.clockOutAt, tz)}` : ""}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-[12px] px-2.5 py-1 text-caption-bold",
                        attendance.geofenceVerified ? "bg-success-surface text-success" : "bg-warning-surface text-warning",
                      )}
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      {attendance.geofenceVerified
                        ? `At the store${attendance.geofenceDistanceM != null ? ` · ${attendance.geofenceDistanceM} m` : ""}`
                        : "Location not verified"}
                    </span>
                  </div>
                )}
              </div>

              {shift && progress && (
                <div className="space-y-1.5">
                  <div className="relative h-3 w-full overflow-hidden rounded-[6px] bg-track">
                    <div className="h-full rounded-[6px] bg-primary" style={{ width: `${progress.pct}%` }} />
                  </div>
                  <div className="flex items-start justify-between gap-3 text-caption text-text-muted tnum">
                    <span className="flex flex-col">
                      <span className={attendance ? "text-label-semi text-text" : undefined}>
                        {attendance ? `In ${clockAt(attendance.clockInAt, tz)}` : clock(shift.start)}
                      </span>
                      {attendance && <span>Shift {clock(shift.start)}</span>}
                    </span>
                    <span className="text-center text-label-semi text-text">
                      {attendance
                        ? attendance.clockOutAt
                          ? `${hoursLabel(progress.worked)} worked`
                          : `${hoursLabel(progress.worked)} worked · ${hoursLabel(progress.left)} left`
                        : progress.pct >= 100
                          ? "Shift over"
                          : "Not clocked in"}
                    </span>
                    <span className="flex flex-col items-end">
                      <span className={attendance?.clockOutAt ? "text-label-semi text-text" : undefined}>
                        {attendance?.clockOutAt ? `Out ${clockAt(attendance.clockOutAt, tz)}` : clock(shift.end)}
                      </span>
                      {attendance?.clockOutAt && <span>Shift {clock(shift.end)}</span>}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Tile label="Next 2 weeks" value={hoursLabel(upcomingMinutes)} detail="Scheduled, before breaks" />
                <Tile label="Shifts booked" value={String(upcoming.length)} detail={`${dayLabel(firstDay)} – ${dayLabel(lastDay)}`} />
                <Tile
                  label="Swap requests"
                  value={String(pendingSwaps)}
                  detail={pendingSwaps ? "Waiting for a manager" : "None pending"}
                />
              </div>
            </Card>
          )}

          {(
            <Card className="flex flex-col gap-4 rounded-[16px] p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="text-title text-text">Next 2 weeks</h2>
                  <span className="text-caption text-text-muted tnum">
                    {dayMonth(firstDay)} – {dayMonth(lastDay)} · {upcoming.length} shifts · {hoursLabel(upcomingMinutes)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {canAddShift && (
                    <Button type="button" variant="workspace" size="compact" onClick={() => setAddingShift(true)} className="px-3">
                      Add shift
                    </Button>
                  )}
                  <Link
                    href={homeStoreId ? `/staff/shifts?store=${homeStoreId}&week=${detail.today.date}` : "/staff/shifts"}
                    className="text-label-semi text-primary hover:underline"
                  >
                    Open rota →
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
                {detail.schedule.map((day) => {
                  const first = day.shifts[0];
                  const kind = !first ? "off" : first.status === "LEAVE" ? "leave" : first.swap ? "swap" : "shift";
                  return (
                    <div
                      key={day.date}
                      className={cn(
                        "rounded-[4px] p-2.5 text-caption",
                        kind === "swap" && "border border-dashed border-warning bg-warning-surface",
                        (kind === "off" || kind === "leave") && "bg-background-subtle",
                        kind === "shift" && "bg-surface-brand",
                      )}
                    >
                      <p className="text-caption-bold text-text tnum">{dayLabel(day.date)}</p>
                      <p className="mt-0.5 text-caption text-text-secondary tnum">
                        {kind === "off"
                          ? "Off"
                          : kind === "leave"
                            ? "Leave"
                            : day.shifts.map((s) => `${clock(s.start).replace(" am", "").replace(" pm", "")}–${clock(s.end).replace(" am", "").replace(" pm", "")}`).join(", ")}
                      </p>
                      {first && kind !== "leave" && (
                        <p className={cn("mt-1 text-caption", kind === "swap" ? "text-warning" : "text-primary")}>
                          {first.swap ? `Swap ⇄ ${first.swap.toName ?? "?"}` : first.stationName ?? first.stationKind}
                          {first.status === "DRAFT" ? " · draft" : ""}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {(
            <Card className="flex flex-col gap-3 rounded-[16px] p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-title text-text">Notes</h2>
                <button
                  type="button"
                  onClick={() => setAddingNote((v) => !v)}
                  className="cursor-pointer text-label-semi text-primary hover:underline"
                >
                  + Add note
                </button>
              </div>

              {addingNote && (
                <form onSubmit={handleAddNote} className="flex flex-col gap-2 border-b border-border pb-3">
                  <textarea
                    rows={2}
                    value={noteInput}
                    maxLength={2000}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add shift feedback or a promotion note…"
                    className="w-full rounded-[12px] border border-border-input p-3 text-body-s text-text outline-none focus:border-2 focus:border-primary"
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="workspace" size="compact" onClick={() => setAddingNote(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" variant="default" size="compact" disabled={savingNote || !noteInput.trim()}>
                      {savingNote ? "Saving…" : "Save note"}
                    </Button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {detail.notes.length === 0 && <p className="text-body-s text-text-secondary">No notes yet.</p>}
                {detail.notes.map((n) => (
                  <div key={n.id} className="flex items-start gap-3">
                    <StaffAvatar initials={initialsOf(n.authorName)} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-line text-body-s text-text">{n.body}</p>
                      <p className="mt-1 text-caption text-text-muted">
                        {n.authorName} · {n.authorRole} · {dayMonth(n.createdAt.slice(0, 10))}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right Column (400px) */}
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5 rounded-[16px] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-title text-text">Profile</h2>
              {!left && !detail.offboarding && (
                <button
                  type="button"
                  onClick={() => setOffboardOpen(true)}
                  className="cursor-pointer text-caption-bold text-error hover:underline"
                >
                  Offboard
                </button>
              )}
            </div>
            <div className="space-y-2.5 text-body-s">
              <ProfileRow label="Role" value={detail.roleName ?? "—"} />
              <ProfileRow
                label="Home store"
                value={detail.homeStore ? `${detail.homeStore.name} · ${detail.homeStore.code}` : "Unassigned"}
              />
              <ProfileRow label="Reports to" value={detail.reportsTo?.name ?? "—"} />
              <ProfileRow label="Joined" value={joinedLabel(detail.joinedAt)} />
              <ProfileRow label="Phone" value={detail.phone ?? detail.phoneMasked ?? "—"} />
            </div>
          </Card>

          {accessCard}

          {documentsCard}
        </div>
      </div>
      ) : activeTab === "schedule" ? (
        <StaffScheduleTab
          staffId={detail.id}
          homeStoreId={homeStoreId}
          onAddShift={canAddShift ? () => setAddingShift(true) : undefined}
        />
      ) : activeTab === "performance" ? (
        <StaffPerformanceTab staffId={detail.id} canManage={!left} />
      ) : (
        <StaffAccessTab
          staffId={detail.id}
          timezone={tz}
          canManage={!left}
          appsCard={accessCard}
          documentsCard={documentsCard}
          onToast={showToast}
        />
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inverse/45 p-4 backdrop-blur-[2px]">
          <Card variant="modal" className="flex flex-col gap-4 rounded-[24px] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-heading-s text-text">Edit profile · {name}</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] text-text-muted hover:bg-background-subtle"
              >
                <BruviIcon name="close" size="inline" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
              <FormField label="Role" hint="Only roles below your own can be given.">
                <FormSelect className="h-12 px-4" value={editRoleId} onChange={(e) => setEditRoleId(e.target.value)}>
                  {!detail.roleId && <option value="">No role</option>}
                  {rolesList.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </FormSelect>
              </FormField>

              <FormField label="Employment status" hint="To end someone’s employment, use Offboard.">
                <FormSelect
                  className="h-12 px-4"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as "ACTIVE" | "ON_LEAVE")}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="ON_LEAVE">On leave</option>
                </FormSelect>
              </FormField>

              <div className="flex items-center justify-between gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="compact"
                  disabled={!!detail.offboarding}
                  onClick={() => {
                    setEditOpen(false);
                    setOffboardOpen(true);
                  }}
                  className="text-error hover:bg-error-surface hover:text-error"
                >
                  Offboard staff
                </Button>
                <div className="flex gap-2">
                  <Button type="button" variant="workspace" size="compact" onClick={() => setEditOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="default" size="compact" disabled={savingProfile}>
                    {savingProfile ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}

      {addingShift && rotaAccess && detail.homeStore && (
        <ShiftEditorDrawer
          target={{ mode: "create", userId: detail.id, date: detail.today.date }}
          outletId={rotaAccess.storeId}
          storeName={detail.homeStore.name}
          people={[{ userId: detail.id, name, roleLabel: detail.roleName ?? "Barista" }]}
          templates={rotaAccess.templates}
          today={detail.today.date}
          onClose={() => setAddingShift(false)}
          onDone={(message) => {
            setAddingShift(false);
            showToast(message);
            void loadDetail();
          }}
        />
      )}

      <OffboardStaffModal
        isOpen={offboardOpen}
        onClose={() => setOffboardOpen(false)}
        staffId={detail.id}
        staffName={name}
        empCode={detail.empCode ?? ""}
        roleName={detail.roleName ?? ""}
        today={detail.today.date}
        onDone={(res) => {
          setOffboardOpen(false);
          void loadDetail();
          showToast(
            res.accessEnded
              ? `${name}'s access has ended. ${res.shiftsReopened} shift(s) are now open.`
              : `Last day set. ${res.shiftsReopened} later shift(s) are now open shifts.`,
          );
        }}
      />
    </div>
  );
}

function Tile({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-[12px] bg-background-subtle p-3.5">
      <p className="text-caption text-text-secondary">{label}</p>
      <p className="mt-1 text-heading-s text-text tnum">{value}</p>
      <p className="mt-0.5 text-caption text-text-secondary tnum">{detail}</p>
    </div>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-text-secondary">{label}</span>
      <span className="text-right text-label-semi text-text tnum">{value}</span>
    </div>
  );
}

function joinedLabel(iso: string): string {
  const joined = new Date(iso);
  const month = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(joined);
  const months = Math.max(0, Math.floor((Date.now() - joined.getTime()) / (30.44 * 86_400_000)));
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const tenure = years ? `${years} yr${rest ? ` ${rest} mo` : ""}` : `${rest} mo`;
  return `${month} · ${tenure}`;
}

function phoneName(app: { platform: string; model: string | null }): string {
  if (app.model) return app.model;
  return app.platform === "ios" ? "iPhone" : app.platform === "android" ? "Android" : "a phone";
}

/** "seen 5 min ago", "seen today 09:12", "seen 3 Dec". */
function lastSeen(iso: string): string {
  const at = new Date(iso);
  const minutes = Math.round((Date.now() - at.getTime()) / 60_000);
  if (minutes < 2) return "active now";
  if (minutes < 60) return `seen ${minutes} min ago`;
  const sameDay = new Date().toDateString() === at.toDateString();
  return sameDay
    ? `seen today ${at.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}`
    : `seen ${at.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
}
