"use client";

import * as React from "react";
import { ExternalLink, Plus } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { FormInput, FormSelect } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";

interface ApiKeyItem {
  id: string;
  name: string;
  owner: string;
  keyMask: string;
  scopes: string;
  created: string;
  lastUsed: string;
  mode: "Live" | "Test";
}

interface WebhookEndpointItem {
  id: string;
  event: string;
  url: string;
  successRate: string;
  healthy: boolean;
}

interface DeliveryLogItem {
  id: string;
  status: number;
  event: string;
  duration: string;
  time: string;
  isError?: boolean;
}

const INITIAL_KEYS: ApiKeyItem[] = [
  {
    id: "k-1",
    name: "POS & KDS sync",
    owner: "by Kavya R.",
    keyMask: "bk_live_••••7Hq2",
    scopes: "orders:write · menu:read",
    created: "12 Jan 2026",
    lastUsed: "9:41 am",
    mode: "Live",
  },
  {
    id: "k-2",
    name: "Tally export",
    owner: "by Finance",
    keyMask: "bk_live_••••Lm09",
    scopes: "finance:read",
    created: "3 Mar 2026",
    lastUsed: "2:00 am",
    mode: "Live",
  },
  {
    id: "k-3",
    name: "Staging app",
    owner: "by App team",
    keyMask: "bk_test_••••c4Xa",
    scopes: "All scopes",
    created: "18 Sep 2026",
    lastUsed: "Yesterday",
    mode: "Test",
  },
];

const INITIAL_WEBHOOKS: WebhookEndpointItem[] = [
  {
    id: "w-1",
    event: "order.created",
    url: "hooks.bruvi.coffee/kds/orders",
    successRate: "99.9%",
    healthy: true,
  },
  {
    id: "w-2",
    event: "order.ready",
    url: "notify.bruvi.coffee/push",
    successRate: "99.8%",
    healthy: true,
  },
  {
    id: "w-3",
    event: "payment.captured",
    url: "ledger.bruvi.coffee/razorpay",
    successRate: "99.6%",
    healthy: false,
  },
];

const RECENT_DELIVERIES: DeliveryLogItem[] = [
  { id: "d-1", status: 200, event: "payment.captured · A-051", duration: "142 ms", time: "9:41:08" },
  { id: "d-2", status: 200, event: "order.ready · K112", duration: "88 ms", time: "9:40:52" },
  { id: "d-3", status: 200, event: "order.created · A-051", duration: "96 ms", time: "9:40:31" },
  {
    id: "d-4",
    status: 504,
    event: "payment.captured · C-219",
    duration: "10.0 s",
    time: "Retry 1/5",
    isError: true,
  },
  { id: "d-5", status: 200, event: "order.ready · A-047", duration: "74 ms", time: "9:39:47" },
  { id: "d-6", status: 200, event: "order.created · C-218", duration: "102 ms", time: "9:38:15" },
];

/**
 * A158 Settings — API & Developers (Figma node 474:260767)
 */
