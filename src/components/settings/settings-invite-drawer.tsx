"use client";

import * as React from "react";
import { Check, Send, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { MultiSelect } from "@/components/ui/multi-select";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api/client";

export interface HqInvites {
  domain: string | null;
  roles: Array<{ code: string; name: string; can: string[]; cannot: string[] }>;
  items: Array<{
    id: string;
    email: string;
    role_code: string;
    store_ids: string[] | null;
    access_until: string | null;
    created_at: string;
    invited_by: string | null;
  }>;
  stores: Array<{ id: string; name: string; code: string }>;
}

const tomorrow = () => {
  const d = new Date(Date.now() + 86_400_000);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
};

/**
 * A156.1 Settings — Invite someone to HQ (Figma node 829:317277)
 */
export function InviteDrawer({
  data,
  queryKey,
  onClose,
  onSaved,
}: {
  data: HqInvites;
  queryKey: readonly unknown[];
  onClose: () => void;
  onSaved: (email: string) => void;
}) {
  const queryClient = useQueryClient();
  const defaultRole = data.roles.find((r) => r.code === "FINANCE")?.code ?? data.roles[0]?.code ?? "";
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState(defaultRole);
  const [stores, setStores] = React.useState<string[]>([]);
  const [temporary, setTemporary] = React.useState(false);
  const [until, setUntil] = React.useState(tomorrow());
  const [error, setError] = React.useState<string | null>(null);

  const selectedRole = data.roles.find((r) => r.code === role);
  const domainOk = !data.domain || email.trim().toLowerCase().endsWith(`@${data.domain}`);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && domainOk && Boolean(role) && (!temporary || until >= tomorrow());

  const save = useMutation({
    mutationFn: () =>
      apiClient.post<HqInvites>("/admin/settings/roles/invites", {
        email: email.trim().toLowerCase(),
        role,
        storeIds: stores.length ? stores : null,
        accessUntil: temporary ? until : null,
      }),
    onError(err) {
      setError(err.message);
    },
    onSuccess(saved) {
      queryClient.setQueryData(queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ["workspace-settings"] });
      onSaved(email.trim().toLowerCase());
      onClose();
    },
  });
  const busy = save.isPending;

  return (
    <SlideOverDrawer
      open
      onClose={onClose}
      title="Invite someone to HQ"
      subtitle="They sign in with their work email and must set up 2FA"
      widthClassName="max-w-[480px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) save.mutate();
      }}
      footer={
        <div className="grid w-full grid-cols-2 gap-3">
          <Button type="button" variant="workspace" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="default" disabled={!valid || busy}>
            <Send className="h-4 w-4" />
            {busy ? "Saving…" : "Send invite"}
          </Button>
        </div>
      }
    >
      <FormField label="Work email" htmlFor="invite-email">
        <FormInput
          id="invite-email"
          type="email"
          autoComplete="off"
          value={email}
          maxLength={254}
          disabled={busy}
          placeholder={data.domain ? `name@${data.domain}` : "name@company.com"}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
        />
        <span className={email && !domainOk ? "text-caption text-error" : "text-caption text-text-muted"}>
          {data.domain ? `Must be @${data.domain} for Google sign-in.` : "Use their work email."}
        </span>
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Role" htmlFor="invite-role">
          <FormSelect id="invite-role" value={role} disabled={busy} onChange={(e) => setRole(e.target.value)}>
            {data.roles.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name}
              </option>
            ))}
          </FormSelect>
        </FormField>
        <FormField label="Stores" htmlFor="invite-stores">
          <MultiSelect
            id="invite-stores"
            options={data.stores.map((s) => ({ value: s.id, label: s.name, shortLabel: s.code }))}
            value={stores}
            onChange={setStores}
            placeholder={`All ${data.stores.length}`}
          />
        </FormField>
      </div>

      {selectedRole && (
        <div className="flex flex-col gap-2">
          <h3 className="text-label text-text">{selectedRole.name} can</h3>
          <ul className="flex flex-col gap-1.5">
            {selectedRole.can.map((line) => (
              <li key={line} className="flex items-center gap-2 text-label text-text">
                <Check className="h-4 w-4 rounded-full bg-success text-white p-0.5" aria-hidden />
                {line}
              </li>
            ))}
            {selectedRole.cannot.map((line) => (
              <li key={line} className="flex items-center gap-2 text-label text-text">
                <X className="h-4 w-4 text-text-secondary" aria-label="Can't" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-start gap-3">
        <Switch checked={temporary} disabled={busy} onCheckedChange={setTemporary} aria-label="Temporary access" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex flex-col">
            <span className="text-label text-text">Temporary access</span>
            <span className="text-caption text-text-muted">Ends on a date, e.g. for an auditor</span>
          </div>
          {temporary && (
            <input
              type="date"
              aria-label="Access ends on"
              min={tomorrow()}
              value={until}
              disabled={busy}
              onChange={(e) => setUntil(e.target.value)}
              className="h-9 w-44 rounded-[12px] border border-border-input bg-surface px-3 text-body-s text-text"
            />
          )}
        </div>
      </div>

      <p className="rounded-[12px] border border-border bg-background-subtle px-3.5 py-2.5 text-caption text-text-secondary">
        <span className="font-bold text-text">Email N/A</span> · no email provider is connected, so the invite is saved as
        pending and listed under HQ roles. Let them know yourself; you can revoke it any time.
      </p>

      {error && (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      )}
    </SlideOverDrawer>
  );
}
