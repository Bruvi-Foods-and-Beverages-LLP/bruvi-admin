"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Lock, Plus } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import { errorMessage, StaffManagementApi, type HqAccess } from "@/lib/api/staff-management";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useWorkspaceSettingsQuery } from "@/lib/settings/use-workspace-settings";
import { InviteDrawer, type HqInvites } from "@/components/settings/settings-invite-drawer";

const IDLE_OPTIONS = [15, 30, 60, 120];
const SESSION_OPTIONS = [8, 12, 24];

/**
 * A156 Settings — Roles & Permissions (Figma node 474:259976)
 */
export function SettingsRolesView() {
  const [data, setData] = React.useState<HqAccess | null>(null);
  const [form, setForm] = React.useState<HqAccess["settings"] | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [addingIp, setAddingIp] = React.useState(false);
  const [newCidr, setNewCidr] = React.useState("");
  const [newIpLabel, setNewIpLabel] = React.useState("");
  const [ipError, setIpError] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{ text: string; error?: boolean } | null>(null);
  const [inviting, setInviting] = React.useState(false);
  const invites = useWorkspaceSettingsQuery<HqInvites>("roles/invites");
  const queryClient = useQueryClient();
  const revoke = useMutation({
    mutationFn: (id: string) => apiClient.delete<HqInvites>(`/admin/settings/roles/invites/${id}`),
    onSuccess(saved) {
      queryClient.setQueryData(invites.queryKey, saved);
      showToast("Invite revoked");
    },
    onError(err) {
      showToast(err.message, true);
    },
  });
  const roleName = (code: string) => invites.data?.roles.find((r) => r.code === code)?.name ?? code;

  const showToast = (text: string, error = false) => {
    setToast({ text, error });
    setTimeout(() => setToast(null), 3200);
  };

  const load = React.useCallback(async () => {
    try {
      const res = await StaffManagementApi.getHqAccess();
      setData(res);
      setForm(res.settings);
      setLoadError(null);
    } catch (e) {
      setLoadError(errorMessage(e, "Could not load the security settings."));
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const set = <K extends keyof HqAccess["settings"]>(key: K, value: HqAccess["settings"][K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const changed = React.useMemo(() => {
    if (!data || !form) return {};
    const out: Partial<Omit<HqAccess["settings"], "updatedAt">> = {};
    for (const key of Object.keys(form) as Array<keyof HqAccess["settings"]>) {
      if (key !== "updatedAt" && form[key] !== data.settings[key]) (out as Record<string, unknown>)[key] = form[key];
    }
    return out;
  }, [data, form]);
  const dirty = Object.keys(changed).length > 0;

  const handleSave = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      const saved = await StaffManagementApi.updateHqAccess(changed);
      setData((prev) => (prev ? { ...prev, settings: saved } : prev));
      setForm(saved);
      showToast("Security & access policies saved");
    } catch (e) {
      showToast(errorMessage(e, "Could not save the settings."), true);
    } finally {
      setSaving(false);
    }
  };

  const handleAddIp = async () => {
    if (!newCidr.trim()) return;
    setIpError(null);
    try {
      const range = await StaffManagementApi.addIpRange(newCidr.trim(), newIpLabel.trim());
      setData((prev) => (prev ? { ...prev, ipRanges: [...prev.ipRanges, range] } : prev));
      setNewCidr("");
      setNewIpLabel("");
      setAddingIp(false);
      showToast(`Added ${range.cidr}`);
    } catch (e) {
      setIpError(errorMessage(e, "Could not add that range."));
    }
  };

  const handleRemoveIp = async (id: string, cidr: string) => {
    try {
      await StaffManagementApi.removeIpRange(id);
      setData((prev) => (prev ? { ...prev, ipRanges: prev.ipRanges.filter((r) => r.id !== id) } : prev));
      showToast(`Removed ${cidr}`);
    } catch (e) {
      showToast(errorMessage(e, "Could not remove that range."), true);
    }
  };

  const notEnrolled = (data?.hqRoles ?? []).reduce((sum, r) => sum + (r.people - r.twoFactorEnrolled), 0);
  const notEnforcedYet = data && !data.enforced.sessionTimeouts;

  return (
    <SettingsShell
      active="roles"
      overline="SETTINGS · SECURITY"
      title="Roles & permissions"
      actions={
        <>
          <Button variant="workspace" size="compact" asChild>
            <Link href="/staff/roles">Manage staff roles</Link>
          </Button>
          <Button type="button" variant="default" size="compact" disabled={!dirty || saving} onClick={() => void handleSave()}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      {toast && (
        <div
          role="status"
          className={cn(
            "fixed top-20 right-6 z-50 rounded-[12px] px-4 py-2.5 text-caption-bold text-white shadow-floating",
            toast.error ? "bg-error" : "bg-primary",
          )}
        >
          {toast.text}
        </div>
      )}

      {loadError && (
        <div className="mb-6 rounded-[16px] border border-error/30 bg-error-surface p-4 text-body-s text-text">
          {loadError}{" "}
          <button type="button" onClick={() => void load()} className="text-label-semi text-primary hover:underline">
            Retry
          </button>
        </div>
      )}

      {notEnforcedYet && (
        <div className="mb-6 rounded-[16px] border border-info/20 bg-info-surface p-4 text-body-s text-text">
          These policies are saved, but sign-in does not apply them yet. Session limits, 2FA, SSO and the IP allow-list
          take effect once sign-in enforcement is switched on.
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* HQ roles Card */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-5 pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">HQ roles</h2>
                <p className="text-caption text-text-muted mt-0.5">
                  Permissions are edited in Staff → Roles
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <button
                  type="button"
                  disabled={!invites.data}
                  onClick={() => setInviting(true)}
                  className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>Invite</span>
                </button>
                <Link
                  href="/staff/roles"
                  className="inline-flex items-center gap-1 text-label text-primary hover:underline"
                >
                  <span>Open Staff</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[440px] border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted">
                      Role
                    </th>
                    <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      People
                    </th>
                    <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted text-right">
                      2FA
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(data?.hqRoles ?? []).length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-5 py-4 text-body-s text-text-secondary">
                        {data ? "No HQ roles." : "Loading…"}
                      </td>
                    </tr>
                  )}
                  {(data?.hqRoles ?? []).map((role) => (
                    <tr key={role.id} className="h-16">
                      <td className="px-5 py-2">
                        <div className="flex flex-col">
                          <span className="text-label text-text">{role.name}</span>
                          <span className="text-caption text-text-muted">
                            {role.subtitle}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 text-right text-label text-text tnum">
                        {role.people}
                      </td>
                      <td className="px-5 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold tnum",
                            role.twoFactorEnrolled === role.people
                              ? "bg-success-surface text-success"
                              : "bg-warning-surface text-warning"
                          )}
                        >
                          {role.twoFactorEnrolled} / {role.people}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(invites.data?.items.length ?? 0) > 0 && (
              <div className="border-t border-border">
                <div className="h-8 px-5 flex items-center bg-background-subtle/70 text-caption-bold uppercase tracking-wider text-text-muted">
                  Pending invites · {invites.data!.items.length}
                </div>
                <ul className="divide-y divide-border">
                  {invites.data!.items.map((inv) => (
                    <li key={inv.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="flex flex-col min-w-0">
                        <span className="text-label text-text truncate">{inv.email}</span>
                        <span className="text-caption text-text-muted">
                          {roleName(inv.role_code)} · {inv.store_ids ? `${inv.store_ids.length} store${inv.store_ids.length === 1 ? "" : "s"}` : "All stores"}
                          {inv.access_until ? ` · until ${new Date(inv.access_until).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}
                          {" · email N/A"}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={revoke.isPending}
                        onClick={() => revoke.mutate(inv.id)}
                        className="text-caption-bold text-error hover:underline cursor-pointer shrink-0"
                      >
                        Revoke
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
          {/* Sign-in Card */}
          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
            <h2 className="text-title text-text">Sign-in</h2>

            <div className="divide-y divide-border">
              <div className="py-3.5 first:pt-0 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-9 w-9 rounded-[10px] bg-surface-brand text-primary text-label flex items-center justify-center shrink-0">
                    G
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-label text-text">Google Workspace SSO</span>
                    <span className="text-caption text-text-muted">
                      @bruvi.coffee · required for HQ roles
                    </span>
                  </div>
                </div>
                <Switch
                  checked={form?.googleSsoEnabled ?? false}
                  disabled={!form}
                  onCheckedChange={(v) => set("googleSsoEnabled", v)}
                  aria-label="Google Workspace SSO"
                />
              </div>

              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-9 w-9 rounded-[10px] bg-background-subtle border border-border text-text flex items-center justify-center shrink-0">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-label text-text">
                      Enforce 2FA for HQ roles
                    </span>
                    <span className={cn("text-caption", notEnrolled ? "text-warning" : "text-text-muted")}>
                      {notEnrolled ? `${notEnrolled} HQ user${notEnrolled === 1 ? " hasn’t" : "s haven’t"} enrolled` : "Everyone with an HQ role has enrolled"}
                    </span>
                  </div>
                </div>
                <Switch
                  checked={form?.enforceTwoFactor ?? false}
                  disabled={!form}
                  onCheckedChange={(v) => set("enforceTwoFactor", v)}
                  aria-label="Enforce 2FA for HQ roles"
                />
              </div>

              <div className="pt-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-9 w-9 rounded-[10px] bg-background-subtle border border-border text-caption-bold text-text flex items-center justify-center shrink-0">
                    PIN
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-label text-text">Store staff PIN login</span>
                    <span className="text-caption text-text-muted tnum">
                      4-digit PIN on POS &amp; KDS · {data?.staffWithPin ?? "—"} staff with a PIN
                    </span>
                  </div>
                </div>
                <Switch
                  checked={form?.storeStaffPinLogin ?? false}
                  disabled={!form}
                  onCheckedChange={(v) => set("storeStaffPinLogin", v)}
                  aria-label="Store staff PIN login"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Session timeout + IP allow-list */}
        <div className="flex flex-col gap-6">
          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
            <div>
              <h2 className="text-title text-text">Session timeout</h2>
              <p className="text-caption text-text-muted mt-0.5">
                Signed-out users must re-auth with SSO
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="HQ idle" htmlFor="sec-hq-idle">
                <FormSelect
                  id="sec-hq-idle"
                  value={form?.hqIdleTimeoutMinutes ?? 30}
                  disabled={!form}
                  onChange={(e) => set("hqIdleTimeoutMinutes", Number(e.target.value))}
                >
                  {Array.from(new Set([...IDLE_OPTIONS, form?.hqIdleTimeoutMinutes ?? 30])).sort((a, b) => a - b).map((m) => (
                    <option key={m} value={m}>
                      {m} min
                    </option>
                  ))}
                </FormSelect>
              </FormField>

              <FormField label="Max session" htmlFor="sec-max-session">
                <FormSelect
                  id="sec-max-session"
                  value={form?.maxSessionHours ?? 12}
                  disabled={!form}
                  onChange={(e) => set("maxSessionHours", Number(e.target.value))}
                >
                  {Array.from(new Set([...SESSION_OPTIONS, form?.maxSessionHours ?? 12])).sort((a, b) => a - b).map((h) => (
                    <option key={h} value={h}>
                      {h} hours
                    </option>
                  ))}
                </FormSelect>
              </FormField>
            </div>

            <p className="text-caption text-text-muted">
              POS &amp; KDS stay signed in for the shift; staff switch with PIN.
            </p>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">IP allow-list · Finance</h2>
                <p className="text-caption text-text-muted mt-0.5">
                  Payouts &amp; refunds only from these networks
                </p>
              </div>
              <Switch
                checked={form?.ipAllowListEnabled ?? false}
                disabled={!form}
                onCheckedChange={(v) => set("ipAllowListEnabled", v)}
                aria-label="IP allow-list for Finance"
              />
            </div>

            <div className="divide-y divide-border">
              {(data?.ipRanges ?? []).length === 0 && (
                <p className="py-3 text-body-s text-text-secondary">No networks on the list yet.</p>
              )}
              {(data?.ipRanges ?? []).map((ip) => (
                <div key={ip.id} className="py-3 flex items-center justify-between gap-3">
                  <span className="text-label text-text tnum">{ip.cidr}</span>
                  <span className="flex items-center gap-3 text-caption text-text-muted text-right">
                    {ip.label}
                    <button
                      type="button"
                      onClick={() => void handleRemoveIp(ip.id, ip.cidr)}
                      className="text-caption-bold text-error hover:underline"
                      aria-label={`Remove ${ip.cidr}`}
                    >
                      Remove
                    </button>
                  </span>
                </div>
              ))}
            </div>

            {addingIp && (
              <div className="rounded-[12px] border border-border bg-background-subtle p-3 flex flex-col gap-2">
                <FormInput
                  value={newCidr}
                  onChange={(e) => setNewCidr(e.target.value)}
                  placeholder="CIDR or IP (e.g. 10.0.1.0/24)"
                  className="h-9 tnum"
                />
                <div className="flex gap-2">
                  <FormInput
                    value={newIpLabel}
                    onChange={(e) => setNewIpLabel(e.target.value)}
                    placeholder="Label (e.g. Mumbai Hub)"
                    className="h-9 flex-1"
                  />
                  <Button type="button" size="compact" onClick={() => void handleAddIp()}>
                    Add
                  </Button>
                </div>
                {ipError && <p className="text-caption text-error">{ipError}</p>}
              </div>
            )}

            <div className="pt-1 flex items-center justify-between text-caption">
              <span className="text-text-muted tnum">{(data?.ipRanges ?? []).length} network(s)</span>
              <button
                type="button"
                onClick={() => setAddingIp((v) => !v)}
                className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add IP range</span>
              </button>
            </div>
          </section>
        </div>
      </div>
      {inviting && invites.data && (
        <InviteDrawer
          data={invites.data}
          queryKey={invites.queryKey}
          onClose={() => setInviting(false)}
          onSaved={(email) => showToast(`Invite saved for ${email}`)}
        />
      )}
    </SettingsShell>
  );
}
