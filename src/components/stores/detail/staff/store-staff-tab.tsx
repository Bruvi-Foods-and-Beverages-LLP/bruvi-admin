"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import { StoreEntity } from "@/store/slices/stores-slice";
import { InviteStaffDrawer } from "@/components/staff/invite-staff-drawer";
import { StaffApi, StaffListApiResponse, StaffRoleApiRow } from "@/lib/api/staff";
import { StaffOnboardingApi } from "@/lib/api/staff-onboarding";
import { useStaffEvents } from "@/hooks/use-staff-events";
import { cn } from "@/lib/utils/cn";

type StaffDirectoryRow = StaffListApiResponse["staff"][number];

interface StoreStaffTabProps {
  store: StoreEntity;
  inviteOpen?: boolean;
  onOpenInvite?: () => void;
  onCloseInvite?: () => void;
}

type StaffFilterChip = "ALL" | "ON_SHIFT" | "OFF";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarTone(roleName: string): string {
  const r = roleName.toLowerCase();
  if (r.includes("manager")) return "bg-category-coffee-surface text-category-coffee";
  if (r.includes("lead")) return "bg-category-matcha-surface text-category-matcha";
  if (r.includes("barista")) return "bg-info-surface text-info";
  return "bg-background-subtle text-text-secondary";
}

function formatClockTime(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toLowerCase();
}