export function SettingsApiView() {
  const [keys, setKeys] = React.useState<ApiKeyItem[]>(INITIAL_KEYS);
  const [webhooks, setWebhooks] = React.useState<WebhookEndpointItem[]>(INITIAL_WEBHOOKS);
  const [creatingKey, setCreatingKey] = React.useState(false);
  const [newKeyName, setNewKeyName] = React.useState("");
  const [newKeyMode, setNewKeyMode] = React.useState<"Live" | "Test">("Live");
  const [addingWebhook, setAddingWebhook] = React.useState(false);
  const [newHookEvent, setNewHookEvent] = React.useState("order.updated");
  const [newHookUrl, setNewHookUrl] = React.useState("");
  const [toast, setToast] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreateKey = () => {
    if (!newKeyName.trim()) return;
    const prefix = newKeyMode === "Live" ? "bk_live_" : "bk_test_";
    const suffix = Math.random().toString(36).slice(2, 6);
    setKeys((prev) => [
      {
        id: `k_${Date.now()}`,
        name: newKeyName.trim(),
        owner: "by Kavya R.",
        keyMask: `${prefix}••••${suffix}`,
        scopes: "orders:read · menu:read",
        created: "Today",
        lastUsed: "Never",
        mode: newKeyMode,
      },
      ...prev,
    ]);
    setNewKeyName("");
    setCreatingKey(false);
    showToast("API key created");
  };

  const handleAddWebhook = () => {
    if (!newHookUrl.trim()) return;
    setWebhooks((prev) => [
      ...prev,
      {
        id: `w_${Date.now()}`,
        event: newHookEvent,
        url: newHookUrl.trim(),
        successRate: "100%",
        healthy: true,
      },
    ]);
    setNewHookUrl("");
    setAddingWebhook(false);
    showToast("Webhook endpoint added");
  };

  return (
    <SettingsShell
      active="api"
      overline="SETTINGS · DEVELOPERS"
      title="API & developers"
      actions={
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => showToast("Opening docs.bruvi.dev")}
          >
            API docs
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => setCreatingKey((v) => !v)}
          >
            Create API key
          </Button>
        </>
      }
    >
      {toast && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toast}
        </div>
      )}

      <div className="flex flex-col gap-6">
        {/* Top Card: API keys */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
          <div className="p-6 pb-4">
            <h2 className="text-title text-text">API keys</h2>
            <p className="text-caption text-text-muted mt-0.5">
              Keys are shown once at creation · rotate every 90 days
            </p>
          </div>

          {creatingKey && (
            <div className="mx-6 mb-4 rounded-[12px] border border-border bg-background-subtle p-3 flex flex-wrap items-center gap-2">
              <FormInput
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Key name (e.g. Warehouse worker)"
                className="h-9 flex-1 min-w-[200px]"
              />
              <FormSelect
                value={newKeyMode}
                onChange={(e) => setNewKeyMode(e.target.value as "Live" | "Test")}
                className="h-9 w-28"
              >
                <option value="Live">Live</option>
                <option value="Test">Test</option>
              </FormSelect>
              <Button type="button" size="compact" onClick={handleCreateKey}>
                Generate
              </Button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr className="h-9 border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                    Name
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                    Key
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                    Scopes
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                    Created
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">
                    Last used
                  </th>
                  <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                    Mode
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {keys.map((k) => (
                  <tr key={k.id} className="h-16">
                    <td className="px-6 py-2">
                      <div className="flex flex-col">
                        <span className="text-label text-text">{k.name}</span>
                        <span className="text-caption text-text-muted">{k.owner}</span>
                      </div>
                    </td>
                    <td className="px-3 text-body-s text-text tnum">{k.keyMask}</td>
                    <td className="px-3 text-caption text-text-secondary">{k.scopes}</td>
                    <td className="px-3 text-body-s text-text tnum">{k.created}</td>
                    <td className="px-3 text-body-s text-text tnum">{k.lastUsed}</td>
                    <td className="px-6">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold",
                          k.mode === "Live"
                            ? "bg-success-surface text-success"
                            : "bg-warning-surface text-warning"
                        )}
                      >
                        {k.mode}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom 2-Column Row: Webhooks + Recent deliveries */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
          {/* Left: Webhooks + Rate limit */}
          <div className="flex flex-col gap-6 min-w-0">
            <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
              <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-title text-text">Webhooks</h2>
                  <p className="text-caption text-text-muted mt-0.5 tnum">
                    99.8% delivered · last 24 h
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingWebhook((v) => !v)}
                  className="inline-flex items-center gap-1 text-label text-primary hover:underline cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add endpoint</span>
                </button>
              </div>

              {addingWebhook && (
                <div className="mx-6 mb-4 rounded-[12px] border border-border bg-background-subtle p-3 flex flex-wrap items-center gap-2">
                  <FormInput
                    value={newHookEvent}
                    onChange={(e) => setNewHookEvent(e.target.value)}
                    placeholder="Event (e.g. order.updated)"
                    className="h-9 w-40"
                  />
                  <FormInput
                    value={newHookUrl}
                    onChange={(e) => setNewHookUrl(e.target.value)}
                    placeholder="hooks.example.com/bruvi"
                    className="h-9 flex-1 min-w-[180px]"
                  />
                  <Button type="button" size="compact" onClick={handleAddWebhook}>
                    Add
                  </Button>
                </div>
              )}

              <div className="border-t border-border">
                <div className="px-6 py-2 bg-background-subtle/70 flex items-center justify-between text-caption-bold uppercase tracking-wider text-text-muted border-b border-border">
                  <span>Event → Endpoint</span>
                  <span>Success</span>
                </div>
                <div className="divide-y divide-border">
                  {webhooks.map((wh) => (
                    <div
                      key={wh.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-label text-text">{wh.event}</span>
                        <span className="text-caption text-text-muted truncate">
                          {wh.url}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "text-price-xs tnum shrink-0",
                          wh.healthy ? "text-success" : "text-warning"
                        )}
                      >
                        {wh.successRate}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Rate Limit Card */}
            <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex flex-col">
                  <span className="text-caption text-text-muted">Rate limit</span>
                  <span className="text-price-s text-text tnum">600 / min</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-caption text-text-muted">Peak today 8:45 am</span>
                  <span className="text-price-s text-text tnum">412 / min</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => showToast("Opening docs.bruvi.dev")}
                className="inline-flex items-center gap-1.5 text-label text-primary hover:underline cursor-pointer"
              >
                <span>docs.bruvi.dev</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </section>
          </div>

          {/* Right: Recent deliveries */}
          <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden">
            <div className="p-6 pb-4 flex items-center justify-between gap-2">
              <h2 className="text-title text-text">Recent deliveries</h2>
              <span className="inline-flex items-center gap-1.5 text-caption-bold text-success">
                <span className="h-2 w-2 rounded-full bg-success" />
                <span>Live</span>
              </span>
            </div>

            <div className="divide-y divide-border border-t border-border">
              {RECENT_DELIVERIES.map((del) => (
                <div
                  key={del.id}
                  className={cn(
                    "px-5 py-3 flex items-center justify-between gap-2",
                    del.isError && "bg-error-surface/65"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        "inline-flex rounded-[6px] px-2 py-0.5 text-caption-bold tnum shrink-0",
                        del.isError
                          ? "bg-error text-white"
                          : "bg-success-surface text-success"
                      )}
                    >
                      {del.status}
                    </span>
                    <span className="text-caption text-text truncate">{del.event}</span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 text-caption tnum">
                    <span className="text-text-muted">{del.duration}</span>
                    <span className={del.isError ? "text-error" : "text-text-muted"}>
                      {del.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border px-5 py-3.5 text-center">
              <button
                type="button"
                onClick={() => showToast("Viewing full webhook delivery log")}
                className="text-label text-primary hover:underline cursor-pointer"
              >
                View full delivery log
              </button>
            </div>
          </section>
        </div>
      </div>
    </SettingsShell>
  );
}
