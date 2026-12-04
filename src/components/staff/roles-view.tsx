"use client";

import * as React from "react";
import { useStaffCatalog } from "@/lib/api/staff-catalog";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Minus, X } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffAvatar } from "@/components/staff/staff-avatar";
import {
  StaffModuleHeader,
  StaffTabBar,
} from "@/components/staff/staff-header-and-tabs";
import { StaffApi, StaffRoleApiRow } from "@/lib/api/staff";
import { StaffAppKey, StaffRole, StaffScope } from "@/types/staff";
import { cn } from "@/lib/utils/cn";

const TONES = ["sky", "matcha", "cream", "coffee"] as const;

/** A role row from the API, with its real members and key permissions. */
function mapRow(r: StaffRoleApiRow): StaffRole {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    scope: r.scope,
    defaultApps: (r.default_apps as StaffAppKey[]) ?? ["Staff app"],
    memberCount: r.member_count ?? 0,
    totalPermissionsCount: r.total_permissions_count ?? 0,
    keyPermissions: (r.key_permissions ?? []).map((k) => ({
      label: k.label,
      level: k.level,
      sensitive: k.sensitive,
    })),
    memberPreviews: (r.member_previews ?? []).map((m, i) => ({ initials: m.initials, tone: TONES[i % TONES.length] })),
    membersSummary: r.members_summary ?? "No one has this role yet",
  };
}

