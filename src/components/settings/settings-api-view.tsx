"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ModuleEmptyState } from "@/components/feedback/module-state";
import { SettingsShell } from "@/components/settings/settings-shell";
import {
  CreateKeyDialog,
  KeyCreatedDialog,
  WebhookCreatedDialog,
  WebhookDrawer,
  type CreatedKey,
  type CreatedWebhook,
} from "@/components/settings/settings-api-dialogs";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { apiClient } from "@/lib/api/client";
import { useWorkspaceSettingsQuery } from "@/lib/settings/use-workspace-settings";
import { useAuthStore } from "@/stores/use-auth-store";
import { cn } from "@/lib/utils/cn";

interface ApiKey {
  id: string;
  name: string;
  mode: "live" | "test";
  last4: string;
  scopes: string[];
  allowed_ips: string[] | null;
  expires_at: string;
  created_at: string;
  last_used_at: string | null;
  created_by: string | null;
}
interface Endpoint {
  id: string;
  url: string;
  events: string[];
  retry_failed: boolean;
  sign_requests: boolean;
  delivered_24h: number;
  finished_24h: number;
}
interface Delivery {
  id: string;
  endpoint_id: string;
  event_type: string;
  event_ref: string | null;
  status: "QUEUED" | "SENDING" | "RETRYING" | "DELIVERED" | "FAILED";
  attempts: number;
  response_status: number | null;
  duration_ms: number | null;
  error: string | null;
  created_at: string;
  url: string;
}
interface Developers {
  keys: ApiKey[];
  endpoints: Endpoint[];
  deliveries: Delivery[];
  rateLimit: { limit: number; windowSeconds: number };
}

const IST = "Asia/Kolkata";
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: IST, day: "numeric", month: "short", year: "numeric" });
const clock = (iso: string, seconds = false) =>
  new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit", ...(seconds ? { second: "2-digit", hour12: false } : {}) }).toLowerCase();