function formatShortDate(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function StoreStaffTab({
  store,
  inviteOpen = false,
  onOpenInvite,
  onCloseInvite,
}: StoreStaffTabProps) {
  const router = useRouter();
  const [staff, setStaff] = React.useState<StaffDirectoryRow[]>([]);
  const [rolesList, setRolesList] = React.useState<StaffRoleApiRow[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [banner, setBanner] = React.useState<{ text: string; tone: "success" | "error" } | null>(
    null,
  );
  const [resendingHireId, setResendingHireId] = React.useState<string | null>(null);

  // Toolbar filters (Figma 474:225264)
  const [search, setSearch] = React.useState("");
  const [activeChip, setActiveChip] = React.useState<StaffFilterChip>("ALL");
  const [roleFilter, setRoleFilter] = React.useState<string>("ALL");

  // Invite drawer state
  const [internalInviteOpen, setInternalInviteOpen] = React.useState(false);
  const isInviteModalOpen = inviteOpen || internalInviteOpen;
  const closeInviteModal = () => {
    setInternalInviteOpen(false);
    onCloseInvite?.();
  };
  const openInviteModal = () => {
    if (onOpenInvite) onOpenInvite();
    else setInternalInviteOpen(true);
  };

  const loadStaff = React.useCallback(
    async (quiet = false) => {
      if (!quiet) setIsLoading(true);
      try {
        const res = await StaffApi.listStaff({
          store: store.id,
          limit: 100,
        });
        setStaff(res?.staff ?? []);
      } catch (err) {
        setBanner({
          text: err instanceof Error ? err.message : "Failed to load store staff",
          tone: "error",
        });
      } finally {
        if (!quiet) setIsLoading(false);
      }
    },
    [store.id],
  );

  React.useEffect(() => {
    if (store.id) void loadStaff();
  }, [store.id, loadStaff]);

  React.useEffect(() => {
    StaffApi.listRoles()
      .then((res) => {
        if (res?.roles) setRolesList(res.roles);
      })
      .catch(() => {});
  }, []);

  // Refresh quietly when staff events arrive over SSE
  useStaffEvents(() => void loadStaff(true));

  const handleResendInvite = async (e: React.MouseEvent, hireId: string, name: string) => {
    e.stopPropagation();
    setResendingHireId(hireId);
    try {
      await StaffOnboardingApi.resendInvite(hireId);
      setBanner({ text: `Invite resent to ${name}.`, tone: "success" });
    } catch (err) {
      setBanner({
        text: err instanceof Error ? err.message : "Failed to resend invite",
        tone: "error",
      });
    } finally {
      setResendingHireId(null);
    }
  };

  const onShiftStaff = staff.filter((s) => s.status === "ON_SHIFT");
  const offTodayCount = staff.filter((s) => s.status === "OFF" || s.status === "LEAVE").length;
  const invitedCount = staff.filter((s) => s.status === "INVITED" || s.status === "ACCEPTED").length;

  const filteredStaff = staff.filter((member) => {
    if (activeChip === "ON_SHIFT" && member.status !== "ON_SHIFT") return false;
    if (activeChip === "OFF" && member.status !== "OFF" && member.status !== "LEAVE") return false;
    if (roleFilter !== "ALL" && member.roleId !== roleFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const certs = member.certifications.map((c) => c.label).join(" ");
      const hay = `${member.name} ${member.roleName} ${member.empCode} ${certs}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Group on-shift staff by role for the "On shift now" card
  const shiftCoverage = React.useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const member of onShiftStaff) {
      const key = member.roleName || "Staff";
      const list = groups.get(key) ?? [];
      list.push(member.name);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [onShiftStaff]);

  // Certification & onboarding summary from real staff data (Figma 474:225521)
  const fostacCount = staff.filter((m) =>
    m.certifications.some((c) => c.code === "FOOD_SAFETY" || c.label.toLowerCase().includes("fostac")),
  ).length;
  const expiringMembers = staff.filter((m) =>
    m.certifications.some((c) => c.status === "expiring" || c.status === "expired"),
  );

  const nowTimeLabel = new Date()
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    .toLowerCase();

  if (isLoading) {
    return (
      <div className="rounded-[16px] border border-border bg-surface p-8 text-body-s text-text-muted">
        Loading store staff…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {banner && (
        <div
          className={cn(
            "rounded-[12px] border px-4 py-3 flex items-center justify-between gap-3 text-body-s font-semibold animate-alert-in",
            banner.tone === "error"
              ? "border-error/30 bg-error-surface text-error"
              : "border-success/30 bg-success-surface text-success",
          )}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="hover:text-text cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Two-Column Layout (Figma 474:225262: 712px Table Card + 400px Sidebar) */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 items-start">
        {/* Left Column: Staff Directory Card (Figma 474:225263) */}
        <div className="min-w-0 rounded-[16px] border border-border bg-surface overflow-hidden">
          {/* Toolbar (Figma 474:225264) */}
          <div className="px-5 py-4 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px] sm:max-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search staff"
                className="w-full h-9 pl-9 pr-3 rounded-[12px] bg-background-subtle text-body-s text-text placeholder:text-text-muted outline-none focus:ring-2 focus:ring-focus-halo"
              />
            </div>

            {(
              [
                { id: "ALL", label: `All · ${staff.length}` },
                { id: "ON_SHIFT", label: `On shift · ${onShiftStaff.length}` },
                { id: "OFF", label: `Off today · ${offTodayCount}` },
              ] as const
            ).map((chip) => {
              const isActive = activeChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setActiveChip(chip.id)}
                  className={cn(
                    "h-9 px-3 rounded-[18px] text-label transition-colors cursor-pointer whitespace-nowrap",
                    isActive
                      ? "bg-surface-inverse text-text-inverse font-bold"
                      : "bg-surface border border-border text-text font-semibold hover:bg-background-subtle",
                  )}
                >
                  {chip.label}
                </button>
              );
            })}

            <div className="relative ml-auto">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-9 appearance-none pl-3.5 pr-8 rounded-[12px] border border-border-strong bg-surface text-label-semi text-text cursor-pointer outline-none focus:border-focus"
              >
                <option value="ALL">Role: Any</option>
                {rolesList.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            </div>
          </div>

          {/* Full-bleed Table (Figma 474:225285) */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-9 bg-background-subtle border-y border-border text-[12px] leading-4 font-bold uppercase tracking-[0.04em] text-text-secondary whitespace-nowrap">
                  <th className="pl-5 pr-3">Staff</th>
                  <th className="px-3">Role</th>
                  <th className="px-3">Today’s shift</th>
                  <th className="pl-3 pr-5">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-14 text-center">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="h-12 w-12 rounded-[14px] bg-background-subtle border border-border flex items-center justify-center text-text-muted">
                          <Users className="h-6 w-6" />
                        </div>
                        <div className="max-w-[360px]">
                          <p className="text-body-s font-bold text-text">
                            {staff.length === 0
                              ? `No staff assigned to ${store.name} yet`
                              : "No matching staff members"}
                          </p>
                          <p className="text-caption text-text-muted mt-1">
                            {staff.length === 0
                              ? "Invite baristas, shift leads, or managers to this store."
                              : "Try clearing your search or changing the role filter."}
                          </p>
                        </div>
                        {staff.length === 0 && (
                          <button
                            type="button"
                            onClick={openInviteModal}
                            className="h-9 px-4 rounded-[12px] bg-primary hover:bg-primary-pressed text-label text-on-primary cursor-pointer"
                          >
                            Invite staff
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((member) => {
                    const clockInLabel = formatClockTime(member.clockedInAt);
                    const invitedDate = formatShortDate(member.invitedAt);
                    const certSummary =
                      member.certifications.length > 0
                        ? member.certifications.map((c) => c.label).join(" · ")
                        : member.empCode;

                    const statusBadge =
                      member.status === "ON_SHIFT"
                        ? { label: "On shift", cls: "bg-success-surface text-success" }
                        : member.status === "LEAVE"
                          ? { label: "On leave", cls: "bg-warning-surface text-warning" }
                          : member.status === "INVITED"
                            ? { label: "Invited", cls: "bg-info-surface text-info" }
                            : member.status === "ACCEPTED"
                              ? { label: "Accepted", cls: "bg-warning-surface text-warning" }
                              : { label: "Off today", cls: "bg-background-subtle text-text-muted" };

                    const targetHref =
                      member.isPendingOnboarding && member.hireId
                        ? `/staff/onboarding?hire=${member.hireId}`
                        : `/staff/${member.id}`;

                    return (
                      <tr
                        key={member.id}
                        onClick={() => router.push(targetHref)}
                        className="min-h-[56px] border-b border-border last:border-b-0 hover:bg-background-subtle/50 transition-colors cursor-pointer"
                      >
                        <td className="pl-5 pr-3 py-2.5">
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                "h-9 w-9 rounded-full flex items-center justify-center text-caption-bold shrink-0",
                                getAvatarTone(member.roleName),
                              )}
                            >
                              {getInitials(member.name)}
                            </div>
                            <div className="min-w-0">
                              <div className="text-body-s font-bold text-text truncate">
                                {member.name}
                              </div>
                              <div className="text-caption text-text-muted truncate">
                                {certSummary}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-2.5 text-body-s text-text whitespace-nowrap">
                          {member.roleName}
                        </td>

                        <td className="px-3 py-2.5">
                          <div className="text-body-s text-text whitespace-nowrap">
                            {member.status === "ON_SHIFT"
                              ? "Active shift"
                              : member.status === "INVITED"
                                ? "Invite pending"
                                : member.status === "ACCEPTED"
                                  ? "Onboarding"
                                  : "Not scheduled"}
                          </div>
                          <div className="text-caption text-text-muted whitespace-nowrap">
                            {member.status === "ON_SHIFT" && clockInLabel
                              ? `Clocked in ${clockInLabel}`
                              : member.status === "INVITED" && invitedDate
                                ? `Sent ${invitedDate}`
                                : member.status === "LEAVE"
                                  ? "On leave"
                                  : "Standby"}
                          </div>
                        </td>

                        <td className="pl-3 pr-5 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center h-6 px-2 rounded-[12px] text-caption-bold whitespace-nowrap",
                                statusBadge.cls,
                              )}
                            >
                              {statusBadge.label}
                            </span>

                            {member.status === "INVITED" && member.hireId && (
                              <button
                                type="button"
                                disabled={resendingHireId === member.hireId}
                                onClick={(e) =>
                                  void handleResendInvite(e, member.hireId!, member.name)
                                }
                                title="Resend invite"
                                className="inline-flex items-center gap-1 text-caption-bold text-text-brand hover:underline cursor-pointer disabled:opacity-50"
                              >
                                <Send className="h-3 w-3" />
                                <span>Resend</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: On Shift Now + Certifications (Figma 474:225489 + 474:225521) */}
        <div className="w-full flex flex-col gap-6">
          {/* Card 1: On shift now (Dark Inverse Card) */}
          <div className="rounded-[16px] bg-surface-inverse p-5 flex flex-col gap-4 text-text-inverse">
            <div className="flex items-center justify-between gap-2">
              <span className="text-body-s text-text-inverse-secondary">On shift now</span>
              <span className="text-caption text-text-inverse-muted tnum">{nowTimeLabel}</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-price-xl text-white tnum">{onShiftStaff.length}</span>
              {onShiftStaff.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  {onShiftStaff.slice(0, 6).map((m) => (
                    <span
                      key={m.id}
                      title={m.name}
                      className="h-8 w-8 rounded-full bg-surface-inverse-raised border border-white/15 flex items-center justify-center text-caption-bold text-white"
                    >
                      {getInitials(m.name)}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-accent/40 pt-4 flex flex-col gap-2">
              {shiftCoverage.length === 0 ? (
                <p className="text-caption text-text-inverse-muted">
                  No staff members are currently clocked into a shift.
                </p>
              ) : (
                shiftCoverage.map(([group, names]) => (
                  <div key={group} className="flex items-center justify-between gap-3 text-body-s">
                    <span className="text-text-inverse-secondary shrink-0">{group}</span>
                    <span className="text-white font-semibold truncate text-right">
                      {names.join(" · ")}
                    </span>
                  </div>
                ))
              )}
            </div>

            {store.status === "Busy mode" && (
              <div className="rounded-[16px] bg-surface-inverse-raised p-3 text-caption text-white">
                Busy mode on — consider calling in standby staff if queue time rises.
              </div>
            )}
          </div>

          {/* Card 2: Certifications (Figma 474:225521) */}
          <div className="rounded-[16px] border border-border bg-surface p-5 flex flex-col gap-3">
            <h3 className="font-sans text-[18px] leading-[26px] font-extrabold text-text">
              Certifications
            </h3>

            <div className="flex items-center justify-between gap-2 text-body-s">
              <span className="text-text-secondary">FSSAI FoSTaC</span>
              <span className="font-bold text-text tnum">
                {fostacCount} of {staff.length}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-body-s">
              <span className="text-text-secondary">On shift now</span>
              <span className="font-bold text-text tnum">
                {onShiftStaff.length} of {staff.length}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-body-s">
              <span className="text-text-secondary">Pending invites</span>
              <span
                className={cn(
                  "font-bold tnum",
                  invitedCount > 0 ? "text-info" : "text-success",
                )}
              >
                {invitedCount > 0 ? `${invitedCount} pending` : "None"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-body-s">
              <span className="text-text-secondary">Expiring in 30 days</span>
              <span
                className={cn(
                  "font-bold tnum",
                  expiringMembers.length > 0 ? "text-warning" : "text-success",
                )}
              >
                {expiringMembers.length > 0
                  ? `${expiringMembers.length} · ${expiringMembers[0].name}`
                  : "None"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Exact same InviteStaffDrawer & StaffOnboardingApi.quickInvite as Staff module */}
      <InviteStaffDrawer
        open={isInviteModalOpen}
        onClose={closeInviteModal}
        defaultOutletId={store.id}
        onInvited={({ fullName }) => {
          closeInviteModal();
          setBanner({ text: `Invite sent to ${fullName}.`, tone: "success" });
          void loadStaff(true);
        }}
      />
    </div>
  );
}
