"use client";

import * as React from "react";
import { Check, Copy, Plus, Send } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";

export const API_SCOPES = ["menu:read", "stores:read", "orders:read", "orders:write", "finance:read"] as const;
export const WEBHOOK_EVENTS = [
  "order.created",
  "order.accepted",
  "order.ready",
  "order.completed",
  "order.cancelled",
  "payment.captured",
] as const;
/** Shown in Figma, but nothing produces them yet. */
const UNAVAILABLE_EVENTS = ["menu.updated", "item.out_of_stock", "item.back_in_stock"];

export interface CreatedKey {
  id: string;
  key: string;
  name: string;
  mode: "live" | "test";
  scopes: string[];
  expiresAt: string;
}
export interface CreatedWebhook {
  id: string;
  url: string;
  secret: string | null;
  test: { ok: boolean; status: number | null; durationMs: number; error: string | null } | null;
}

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

function Modal({
  overline,
  title,
  subtitle,
  children,
  footer,
  onClose,
  busy,
}: {
  overline: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();
  React.useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[560px] overflow-hidden rounded-[20px] border border-border bg-surface p-0 text-text shadow-overlay backdrop:bg-surface-inverse/40"
    >
      <div className="flex flex-col gap-4 p-6">
        <div>
          <span className="text-overline text-text-muted">{overline}</span>
          <h2 id={titleId} className="mt-1 font-sans text-[22px] leading-[30px] font-extrabold">
            {title}
          </h2>
          <p className="mt-1 text-body-s text-text-secondary">{subtitle}</p>
        </div>
        {children}
      </div>
      <div className="flex justify-end gap-2 border-t border-border bg-background-subtle px-6 py-4">{footer}</div>
    </dialog>
  );
}

function Chip({ on, disabled, label, onClick }: { on: boolean; disabled?: boolean; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      title={disabled ? "N/A · nothing sends this event yet" : undefined}
      className={cn(
        "inline-flex h-8 items-center gap-1 rounded-full px-3 text-label",
        on ? "bg-primary text-white" : "border border-border-input bg-surface text-text",
        disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer",
      )}
    >
      {on && <Check className="h-3.5 w-3.5" aria-hidden />}
      {label}
      {disabled && <span className="ml-0.5 text-[10px] font-bold">N/A</span>}
    </button>
  );
}

const EXPIRY = [30, 90, 180, 365] as const;