function lastUsed(iso: string | null) {
  if (!iso) return "Never";
  const d = new Date(iso);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: IST });
  const day = d.toLocaleDateString("en-CA", { timeZone: IST });
  if (day === today) return clock(iso);
  if (new Date(`${today}T00:00:00+05:30`).getTime() - d.getTime() < 86_400_000) return "Yesterday";
  return shortDate(iso);
}
const hostPath = (url: string) => url.replace(/^https:\/\//, "").replace(/\/$/, "");
const pct = (n: number, d: number) => (d ? `${((n / d) * 100).toFixed(1)}%` : "—");
const fmtMs = (ms: number | null) => (ms === null ? "—" : ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`);

/** A158 Settings — API & developers (Figma node 829:319134) */
export function SettingsApiView() {
  const query = useWorkspaceSettingsQuery<Developers>("developers");
  const queryClient = useQueryClient();
  const me = useAuthStore((s) => s.user);
  const [creatingKey, setCreatingKey] = React.useState(false);
  const [createdKey, setCreatedKey] = React.useState<CreatedKey | null>(null);
  const [addingHook, setAddingHook] = React.useState(false);
  const [createdHook, setCreatedHook] = React.useState<CreatedWebhook | null>(null);
  const [confirm, setConfirm] = React.useState<{ kind: "key" | "hook"; id: string; label: string } | null>(null);
  const [allDeliveries, setAllDeliveries] = React.useState(false);
  const [notice, setNotice] = React.useState<{ text: string; error?: boolean } | null>(null);
  const data = query.data;

  // "Live" deliveries: refresh every 10 s while the page is open.
  const { refetch } = query;
  React.useEffect(() => {
    const t = window.setInterval(() => void refetch(), 10_000);
    return () => window.clearInterval(t);
  }, [refetch]);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: query.queryKey, exact: true });

  const remove = useMutation({
    mutationFn: (c: NonNullable<typeof confirm>) =>
      apiClient.delete<Developers>(`/admin/settings/developers/${c.kind === "key" ? "keys" : "webhooks"}/${c.id}`),
    onSuccess(saved, c) {
      queryClient.setQueryData(query.queryKey, saved);
      setConfirm(null);
      setNotice({ text: c.kind === "key" ? `Revoked ${c.label}` : `Removed ${c.label}` });
    },
  });
  const test = useMutation({
    mutationFn: (id: string) =>
      apiClient.post<{ ok: boolean; status: number | null; durationMs: number; error: string | null }>(`/admin/settings/developers/webhooks/${id}/test`),
    onSuccess(t) {
      refresh();
      setNotice({ text: t.ok ? `Test delivered · HTTP ${t.status} in ${t.durationMs} ms` : `Test failed · ${t.error ?? `HTTP ${t.status}`}`, error: !t.ok });
    },
    onError: (e) => setNotice({ text: e.message, error: true }),
  });

  const delivered = data?.endpoints.reduce((s, e) => s + e.delivered_24h, 0) ?? 0;
  const finished = data?.endpoints.reduce((s, e) => s + e.finished_24h, 0) ?? 0;
  const deliveries = (data?.deliveries ?? []).slice(0, allDeliveries ? 20 : 6);
  const limitPerMin = data ? Math.round((data.rateLimit.limit * 60) / Math.max(1, data.rateLimit.windowSeconds)) : null;

  return (
    <SettingsShell
      active="api"
      overline="SETTINGS · DEVELOPERS"
      title="API & developers"
      actions={
        <>
          <Button type="button" variant="workspace" size="compact" disabled title="N/A · there is no public API documentation site yet">
            API docs
          </Button>
          <Button type="button" size="compact" onClick={() => setCreatingKey(true)} disabled={!data}>
            Create API key
          </Button>
        </>
      }
    >
      {notice && (
        <p role={notice.error ? "alert" : "status"} className={cn("text-sm", notice.error ? "text-error" : "text-text")}>
          {notice.text}
        </p>
      )}
      {query.error && (
        <ModuleEmptyState title="Unable to load developer settings" description={query.error.message} actionLabel="Retry" onAction={() => void query.refetch()} />
      )}

      <div className="flex flex-col gap-6">
        {/* API keys */}
        <section className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-2xs">
          <div className="px-5 pt-5 pb-4">
            <h2 className="text-title text-text">API keys</h2>
            <p className="mt-0.5 text-caption text-text-muted">Keys are shown once at creation · rotate every 90 days</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse">
              <thead>
                <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                  {["Name", "Key", "Scopes", "Created", "Last used", "Mode", ""].map((h, i) => (
                    <th key={i} className="px-4 first:pl-5 text-caption-bold uppercase tracking-wider text-text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data && data.keys.length === 0 && (
                  <tr>
                    <td colSpan={7}>
                      <ModuleEmptyState
                        compact
                        title="No API keys yet"
                        description="Create a key for a system that reads or writes BRUVI data. No public API route accepts keys yet, so a key isn't used until one does."
                        actionLabel="Create API key"
                        onAction={() => setCreatingKey(true)}
                      />
                    </td>
                  </tr>
                )}
                {!data && !query.error && (
                  <tr>
                    <td colSpan={7} className="px-5 py-4 text-caption text-text-muted">
                      Loading…
                    </td>
                  </tr>
                )}
                {data?.keys.map((k) => (
                  <tr key={k.id} className="h-14">
                    <td className="pl-5 pr-4">
                      <div className="flex flex-col">
                        <span className="text-label text-text">{k.name}</span>
                        <span className="text-caption text-text-muted">by {k.created_by ?? "—"}</span>
                      </div>
                    </td>
                    <td className="px-4 font-mono text-caption text-text-secondary">
                      bk_{k.mode}_••••{k.last4}
                    </td>
                    <td className="px-4 text-caption text-text-secondary">
                      {k.scopes.length === 5 ? "All scopes" : k.scopes.join(" · ")}
                    </td>
                    <td className="px-4 text-body-s text-text tnum">{shortDate(k.created_at)}</td>
                    <td className="px-4 text-body-s text-text tnum">{lastUsed(k.last_used_at)}</td>
                    <td className="px-4">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-caption-bold",
                          k.mode === "live" ? "bg-success-surface text-success" : "bg-warning-surface text-warning",
                        )}
                      >
                        {k.mode === "live" ? "Live" : "Test"}
                      </span>
                    </td>
                    <td className="pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => setConfirm({ kind: "key", id: k.id, label: k.name })}
                        className="text-caption-bold text-error hover:underline cursor-pointer"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            {/* Webhooks */}
            <section className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-2xs">
              <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
                <div>
                  <h2 className="text-title text-text">Webhooks</h2>
                  <p className="mt-0.5 text-caption text-text-muted">
                    {finished ? `${pct(delivered, finished)} delivered · last 24 h` : "No deliveries in the last 24 h"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingHook(true)}
                  disabled={!data}
                  className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add endpoint
                </button>
              </div>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted">Event → endpoint</th>
                    <th className="px-5 text-right text-caption-bold uppercase tracking-wider text-text-muted">Success</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data && data.endpoints.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-5 py-5 text-caption text-text-muted">
                        No endpoints yet. Add one to receive order and payment events.
                      </td>
                    </tr>
                  )}
                  {data?.endpoints.map((e) => {
                    const rate = e.finished_24h ? e.delivered_24h / e.finished_24h : null;
                    return (
                      <tr key={e.id} className="h-14">
                        <td className="px-5 py-2">
                          <div className="flex min-w-0 flex-col">
                            <span className="text-label text-text">{e.events.join(", ")}</span>
                            <span className="truncate text-caption text-text-muted">{hostPath(e.url)}</span>
                            <span className="mt-0.5 flex gap-3 text-caption">
                              <button type="button" disabled={test.isPending} onClick={() => test.mutate(e.id)} className="text-primary hover:underline cursor-pointer">
                                Send test
                              </button>
                              <button type="button" onClick={() => setConfirm({ kind: "hook", id: e.id, label: hostPath(e.url) })} className="text-error hover:underline cursor-pointer">
                                Remove
                              </button>
                            </span>
                          </div>
                        </td>
                        <td
                          className={cn(
                            "px-5 text-right text-label tnum",
                            rate === null ? "text-text-muted" : rate >= 0.995 ? "text-success" : rate >= 0.98 ? "text-warning" : "text-error",
                          )}
                        >
                          {pct(e.delivered_24h, e.finished_24h)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            {/* Rate limit */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-border bg-surface px-5 py-4 shadow-2xs">
              <div className="flex flex-col">
                <span className="text-caption text-text-muted">Rate limit</span>
                <span className="text-title text-text tnum">{limitPerMin !== null ? `${limitPerMin} / min` : "—"}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-caption text-text-muted">Peak today</span>
                <span className="text-title text-text-muted">N/A</span>
              </div>
              <span className="text-caption text-text-muted" title="No public API documentation site yet">
                Docs N/A
              </span>
            </section>
          </div>

          {/* Recent deliveries */}
          <section className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-2xs">
            <div className="flex items-center justify-between px-5 pt-5 pb-4">
              <h2 className="text-title text-text">Recent deliveries</h2>
              <span className="inline-flex items-center gap-1.5 text-caption text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
                Live
              </span>
            </div>
            <ul className="divide-y divide-border border-t border-border">
              {data && data.deliveries.length === 0 && (
                <li className="px-5 py-5 text-caption text-text-muted">No deliveries yet. Add an endpoint and send a test event.</li>
              )}
              {deliveries.map((d) => {
                const failed = d.status === "FAILED" || d.status === "RETRYING";
                const pending = d.status === "QUEUED" || d.status === "SENDING";
                return (
                  <li key={d.id} className={cn("flex h-12 items-center gap-3 px-5", failed && "bg-error-surface/60")}>
                    <span
                      className={cn(
                        "inline-flex h-6 min-w-10 items-center justify-center rounded-[6px] px-1.5 text-caption-bold tnum",
                        d.status === "DELIVERED" ? "bg-success-surface text-success" : failed ? "bg-error text-white" : "bg-background-subtle text-text-muted",
                      )}
                      title={d.error ?? undefined}
                    >
                      {d.response_status ?? (pending ? "…" : "ERR")}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-body-s text-text">
                      {d.event_type}
                      {d.event_ref ? ` · ${d.event_ref}` : ""}
                    </span>
                    <span className="text-caption text-text-muted tnum">{fmtMs(d.duration_ms)}</span>
                    <span className={cn("w-16 text-right text-caption tnum", d.status === "RETRYING" ? "text-error" : "text-text-muted")}>
                      {d.status === "RETRYING" ? `Retry ${d.attempts}/5` : clock(d.created_at, true)}
                    </span>
                  </li>
                );
              })}
            </ul>
            {(data?.deliveries.length ?? 0) > 6 && (
              <button
                type="button"
                onClick={() => setAllDeliveries((v) => !v)}
                className="w-full border-t border-border py-3 text-label text-primary hover:underline cursor-pointer"
              >
                {allDeliveries ? "Show fewer" : "View full delivery log"}
              </button>
            )}
          </section>
        </div>
      </div>

      {creatingKey && (
        <CreateKeyDialog
          onClose={() => setCreatingKey(false)}
          onCreated={(k) => {
            setCreatingKey(false);
            setCreatedKey(k);
            refresh();
          }}
        />
      )}
      {createdKey && <KeyCreatedDialog created={createdKey} createdBy={me?.fullName ?? me?.email ?? "You"} onClose={() => setCreatedKey(null)} />}
      {addingHook && (
        <WebhookDrawer
          onClose={() => setAddingHook(false)}
          onCreated={(w) => {
            setAddingHook(false);
            setCreatedHook(w);
            refresh();
          }}
        />
      )}
      {createdHook && <WebhookCreatedDialog created={createdHook} onClose={() => setCreatedHook(null)} />}
      {confirm && (
        <ConfirmationDialog
          title={confirm.kind === "key" ? `Revoke ${confirm.label}?` : `Remove ${confirm.label}?`}
          description={
            confirm.kind === "key"
              ? "Anything using this key stops working straight away. This can't be undone."
              : "BRUVI stops sending events to this URL, and queued retries are dropped."
          }
          confirmLabel={confirm.kind === "key" ? "Revoke key" : "Remove endpoint"}
          busy={remove.isPending}
          error={remove.error?.message}
          onCancel={() => setConfirm(null)}
          onConfirm={() => remove.mutate(confirm)}
        />
      )}
    </SettingsShell>
  );
}
