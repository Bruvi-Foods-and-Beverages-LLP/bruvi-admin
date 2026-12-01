"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  StaffModuleHeader,
  StaffTabBar,
} from "@/components/staff/staff-header-and-tabs";
import { StaffApi } from "@/lib/api/staff";
import {
  PermissionAccessLevel,
  PermissionCapability,
  PermissionChangeLogEntry,
} from "@/types/staff";
import { cn } from "@/lib/utils/cn";

const NEXT_LEVEL: Record<PermissionAccessLevel, PermissionAccessLevel> = {
  allowed: "partial",
  partial: "none",
  none: "allowed",
};


function PermissionCellIcon({
  level,
  isChanged,
}: {
  level: PermissionAccessLevel;
  isChanged?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 w-6 items-center justify-center rounded-full transition-all",
        level === "allowed" && "bg-success-surface text-success",
        level === "partial" && "bg-warning-surface text-warning",
        level === "none" && "border border-border-input bg-surface text-transparent",
        isChanged && "ring-2 ring-primary ring-offset-1",
      )}
    >
      {level === "allowed" && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
      {level === "partial" && (
        <span className="text-caption-bold leading-none">–</span>
      )}
    </span>
  );
}

export function PermissionsMatrixView() {
  const router = useRouter();
  const [roleColumns, setRoleColumns] = React.useState<
    Array<{ id: string; label: string }>
  >([]);
  const [capabilities, setCapabilities] = React.useState<
    Array<PermissionCapability & { showArea?: boolean }>
  >([]);
  const [changeLog, setChangeLog] = React.useState<PermissionChangeLogEntry[]>([]);
  const [changedKeys, setChangedKeys] = React.useState<string[]>([]);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const loadMatrix = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await StaffApi.getPermissionsMatrix();
      setRoleColumns((res.roles ?? []).map((r) => ({ id: r.id, label: r.name })));
      const seenAreas = new Set<string>();
      setCapabilities(
        (res.capabilities ?? []).map((c) => {
          const showArea = !seenAreas.has(c.area);
          seenAreas.add(c.area);
          return {
            id: c.id,
            area: c.area,
            showArea,
            label: c.label,
            subtitle: c.subtitle ?? undefined,
            sensitive: c.is_sensitive,
            levelsByRole: Object.fromEntries(
              (res.assignments ?? [])
                .filter((a) => a.capability_id === c.id)
                .map((a) => [a.role_id, a.access_level]),
            ),
          };
        }),
      );
      setChangeLog(
        (res.changeLog ?? []).map((l) => ({
          id: l.id,
          timestamp: l.created_at,
          actor: l.actor_name,
          summary: l.summary,
        })),
      );
      setChangedKeys([]);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load the permissions");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadMatrix();
  }, [loadMatrix]);

  const handleCycleCell = (capId: string, roleId: string) => {
    setCapabilities((prev) =>
      prev.map((cap) => {
        if (cap.id !== capId) return cap;
        const curr = cap.levelsByRole[roleId] ?? "none";
        return {
          ...cap,
          levelsByRole: { ...cap.levelsByRole, [roleId]: NEXT_LEVEL[curr] },
        };
      }),
    );
    const key = `${capId}::${roleId}`;
    setChangedKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const handleSave = async () => {
    if (changedKeys.length === 0 || isSaving) return;
    setIsSaving(true);
    const updates = changedKeys.map((key) => {
      const [capabilityId, roleId] = key.split("::");
      const cap = capabilities.find((c) => c.id === capabilityId);
      const accessLevel = cap?.levelsByRole[roleId] ?? "none";
      return { capabilityId, roleId, accessLevel };
    });

    try {
      await StaffApi.savePermissionsMatrix(updates);
      showToast(`Saved ${updates.length} permission change(s)`);
      await loadMatrix();
    } catch (err) {
      // Unsaved changes stay highlighted so they can be saved again.
      showToast(err instanceof Error ? err.message : "Could not save the changes");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <StaffModuleHeader
        overline="Staff / Permissions"
        title="Permissions"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => router.push("/settings/audit-logs")}
              className="px-4"
            >
              View audit log
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              disabled={changedKeys.length === 0 || isSaving}
              onClick={handleSave}
              className="px-4"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
          </>
        }
      />

      <StaffTabBar active="permissions" />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="cursor-pointer text-text-inverse-muted hover:text-text-inverse"
          >
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      <Card className="flex flex-col overflow-hidden rounded-[16px]">
        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="flex flex-wrap items-center gap-5 text-caption text-text-secondary">
            <span className="inline-flex items-center gap-2">
              <PermissionCellIcon level="allowed" /> Allowed
            </span>
            <span className="inline-flex items-center gap-2">
              <PermissionCellIcon level="partial" /> Partial / needs approval
            </span>
            <span className="inline-flex items-center gap-2">
              <PermissionCellIcon level="none" /> Not allowed
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-4 w-1 rounded-full bg-warning" /> Sensitive ·
              logged, needs PIN
            </span>
          </div>
          {changedKeys.length > 0 && (
            <span className="inline-flex items-center rounded-[12px] bg-surface-brand px-3 py-1 text-caption-bold text-primary tnum">
              {changedKeys.length} unsaved change
              {changedKeys.length > 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Matrix Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse">
            <thead>
              <tr className="border-b border-border bg-background-subtle/70 text-left">
                <th className="px-5 py-3 text-overline uppercase text-text-muted">
                  AREA
                </th>
                <th className="px-4 py-3 text-overline uppercase text-text-muted">
                  CAPABILITY
                </th>
                {roleColumns.map((col) => (
                  <th
                    key={col.id}
                    className="px-2 py-3 text-center text-caption-bold text-text"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={12} className="px-5 py-3.5">
                      <Skeleton className="h-9 w-full rounded-[12px]" />
                    </td>
                  </tr>
                ))
              ) : loadError ? (
                <tr>
                  <td colSpan={12} className="px-5 py-6 text-body-s text-error">
                    {loadError}{" "}
                    <button type="button" onClick={() => void loadMatrix()} className="text-label-semi text-primary hover:underline">
                      Retry
                    </button>
                  </td>
                </tr>
              ) : (
                capabilities.map((cap) => (
                  <tr key={cap.id} className="hover:bg-background-subtle/40">
                    <td className="px-5 py-3 text-overline uppercase text-text-muted">
                      {cap.showArea ? cap.area : ""}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {cap.sensitive && (
                          <span
                            aria-hidden
                            className="h-4 w-1 shrink-0 rounded-full bg-warning"
                          />
                        )}
                        <div>
                          <span
                            className={cn(
                              "text-body-s",
                              cap.sensitive
                                ? "text-label-semi text-text"
                                : "text-text",
                            )}
                          >
                            {cap.label}
                          </span>
                          {cap.subtitle && (
                            <span className="ml-2 text-caption text-text-muted">
                              {cap.subtitle}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    {roleColumns.map((col) => {
                      const level = cap.levelsByRole[col.id] ?? "none";
                      const isChanged = changedKeys.includes(
                        `${cap.id}::${col.id}`,
                      );
                      return (
                        <td key={col.id} className="px-2 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleCycleCell(cap.id, col.id)}
                            title="Click to cycle: Allowed → Partial → Not allowed"
                            className="inline-flex cursor-pointer items-center justify-center rounded-full p-1 hover:bg-background-subtle"
                          >
                            <PermissionCellIcon
                              level={level}
                              isChanged={isChanged}
                            />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Change Log Footer */}
        <div className="flex flex-col justify-between gap-4 border-t border-border bg-background-subtle/50 px-5 py-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-4 text-caption">
                <span className="text-overline uppercase text-text-muted">
                  CHANGE LOG
                </span>
              </div>
              {changeLog.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center gap-4 text-caption"
                >
                  <span className="w-28 text-text-muted tnum">
                    {entry.timestamp}
                  </span>
                  <span className="text-label-semi text-text">
                    {entry.actor} · {entry.summary}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Link
            href="/settings/audit-logs"
            className="shrink-0 text-caption-bold text-primary hover:underline"
          >
            Full audit log →
          </Link>
        </div>
      </Card>
    </div>
  );
}