/** A158.1 Create an API key (Figma node 829:319481) */
export function CreateKeyDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (k: CreatedKey) => void }) {
  const [name, setName] = React.useState("");
  const [mode, setMode] = React.useState<"live" | "test">("live");
  const [scopes, setScopes] = React.useState<string[]>([]);
  const [days, setDays] = React.useState<(typeof EXPIRY)[number]>(90);
  const [ips, setIps] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [openedAt] = React.useState(() => Date.now());
  const create = useMutation({
    mutationFn: () =>
      apiClient.post<CreatedKey>("/admin/settings/developers/keys", {
        name: name.trim(),
        mode,
        scopes,
        expiresInDays: days,
        allowedIps: ips
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    onSuccess: onCreated,
    onError: (e) => setError(e.message),
  });
  const busy = create.isPending;
  const toggle = (s: string) => setScopes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  return (
    <Modal
      overline="SETTINGS · API & DEVELOPERS"
      title="Create an API key"
      subtitle={`Give it only the access it needs. Keys expire after ${days} days unless rotated.`}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button type="button" variant="workspace" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={busy || !name.trim() || !scopes.length} onClick={() => create.mutate()}>
            <Plus className="h-4 w-4" />
            {busy ? "Creating…" : "Create key"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Name" htmlFor="key-name">
          <FormInput id="key-name" value={name} maxLength={60} placeholder="Menu board screens" disabled={busy} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField label="Mode" htmlFor="key-mode">
          <FormSelect id="key-mode" value={mode} disabled={busy} onChange={(e) => setMode(e.target.value as "live" | "test")}>
            <option value="live">Live</option>
            <option value="test">Test</option>
          </FormSelect>
        </FormField>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-label text-text">Scopes</span>
        <div className="flex flex-wrap gap-2">
          {API_SCOPES.map((s) => (
            <Chip key={s} label={s} on={scopes.includes(s)} disabled={busy} onClick={() => toggle(s)} />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Expires" htmlFor="key-expires">
          <FormSelect id="key-expires" value={days} disabled={busy} onChange={(e) => setDays(Number(e.target.value) as (typeof EXPIRY)[number])}>
            {EXPIRY.map((d) => (
              <option key={d} value={d}>
                In {d} days · {new Date(openedAt + d * 86_400_000).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </option>
            ))}
          </FormSelect>
        </FormField>
        <FormField label="Allowed IPs" htmlFor="key-ips">
          <FormInput id="key-ips" value={ips} placeholder="Any" disabled={busy} onChange={(e) => setIps(e.target.value)} />
          <span className="text-caption text-text-muted">Optional · comma separated</span>
        </FormField>
      </div>
      {error && (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      )}
    </Modal>
  );
}

/** A158.2 Copy your key now (Figma node 829:320182) */
export function KeyCreatedDialog({ created, createdBy, onClose }: { created: CreatedKey; createdBy: string; onClose: () => void }) {
  const [stored, setStored] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  return (
    <Modal
      overline={`${created.name.toUpperCase()} · ${created.mode.toUpperCase()}`}
      title="Copy your key now"
      subtitle="For security it is shown only once. If you lose it, create a new one."
      onClose={() => stored && onClose()}
      footer={
        <Button type="button" disabled={!stored} onClick={onClose}>
          <Check className="h-4 w-4" />
          Done
        </Button>
      }
    >
      <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-inverse px-4 py-3">
        <code className="min-w-0 break-all font-mono text-label text-white">{created.key}</code>
        <Button
          type="button"
          variant="workspace"
          size="compact"
          onClick={() => void navigator.clipboard.writeText(created.key).then(() => setCopied(true))}
        >
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <dl className="divide-y divide-border rounded-[12px] bg-background-subtle px-4">
        {[
          ["Scopes", created.scopes.join(", ")],
          ["Expires", longDate(created.expiresAt)],
          ["Created by", createdBy],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between py-2.5">
            <dt className="text-body-s text-text-secondary">{k}</dt>
            <dd className="text-label text-text">{v}</dd>
          </div>
        ))}
      </dl>
      <label className="flex items-center gap-2 text-label text-text cursor-pointer">
        <input type="checkbox" checked={stored} onChange={(e) => setStored(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
        I&apos;ve stored the key somewhere safe
      </label>
    </Modal>
  );
}

/** A158.3 Add a webhook endpoint (Figma node 829:320853) */
export function WebhookDrawer({ onClose, onCreated }: { onClose: () => void; onCreated: (w: CreatedWebhook) => void }) {
  const [url, setUrl] = React.useState("https://");
  const [events, setEvents] = React.useState<string[]>([]);
  const [retry, setRetry] = React.useState(true);
  const [sign, setSign] = React.useState(true);
  const [sendTest, setSendTest] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const create = useMutation({
    mutationFn: () =>
      apiClient.post<CreatedWebhook>("/admin/settings/developers/webhooks", {
        url: url.trim(),
        events,
        retryFailed: retry,
        signRequests: sign,
        sendTest,
      }),
    onSuccess: onCreated,
    onError: (e) => setError(e.message),
  });
  const busy = create.isPending;
  const valid = /^https:\/\/[^\s/]+\.[^\s/]+/.test(url.trim()) && events.length > 0;

  return (
    <SlideOverDrawer
      open
      onClose={onClose}
      title="Add a webhook endpoint"
      subtitle="BRUVI posts events to this URL as they happen"
      widthClassName="max-w-[480px]"
      footer={
        <div className="grid w-full grid-cols-2 gap-3">
          <Button type="button" variant="workspace" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={!valid || busy} onClick={() => create.mutate()}>
            <Plus className="h-4 w-4" />
            {busy ? "Adding…" : "Add endpoint"}
          </Button>
        </div>
      }
    >
      <FormField label="Endpoint URL" htmlFor="hook-url">
        <FormInput id="hook-url" value={url} maxLength={500} disabled={busy} onChange={(e) => { setUrl(e.target.value); setError(null); }} />
      </FormField>
      <div className="flex flex-col gap-2">
        <span className="text-label text-text">Events</span>
        <div className="flex flex-wrap gap-2">
          {WEBHOOK_EVENTS.map((ev) => (
            <Chip
              key={ev}
              label={ev}
              on={events.includes(ev)}
              disabled={busy}
              onClick={() => setEvents((prev) => (prev.includes(ev) ? prev.filter((x) => x !== ev) : [...prev, ev]))}
            />
          ))}
          {UNAVAILABLE_EVENTS.map((ev) => (
            <Chip key={ev} label={ev} on={false} disabled />
          ))}
        </div>
      </div>
      {[
        { on: retry, set: setRetry, title: "Retry failed deliveries", caption: "Up to 5 times over 1 hour" },
        { on: sign, set: setSign, title: "Sign each request", caption: "HMAC-SHA256 header · secret shown after saving" },
      ].map((row) => (
        <div key={row.title} className="flex items-start gap-3">
          <Switch checked={row.on} disabled={busy} onCheckedChange={row.set} aria-label={row.title} />
          <div className="flex flex-col">
            <span className="text-label text-text">{row.title}</span>
            <span className="text-caption text-text-muted">{row.caption}</span>
          </div>
        </div>
      ))}
      <label className="flex items-start gap-3 rounded-[12px] bg-info-surface px-4 py-3 cursor-pointer">
        <input type="checkbox" checked={sendTest} disabled={busy} onChange={(e) => setSendTest(e.target.checked)} className="mt-1 h-4 w-4" />
        <Send className="mt-0.5 h-4 w-4 text-info" aria-hidden />
        <span className="flex flex-col">
          <span className="text-label text-text">Send a test event after saving</span>
          <span className="text-caption text-text-muted">You&apos;ll see the response in Recent deliveries.</span>
        </span>
      </label>
      {error && (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      )}
    </SlideOverDrawer>
  );
}

/** Shows the signing secret once after an endpoint is added. */
export function WebhookCreatedDialog({ created, onClose }: { created: CreatedWebhook; onClose: () => void }) {
  const [copied, setCopied] = React.useState(false);
  const t = created.test;
  return (
    <Modal
      overline="WEBHOOK ENDPOINT ADDED"
      title={created.secret ? "Copy your signing secret" : "Endpoint added"}
      subtitle={created.secret ? "Verify the X-Bruvi-Signature header with it. It is shown only once." : created.url}
      onClose={onClose}
      footer={
        <Button type="button" onClick={onClose}>
          <Check className="h-4 w-4" />
          Done
        </Button>
      }
    >
      {created.secret && (
        <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-inverse px-4 py-3">
          <code className="min-w-0 break-all font-mono text-label text-white">{created.secret}</code>
          <Button type="button" variant="workspace" size="compact" onClick={() => void navigator.clipboard.writeText(created.secret!).then(() => setCopied(true))}>
            <Copy className="h-4 w-4" />
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      )}
      {t && (
        <p className={cn("rounded-[12px] px-4 py-3 text-label", t.ok ? "bg-success-surface text-success" : "bg-error-surface text-error")}>
          Test event: {t.ok ? `delivered · HTTP ${t.status} in ${t.durationMs} ms` : `failed · ${t.error ?? `HTTP ${t.status}`}`}
        </p>
      )}
    </Modal>
  );
}
