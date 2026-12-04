"use client";

import * as React from "react";
import { useStaffEvents } from "@/hooks/use-staff-events";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffAvatar } from "@/components/staff/staff-avatar";
import { InviteStaffDrawer } from "@/components/staff/invite-staff-drawer";
import {
  StaffModuleHeader,
  StaffTabBar,
} from "@/components/staff/staff-header-and-tabs";
import { StaffKpiStrip } from "@/components/staff/staff-kpi-strip";
import { StaffApi, StaffRoleApiRow } from "@/lib/api/staff";
import { StaffManagementApi } from "@/lib/api/staff-management";
import { StaffOnboardingApi, type HireableStore } from "@/lib/api/staff-onboarding";
import { StaffMember, StaffStatus } from "@/types/staff";
import { cn } from "@/lib/utils/cn";

const STATUS_BADGE: Record<StaffStatus, { label: string; className: string; hasOrangeTick?: boolean }> = {
  ON_SHIFT: { label: "On shift", className: "bg-success-surface text-success" },
  OFF: { label: "Off", className: "bg-gray-100 text-text-secondary" },
  LEAVE: { label: "Leave", className: "bg-warning-surface text-warning" },
  INVITED: { label: "Invited", className: "bg-info-surface text-info" },
  ACCEPTED: { label: "Accepted", className: "bg-warning-surface text-warning", hasOrangeTick: true },
};

const SIMPLE_CERT_OPTIONS = [
  { code: "FOOD_SAFETY", title: "Food safety" },
  { code: "FIRST_AID", title: "First aid" },
];

function formatShortDate(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatClockTime(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: false });
}