export function RolesView() {
  // Default apps are stored by label; the choices come from the backend's app catalog.
  const catalog = useStaffCatalog();
  const allApps = (catalog?.apps ?? []).map((a) => a.label as StaffAppKey);
  const router = useRouter();
  const [roles, setRoles] = React.useState<StaffRole[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [selectedId, setSelectedId] = React.useState<string>("");
  const [newRoleOpen, setNewRoleOpen] = React.useState(false);
  const [newRoleName, setNewRoleName] = React.useState("");
  const [newRoleDesc, setNewRoleDesc] = React.useState("");
  const [newRoleScope, setNewRoleScope] = React.useState<StaffScope>("Store");
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const [loadError, setLoadError] = React.useState<string | null>(null);

  const loadRoles = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await StaffApi.listRoles();
      const mapped = (res.roles ?? []).map(mapRow);
      setRoles(mapped);
      setSelectedId((prev) => (mapped.some((r) => r.id === prev) ? prev : mapped[0]?.id ?? ""));
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load roles");
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const selectedRole =
    roles.find((r) => r.id === selectedId) ?? roles[0] ?? null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const handleToggleDefaultApp = async (app: StaffAppKey) => {
    if (!selectedRole) return;
    const has = selectedRole.defaultApps.includes(app);
    const nextApps = has
      ? selectedRole.defaultApps.filter((a) => a !== app)
      : [...selectedRole.defaultApps, app];
    if (nextApps.length === 0) {
      showToast("A role needs at least one app");
      return;
    }
    try {
      await StaffApi.updateRole(selectedRole.id, { defaultApps: nextApps });
      setRoles((prev) =>
        prev.map((r) => (r.id === selectedRole.id ? { ...r, defaultApps: nextApps } : r)),
      );
      showToast(`Updated default apps for ${selectedRole.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update the role");
    }
  };

  const handleDuplicate = async () => {
    if (!selectedRole) return;
    try {
      const created = await StaffApi.duplicateRole(selectedRole.id);
      await loadRoles();
      if (created?.id) setSelectedId(created.id);
      showToast(`Duplicated "${selectedRole.name}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not duplicate the role");
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    try {
      const created = await StaffApi.createRole({
        name: newRoleName.trim(),
        description: newRoleDesc.trim(),
        scope: newRoleScope,
        defaultApps: [newRoleScope === "HQ" ? "HQ Admin" : "Staff app"],
      });
      await loadRoles();
      if (created?.id) setSelectedId(created.id);
      setNewRoleName("");
      setNewRoleDesc("");
      setNewRoleOpen(false);
      showToast(`Created role "${newRoleName.trim()}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not create the role");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <StaffModuleHeader
        overline="Staff / Roles"
        title="Roles"
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => router.push("/staff/permissions")}
              className="px-4"
            >
              Compare roles
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => setNewRoleOpen(true)}
              className="px-4"
            >
              New role
            </Button>
          </>
        }
      />

      <StaffTabBar active="roles" />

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

      {/* 2-Column Layout: 720px table + 16px gap + 400px inspector */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="overflow-hidden rounded-[16px]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse">
              <thead>
                <tr className="border-b border-border bg-background-subtle/70 text-left">
                  <th className="px-5 py-3 text-overline uppercase text-text-muted tnum">
                    ROLE · {roles.length}
                  </th>
                  <th className="px-4 py-3 text-overline uppercase text-text-muted">
                    SCOPE
                  </th>
                  <th className="px-4 py-3 text-overline uppercase text-text-muted">
                    DEFAULT APPS
                  </th>
                  <th className="px-5 py-3 text-right text-overline uppercase text-text-muted">
                    MEMBERS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={4} className="px-5 py-3.5">
                        <Skeleton className="h-9 w-full rounded-[12px]" />
                      </td>
                    </tr>
                  ))
                ) : loadError ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-6 text-body-s text-error">
                      {loadError}{" "}
                      <button type="button" onClick={() => void loadRoles()} className="text-label-semi text-primary hover:underline">
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : roles.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-6 text-body-s text-text-secondary">
                      No roles yet.
                    </td>
                  </tr>
                ) : (
                  roles.map((role) => {
                    const isSelected = selectedRole?.id === role.id;
                    return (
                      <tr
                        key={role.id}
                        onClick={() => setSelectedId(role.id)}
                        className={cn(
                          "cursor-pointer transition-colors",
                          isSelected
                            ? "border-l-[3px] border-l-primary bg-surface-brand/70"
                            : "hover:bg-background-subtle/50",
                        )}
                      >
                        <td className="px-5 py-3.5">
                          <p className="text-label-semi text-text">
                            {role.name}
                          </p>
                          <p className="mt-0.5 text-caption text-text-secondary">
                            {role.description}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-body-s text-text-secondary">
                          {role.scope}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {role.defaultApps.map((app) => (
                              <span
                                key={app}
                                className="inline-flex items-center rounded-[8px] border border-border bg-background-subtle px-2 py-0.5 text-caption text-text-secondary"
                              >
                                {app}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2 text-label-semi text-text tnum">
                            <span>{role.memberCount}</span>
                            <ChevronRight className="h-4 w-4 text-text-muted" />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Right Role Inspector (400px) */}
        {selectedRole && (
          <Card className="sticky top-4 flex flex-col gap-5 rounded-[16px] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-overline uppercase text-text-muted">
                  {selectedRole.scope.toUpperCase()} ROLE
                </p>
                <h2 className="mt-1 text-heading-s text-text">
                  {selectedRole.name}
                </h2>
                <p className="mt-1 text-body-s text-text-secondary">
                  {selectedRole.description} · {selectedRole.memberCount} members
                  across 12 stores.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId("")}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-text-muted hover:bg-background-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Default Apps */}
            <div className="space-y-2.5">
              <p className="text-overline uppercase text-text-muted">
                DEFAULT APPS
              </p>
              <div className="flex flex-wrap gap-2">
                {allApps.map((app) => {
                  const active = selectedRole.defaultApps.includes(app);
                  return (
                    <button
                      key={app}
                      type="button"
                      onClick={() => handleToggleDefaultApp(app)}
                      className={cn(
                        "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[12px] border px-3 text-caption-bold transition-colors",
                        active
                          ? "border-primary bg-surface-brand text-primary"
                          : "border-border bg-surface text-text-secondary hover:bg-background-subtle",
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      <span>{app}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Key Permissions */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-overline uppercase text-text-muted">
                  KEY PERMISSIONS
                </p>
                <Link
                  href="/staff/permissions"
                  className="text-caption-bold text-primary hover:underline tnum"
                >
                  {selectedRole.totalPermissionsCount} of 22 · Matrix →
                </Link>
              </div>
              <div className="space-y-2">
                {selectedRole.keyPermissions.map((perm) => (
                  <div
                    key={perm.label}
                    className="flex items-center justify-between gap-2 text-body-s"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {perm.level === "allowed" && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-success" />
                      )}
                      {perm.level === "partial" && (
                        <Minus className="h-3.5 w-3.5 shrink-0 text-warning" />
                      )}
                      {perm.level === "none" && (
                        <X className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                      )}
                      <span
                        className={cn(
                          "truncate",
                          perm.level === "none"
                            ? "text-text-muted"
                            : "text-text",
                        )}
                      >
                        {perm.label}
                      </span>
                    </div>
                    {perm.sensitive && (
                      <span className="inline-flex shrink-0 items-center rounded-[8px] bg-warning-surface px-2 py-0.5 text-caption-bold text-warning">
                        Sensitive
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Members */}
            <div className="space-y-2.5">
              <p className="text-overline uppercase text-text-muted tnum">
                MEMBERS · {selectedRole.memberCount}
              </p>
              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-1.5">
                  {selectedRole.memberPreviews.map((m) => (
                    <StaffAvatar
                      key={m.initials}
                      initials={m.initials}
                      tone={m.tone}
                      size="sm"
                    />
                  ))}
                  {selectedRole.memberCount > 3 && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background-subtle text-caption-bold text-text-secondary tnum">
                      +{selectedRole.memberCount - 3}
                    </span>
                  )}
                </div>
                <span className="truncate text-caption text-text-secondary">
                  {selectedRole.membersSummary}
                </span>
              </div>
            </div>

            {/* Footer actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Button
                type="button"
                variant="workspace"
                size="default"
                onClick={handleDuplicate}
                className="h-11"
              >
                Duplicate
              </Button>
              <Button
                type="button"
                variant="default"
                size="default"
                onClick={() => router.push("/staff/permissions")}
                className="h-11"
              >
                Edit permissions
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* New Role Modal */}
      {newRoleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inverse/45 p-4 backdrop-blur-[2px]">
          <Card variant="modal" className="flex flex-col gap-4 rounded-[24px] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-heading-s text-text">Create role</h2>
              <button
                type="button"
                onClick={() => setNewRoleOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] text-text-muted hover:bg-background-subtle"
              >
                <BruviIcon name="close" size="inline" />
              </button>
            </div>
            <form onSubmit={handleCreateRole} className="flex flex-col gap-4">
              <FormField label="Role name">
                <FormInput
                  className="h-12 px-4"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Coffee Trainer"
                  required
                />
              </FormField>
              <FormField label="Description">
                <FormInput
                  className="h-12 px-4"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Short operational summary"
                />
              </FormField>
              <FormField label="Scope">
                <FormSelect
                  className="h-12 px-4"
                  value={newRoleScope}
                  onChange={(e) => setNewRoleScope(e.target.value as StaffScope)}
                >
                  <option value="Store">Store</option>
                  <option value="Warehouse">Warehouse</option>
                  <option value="HQ">HQ</option>
                </FormSelect>
              </FormField>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  onClick={() => setNewRoleOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="default" size="compact">
                  Create role
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