export function PeopleDirectoryView() {
  const router = useRouter();
  const [members, setMembers] = React.useState<StaffMember[]>([]);
  const [rolesList, setRolesList] = React.useState<StaffRoleApiRow[]>([]);
  const [networkStores, setNetworkStores] = React.useState<HireableStore[]>([]);
  const [kpis, setKpis] = React.useState({
    onShiftNow: 0,
    totalStaff: 0,
    openShifts: 0,
    openShiftsStores: "All stores staffed",
    certificationsExpiring: 0,
    expiringCertsDetail: "Within 30 days",
    onLeave: 0,
    invited: 0,
    accepted: 0,
  });
  const [totalCount, setTotalCount] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [storeFilter, setStoreFilter] = React.useState("ALL");
  const [roleFilter, setRoleFilter] = React.useState("ALL");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [certExpiringOnly, setCertExpiringOnly] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [page, setPage] = React.useState(1);
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [resendingHireId, setResendingHireId] = React.useState<string | null>(null);
  const [certModalMember, setCertModalMember] = React.useState<StaffMember | null>(null);
  const [certTitle, setCertTitle] = React.useState("Food safety");
  const [certExpiresAt, setCertExpiresAt] = React.useState("");
  const [savingCert, setSavingCert] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  React.useEffect(() => {
    StaffApi.listRoles()
      .then((res) => {
        if (res?.roles) setRolesList(res.roles);
      })
      .catch(() => { });
    StaffOnboardingApi.listStores()
      .then((res) => {
        if (res?.stores) setNetworkStores(res.stores);
      })
      .catch(() => { });
  }, []);

  /** `quiet` (live updates) refreshes in place, without the loading skeleton. */
  const loadDirectory = React.useCallback(async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await StaffApi.listStaff({
        search: search || undefined,
        store: storeFilter !== "ALL" ? storeFilter : undefined,
        roleId: roleFilter !== "ALL" ? roleFilter : undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        certExpiring: certExpiringOnly || undefined,
        page,
        limit: 25,
      });

      setMembers(
        (res.staff ?? []).map((s) => {
          const isPending =
            typeof s.isPendingOnboarding === "boolean"
              ? s.isPendingOnboarding
              : s.status === "INVITED" || s.status === "ACCEPTED";
          const invitedDate = formatShortDate(s.invitedAt);
          const clockTime = formatClockTime(s.clockedInAt);
          const statusMeta =
            s.status === "INVITED"
              ? invitedDate
                ? `Invite sent ${invitedDate}`
                : "Invite sent"
              : s.status === "ACCEPTED"
                ? "Accepted · Complete onboarding"
                : s.status === "ON_SHIFT" && clockTime
                  ? `${s.empCode} · clocked in ${clockTime}`
                  : s.empCode;

          return {
            id: s.id,
            empCode: s.empCode,
            name: s.name,
            initials:
              s.name
                .split(/\s+/)
                .map((p) => p[0]?.toUpperCase() ?? "")
                .join("")
                .slice(0, 2) || "ST",
            avatarTone: "sky",
            roleId: s.roleId,
            roleName: s.roleName,
            storeId: s.storeId ?? "unassigned",
            storeName: s.storeName,
            status: s.status,
            statusMeta,
            hireId: s.hireId ?? null,
            invitedAt: s.invitedAt ?? null,
            acceptedAt: s.acceptedAt ?? null,
            clockedInAt: s.clockedInAt ?? null,
            phoneMasked: s.phoneMasked,
            certifications: (s.certifications ?? []).map((c) => ({
              id: c.id,
              code: c.code,
              label: c.label,
              status: c.status,
              expiresAt: c.expiresAt ?? null,
            })),
            joinedLabel: isPending
              ? "—"
              : s.joinedAt
                ? new Date(s.joinedAt).toLocaleDateString("en-IN", {
                  month: "short",
                  year: "numeric",
                })
                : "—",
            isPendingOnboarding: isPending,
          };
        }),
      );
      setKpis({
        onShiftNow: res.kpis.onShiftNow,
        totalStaff: res.kpis.totalStaff,
        openShifts: res.kpis.openShifts,
        openShiftsStores: res.kpis.openShiftsStores ?? "All stores staffed",
        certificationsExpiring: res.kpis.certificationsExpiring,
        expiringCertsDetail: res.kpis.expiringCertsDetail ?? "Within 30 days",
        onLeave: res.kpis.onLeave,
        invited: res.kpis.invited,
        accepted: res.kpis.accepted ?? 0,
      });
      setTotalCount(res.total);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load staff directory",
      );
      setMembers([]);
    } finally {
      setIsLoading(false);
    }
  }, [search, storeFilter, roleFilter, statusFilter, certExpiringOnly, page]);

  // Clock-ins, new hires accepting, documents and other admins' edits show up live.
  useStaffEvents(() => void loadDirectory(true));

  React.useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const stores = React.useMemo(() => {
    if (networkStores.length > 0) {
      return networkStores.map((s) => s.name);
    }
    return Array.from(
      new Set(members.map((m) => m.storeName).filter((s) => s !== "Unassigned")),
    );
  }, [networkStores, members]);

  const handleResendInvite = async (e: React.MouseEvent, hireId: string, name: string) => {
    e.stopPropagation();
    setResendingHireId(hireId);
    try {
      await StaffOnboardingApi.resendInvite(hireId);
      showToast(`Invite resent to ${name}`);
      await loadDirectory(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not resend invite");
    } finally {
      setResendingHireId(null);
    }
  };

  const handleAddCertification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certModalMember) return;
    setSavingCert(true);
    try {
      const preset = SIMPLE_CERT_OPTIONS.find((c) => c.title === certTitle);
      await StaffApi.addStaffCertification(certModalMember.id, {
        code: preset?.code,
        title: certTitle,
        expiresAt: certExpiresAt || null,
      });
      showToast(`Added ${certTitle} for ${certModalMember.name}`);
      setCertModalMember(null);
      setCertExpiresAt("");
      await loadDirectory(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add certification");
    } finally {
      setSavingCert(false);
    }
  };

  const allSelected =
    members.length > 0 && members.every((m) => selectedIds.includes(m.id));

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : members.map((m) => m.id));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleClearFilters = () => {
    setSearch("");
    setStoreFilter("ALL");
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setCertExpiringOnly(false);
    setPage(1);
  };

  const handleExportCsv = () => {
    window.open(StaffApi.getExportUrl(), "_blank");
  };

  const handleBulkDeactivate = async () => {
    if (selectedIds.length === 0) return;
    try {
      await StaffApi.bulkAction({ userIds: selectedIds, action: "DEACTIVATE" });
      showToast(`Deactivated ${selectedIds.length} staff member(s)`);
      setSelectedIds([]);
      await loadDirectory();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Bulk update failed");
    }
  };

  const pageStart = totalCount === 0 ? 0 : (page - 1) * 25 + 1;
  const pageEnd = Math.min(page * 25, totalCount);

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      <StaffModuleHeader
        overline="Staff / People"
        title="Staff"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={handleExportCsv}
              className="gap-1.5"
            >
              <BruviIcon name="download" size="inline" className="text-text-muted" />
              <span>Export</span>
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => setInviteOpen(true)}
              className="gap-1.5"
            >
              <span>Invite staff</span>
            </Button>
          </>
        }
      />

      <StaffTabBar active="people" />

      {toastMsg && (
        <div className="rounded-[12px] bg-gray-900 text-white px-4 py-2.5 text-[13px] font-medium flex items-center justify-between shadow-floating">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-text-inverse-muted hover:text-white cursor-pointer"
          >
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-[12px] border border-error/30 bg-error-surface px-4 py-3 text-[13px] text-error flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <Button
            type="button"
            variant="workspace"
            size="sm"
            onClick={() => void loadDirectory()}
          >
            Retry
          </Button>
        </div>
      )}

      <StaffKpiStrip
        onShiftCount={kpis.onShiftNow}
        totalStaff={kpis.totalStaff}
        storesCount={Math.max(stores.length, 1)}
        openShiftsCount={kpis.openShifts}
        openShiftsStores={kpis.openShiftsStores}
        expiringCertsCount={kpis.certificationsExpiring}
        expiringCertsDetail={kpis.expiringCertsDetail}
        onLeaveCount={kpis.onLeave}
        invitedCount={kpis.invited}
        acceptedCount={kpis.accepted}
      />

      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden flex flex-col">
        {/* Filter Toolbar */}
        <div className="px-4 py-3.5 border-b border-border flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <BruviIcon
              name="search"
              size="inline"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, phone or staff ID"
              className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-background-subtle border border-transparent focus:border-focus focus:bg-white text-[13px] text-text placeholder:text-gray-400 outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative inline-flex items-center">
              <select
                aria-label="Filter by store"
                value={storeFilter}
                onChange={(e) => {
                  setStoreFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 appearance-none pl-3 pr-7 rounded-[10px] border border-primary bg-surface-brand/40 text-[12px] font-bold text-text cursor-pointer outline-none"
              >
                <option value="ALL">
                  {stores.length > 0 ? `Store: All ${stores.length}` : "Store: All"}
                </option>
                {stores.map((s) => (
                  <option key={s} value={s}>
                    Store: {s}
                  </option>
                ))}
              </select>
              <BruviIcon
                name="chevron-down"
                size={14}
                className="pointer-events-none absolute right-2 text-text-secondary"
              />
            </div>

            <div className="relative inline-flex items-center">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 appearance-none pl-3 pr-7 rounded-[10px] border border-border-input bg-white text-[12px] font-bold text-text cursor-pointer outline-none hover:bg-background-subtle"
              >
                <option value="ALL">Role: All</option>
                {rolesList.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <BruviIcon
                name="chevron-down"
                size={14}
                className="pointer-events-none absolute right-2 text-text-secondary"
              />
            </div>

            <div className="relative inline-flex items-center">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 appearance-none pl-3 pr-7 rounded-[10px] border border-border-input bg-white text-[12px] font-bold text-text cursor-pointer outline-none hover:bg-background-subtle"
              >
                <option value="ALL">Status: Any</option>
                <option value="ON_SHIFT">On shift</option>
                <option value="OFF">Off</option>
                <option value="LEAVE">Leave</option>
                <option value="INVITED">Invited</option>
                <option value="ACCEPTED">Accepted</option>
              </select>
              <BruviIcon
                name="chevron-down"
                size={14}
                className="pointer-events-none absolute right-2 text-text-secondary"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setCertExpiringOnly((v) => !v);
                setPage(1);
              }}
              className={cn(
                "h-9 px-3 rounded-[10px] border text-[12px] font-bold cursor-pointer transition-colors",
                certExpiringOnly
                  ? "border-warning bg-warning-surface text-warning"
                  : "border-border-input bg-white text-text hover:bg-background-subtle",
              )}
            >
              Cert expiring
            </button>

            <button
              type="button"
              onClick={handleClearFilters}
              className="px-2 py-1 text-[12px] font-bold text-primary hover:underline cursor-pointer"
            >
              Clear
            </button>

            <span className="text-[12px] font-medium text-text-muted pl-1 tnum">
              {totalCount} people
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="w-12 py-3 pl-4 pr-2">
                  <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                </th>
                <th className="py-3 px-3">Name</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Store</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Phone</th>
                <th className="py-3 px-3">Certifications</th>
                <th className="py-3 px-3">Joined</th>
                <th className="w-10 py-3 pr-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={9} className="py-3.5 px-4">
                      <Skeleton className="h-9 w-full rounded-[8px]" />
                    </td>
                  </tr>
                ))
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-[14px] font-semibold text-text">
                        No staff members found
                      </span>
                      <span className="text-[12px] text-text-muted">
                        Invite staff members or adjust your filters.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                members.map((member) => {
                  const isSelected = selectedIds.includes(member.id);
                  const badge = STATUS_BADGE[member.status] ?? STATUS_BADGE.OFF;
                  const isInvitedOrAccepted =
                    member.status === "INVITED" || member.status === "ACCEPTED";
                  const rowHref =
                    member.status === "ACCEPTED" && member.hireId
                      ? `/staff/new?hire=${member.hireId}`
                      : member.status === "INVITED" && member.hireId
                        ? `/staff/onboarding?hire=${member.hireId}`
                        : `/staff/${member.id}`;

                  return (
                    <tr
                      key={member.id}
                      onClick={() => router.push(rowHref)}
                      className={cn(
                        "transition-colors cursor-pointer",
                        isSelected
                          ? "bg-surface-brand/70 hover:bg-surface-brand"
                          : "bg-white hover:bg-background-subtle",
                      )}
                    >
                      <td
                        className="py-3.5 pl-4 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleOne(member.id)}
                        />
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <StaffAvatar
                            initials={member.initials}
                            tone={member.avatarTone}
                            dashed={isInvitedOrAccepted}
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="font-sans text-[13px] leading-5 font-bold text-text truncate">
                              {member.name}
                            </span>
                            <span className="font-sans text-[11px] leading-4 text-text-muted truncate tnum">
                              {member.statusMeta}
                              {member.status === "INVITED" && member.hireId && (
                                <>
                                  {" · "}
                                  <button
                                    type="button"
                                    disabled={resendingHireId === member.hireId}
                                    onClick={(e) =>
                                      void handleResendInvite(e, member.hireId!, member.name)
                                    }
                                    className="font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50"
                                  >
                                    {resendingHireId === member.hireId ? "Sending…" : "Resend"}
                                  </button>
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[13px] font-medium text-text">
                        {member.roleName}
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary">
                        {member.storeName}
                      </td>
                      <td className="py-3.5 px-3">
                        <Badge
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0",
                            badge.className,
                          )}
                        >
                          {badge.hasOrangeTick && (
                            <Check className="h-3 w-3 stroke-[2.5] text-warning" />
                          )}
                          <span>{badge.label}</span>
                        </Badge>
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary tnum whitespace-nowrap">
                        <PhoneCell staffId={member.id} masked={member.phoneMasked} />
                      </td>
                      <td className="py-3.5 px-3">
                        {member.isPendingOnboarding ? (
                          <span className="text-[12px] text-text-muted">
                            Pending onboarding
                          </span>
                        ) : member.certifications.length === 0 ? (
                          <span className="text-[12px] text-text-muted">—</span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {member.certifications.map((cert) => {
                              const expDate =
                                cert.status === "expiring" || cert.status === "expired"
                                  ? formatShortDate(cert.expiresAt)
                                  : null;
                              return (
                                <span
                                  key={cert.id}
                                  className={cn(
                                    "inline-flex items-center rounded-[6px] px-2 py-0.5 text-[11px] font-semibold",
                                    cert.status === "expiring" || cert.status === "expired"
                                      ? "bg-warning-surface text-warning"
                                      : "bg-gray-100 text-text-secondary",
                                  )}
                                >
                                  {expDate ? `${cert.label} · exp ${expDate}` : cert.label}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-muted tnum whitespace-nowrap">
                        {member.joinedLabel}
                      </td>
                      <td
                        className="py-3.5 pr-4 relative"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label={`Actions for ${member.name}`}
                          onClick={() =>
                            setOpenMenuId((cur) =>
                              cur === member.id ? null : member.id,
                            )
                          }
                          className="h-8 w-8 rounded-[8px] flex items-center justify-center text-text-muted hover:bg-gray-100 hover:text-text cursor-pointer"
                        >
                          <BruviIcon name="more-vertical" size="inline" />
                        </button>
                        {openMenuId === member.id && (
                          <div className="absolute right-4 top-11 z-20 w-48 rounded-[12px] border border-border bg-white shadow-floating py-1.5 text-[13px]">
                            <Link
                              href={rowHref}
                              className="block px-3.5 py-2 font-semibold text-text hover:bg-background-subtle"
                            >
                              {member.status === "ACCEPTED" && member.hireId
                                ? "Complete onboarding"
                                : "View profile"}
                            </Link>
                            {!member.isPendingOnboarding && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setCertModalMember(member);
                                }}
                                className="w-full text-left px-3.5 py-2 font-medium text-text-secondary hover:bg-background-subtle cursor-pointer"
                              >
                                Add certification
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                router.push("/staff/shifts");
                              }}
                              className="w-full text-left px-3.5 py-2 font-medium text-text-secondary hover:bg-background-subtle cursor-pointer"
                            >
                              Assign shift
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-border bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-[12px]">
            {selectedIds.length > 0 ? (
              <>
                <span className="font-bold text-text tnum">
                  {selectedIds.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => router.push("/staff/shifts")}
                  className="font-bold text-primary hover:underline cursor-pointer"
                >
                  Assign shift
                </button>
                <button
                  type="button"
                  onClick={() => void handleBulkDeactivate()}
                  className="font-bold text-error hover:underline cursor-pointer"
                >
                  Deactivate
                </button>
              </>
            ) : (
              <span className="text-text-muted">
                Select rows for bulk shift or status actions
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-[12px] text-text-muted tnum">
            <span>
              {pageStart}–{pageEnd} of {totalCount}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 w-8 rounded-full border border-border bg-white flex items-center justify-center text-text-secondary hover:bg-background-subtle disabled:opacity-40 cursor-pointer"
              >
                <BruviIcon name="chevron-left" size={14} />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={pageEnd >= totalCount}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 w-8 rounded-full border border-border bg-white flex items-center justify-center text-text-secondary hover:bg-background-subtle disabled:opacity-40 cursor-pointer"
              >
                <BruviIcon name="chevron" size={14} />
              </button>
            </div>
          </div>
        </div>
      </Card>

      <InviteStaffDrawer
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={({ fullName }) => {
          setInviteOpen(false);
          showToast(`Invite sent to ${fullName}`);
          void loadDirectory();
        }}
      />

      {certModalMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0F2340]/35"
            onClick={() => setCertModalMember(null)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleAddCertification}
            className="relative z-10 w-full max-w-[400px] rounded-[16px] border border-border bg-white p-6 shadow-2xl space-y-4"
          >
            <div>
              <h3 className="font-display text-[17px] font-extrabold text-text">
                Add certification
              </h3>
              <p className="text-[12px] text-text-muted mt-0.5">
                Assign a certification for {certModalMember.name}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cert-title-select"
                className="block text-[12px] font-bold text-text"
              >
                Certification
              </label>
              <select
                id="cert-title-select"
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none focus:border-focus"
              >
                {SIMPLE_CERT_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.title}>
                    {opt.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cert-expiry-date"
                className="block text-[12px] font-bold text-text"
              >
                Expiry date (optional)
              </label>
              <input
                id="cert-expiry-date"
                type="date"
                value={certExpiresAt}
                onChange={(e) => setCertExpiresAt(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] text-text outline-none focus:border-focus"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="workspace"
                size="compact"
                onClick={() => setCertModalMember(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="default"
                size="compact"
                disabled={savingCert}
              >
                {savingCert ? "Saving…" : "Save certification"}
              </Button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}

/**
 * Masked phone with an eye button. The full number is fetched only when asked for
 * (each reveal is recorded on the server) and hidden again with the same button.
 */
function PhoneCell({ staffId, masked }: { staffId: string; masked: string }) {
  const [full, setFull] = React.useState<string | null>(null);
  const [shown, setShown] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  const toggle = async (event: React.MouseEvent) => {
    // The row opens the profile; this button only reveals.
    event.stopPropagation();
    if (shown) {
      setShown(false);
      return;
    }
    if (full) {
      setShown(true);
      return;
    }
    setLoading(true);
    setFailed(false);
    try {
      const res = await StaffManagementApi.revealPhone(staffId);
      setFull(res.phone);
      setShown(true);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const hasNumber = masked !== "—";
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn(failed && "text-error")}>
        {failed ? "Couldn’t load" : shown && full ? full : masked}
      </span>
      {hasNumber && (
        <button
          type="button"
          onClick={toggle}
          disabled={loading}
          aria-label={shown ? "Hide phone number" : "Show phone number"}
          aria-pressed={shown}
          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-background-subtle hover:text-text disabled:cursor-wait disabled:opacity-60"
        >
          <BruviIcon name={shown ? "eye-off" : "eye"} size={14} />
        </button>
      )}
    </span>
  );
}
