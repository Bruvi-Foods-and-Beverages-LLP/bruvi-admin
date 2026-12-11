"use client";

import * as React from "react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField, FormInput } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ModuleEmptyState } from "@/components/feedback/module-state";
import { apiClient, ApiClientError } from "@/lib/api/client";
import { useWorkspaceSettingsQuery } from "@/lib/settings/use-workspace-settings";
import { WordmarkIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";

const CHANNELS = ["push", "sms", "whatsapp", "email"] as const;
type Channel = (typeof CHANNELS)[number];
const CHANNEL_LABEL: Record<Channel, string> = {
  push: "Push",
  sms: "SMS",
  whatsapp: "WhatsApp",
  email: "Email",
};

const TEMPLATE_VARS = {
  "order.accepted": ["orderNumber", "storeName"],
  "order.ready_pickup": ["orderNumber", "storeName", "displayCode"],
  "order.refunded": ["orderNumber", "amount"],
} as const;
type TemplateKey = keyof typeof TEMPLATE_VARS;

interface Template {
  event_key: TemplateKey;
  version: number;
  title: string;
  body: string;
  sent_today: number;
}
type TemplateEdit = Pick<Template, "event_key" | "version" | "title" | "body">;

interface ChannelRow extends Record<Channel, boolean> {
  key: string;
  audience: "CUSTOMERS" | "STAFF_OPS";
  label: string;
  subtitle: string;
  template_event_key: TemplateKey | null;
  revision: number;
  status: "live" | "n/a";
}
type ChannelEdit = Pick<ChannelRow, "key" | "revision" | Channel>;

interface QuietHours {
  enabled: boolean;
  start: string;
  end: string;
}

interface NotificationSettings {
  items: Template[];
  channels: ChannelRow[];
  quietHours: { value: { quietHours: QuietHours }; revision: number };
  providers: Record<Channel, boolean>;
}

const previewVars: Record<string, string> = {
  orderNumber: "A-047",
  storeName: "Indiranagar",
  displayCode: "047",
  amount: "₹240",
  destination: "your original payment method",
};
const preview = (text: string) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (token, name) => previewVars[name] ?? token);

/** "22:00" → "10:00 pm" */
const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

function TimePill({
  id,
  label,
  value,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  disabled: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "relative h-9 min-w-[88px] rounded-[10px] border border-border-input bg-surface px-3 flex items-center justify-center text-label text-text tnum",
        disabled ? "opacity-60" : "cursor-pointer hover:border-primary",
      )}
    >
      <span aria-hidden>{clock(value)}</span>
      <input
        id={id}
        type="time"
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-default"
      />
    </label>
  );
}

/**
 * A153 Settings — Notifications (Figma node 829:314457)
 */
export function SettingsNotificationsView() {
  const query = useWorkspaceSettingsQuery<NotificationSettings>("notifications");
  const queryClient = useQueryClient();
  const [templateEdits, setTemplateEdits] = React.useState<Partial<Record<TemplateKey, TemplateEdit>>>({});
  const [channelEdits, setChannelEdits] = React.useState<Record<string, ChannelEdit>>({});
  const [quietDraft, setQuietDraft] = React.useState<QuietHours | null>(null);
  const [selectedKey, setSelectedKey] = React.useState<string>("order.ready");
  const [notice, setNotice] = React.useState<{ text: string; error?: boolean } | null>(null);

  const data = query.data;
  const rows = data?.channels ?? [];
  const templates = data?.items ?? [];
  const providers = data?.providers;
  const selectedRow =
    rows.find((r) => r.key === selectedKey && r.template_event_key) ??
    rows.find((r) => r.template_event_key);
  const template = templates.find((t) => t.event_key === selectedRow?.template_event_key);
  const current = template ? (templateEdits[template.event_key] ?? template) : undefined;
  const quiet = quietDraft ?? data?.quietHours.value.quietHours;

  const changedTemplates = Object.values(templateEdits);
  const changedChannels = Object.values(channelEdits);
  const dirty = changedTemplates.length > 0 || changedChannels.length > 0 || quietDraft !== null;

  const reset = () => {
    setTemplateEdits({});
    setChannelEdits({});
    setQuietDraft(null);
  };

  const save = useMutation({
    mutationFn: () =>
      apiClient.patch<NotificationSettings>("/admin/settings/notifications", {
        ...(changedTemplates.length ? { edits: changedTemplates } : {}),
        ...(changedChannels.length ? { channels: changedChannels } : {}),
        ...(quietDraft && data
          ? { quietHours: { revision: data.quietHours.revision, value: { quietHours: quietDraft } } }
          : {}),
      }),
    onError(error) {
      setNotice({ text: error.message, error: true });
      if (error instanceof ApiClientError && error.statusCode === 409) {
        void queryClient.invalidateQueries({ queryKey: query.queryKey, exact: true });
      }
    },
    onSuccess(saved) {
      queryClient.setQueryData(query.queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ["workspace-settings"] });
      reset();
      setNotice({ text: "Notification settings saved." });
    },
  });

  const sendTest = useMutation({
    mutationFn: (eventKey: TemplateKey) =>
      apiClient.post<{ deliveries: Array<{ channel: string; status: string; skip_reason: string | null }> }>(
        "/admin/settings/notifications/test",
        { event_key: eventKey },
      ),
    onError(error) {
      setNotice({ text: error.message, error: true });
    },
    onSuccess({ deliveries }) {
      const push = deliveries.filter((d) => d.channel === "push");
      const pushText = push.some((d) => d.status !== "SKIPPED")
        ? `push sent to ${push.filter((d) => d.status !== "SKIPPED").length} device(s)`
        : `push skipped (${(push[0]?.skip_reason ?? "no devices").replaceAll("_", " ")})`;
      setNotice({ text: `Test added to your inbox · ${pushText}. Uses the saved template.` });
    },
  });

  function editTemplate(patch: Partial<Pick<TemplateEdit, "title" | "body">>) {
    if (!current) return;
    const { event_key, version, title, body } = current;
    setTemplateEdits((prev) => ({ ...prev, [event_key]: { event_key, version, title, body, ...patch } }));
    setNotice(null);
  }

  function toggle(row: ChannelRow, channel: Channel, value: boolean) {
    const base = channelEdits[row.key] ?? {
      key: row.key,
      revision: row.revision,
      push: row.push,
      sms: row.sms,
      whatsapp: row.whatsapp,
      email: row.email,
    };
    const next = { ...base, [channel]: value };
    setChannelEdits((prev) => {
      const out = { ...prev };
      if (CHANNELS.every((c) => next[c] === row[c])) delete out[row.key];
      else out[row.key] = next;
      return out;
    });
    setNotice(null);
  }

  const busy = save.isPending || !data;

  const renderGroup = (audience: ChannelRow["audience"], label: string) => {
    const groupRows = rows.filter((r) => r.audience === audience);
    return (
      <React.Fragment key={audience}>
        <tr className="h-8 bg-background-subtle border-y border-border">
          <td colSpan={5} className="px-5 text-overline text-text-muted">
            {label}
          </td>
        </tr>
        {groupRows.map((row) => {
          const value = channelEdits[row.key] ?? row;
          const na = row.status === "n/a";
          const isSelected = row.key === selectedRow?.key;
          const editable = Boolean(row.template_event_key);
          return (
            <tr
              key={row.key}
              onClick={editable ? () => setSelectedKey(row.key) : undefined}
              className={cn(
                "h-14 transition-colors",
                editable && "cursor-pointer",
                isSelected ? "bg-surface-brand" : editable && "hover:bg-background-subtle/40",
              )}
            >
              <td className="px-5 py-2">
                <div className="flex flex-col min-w-0">
                  <span className="flex items-center gap-2">
                    {editable ? (
                      <button
                        type="button"
                        onClick={() => setSelectedKey(row.key)}
                        className="text-left text-label text-text"
                      >
                        {row.label}
                      </button>
                    ) : (
                      <span className="text-label text-text">{row.label}</span>
                    )}
                    {na && (
                      <span
                        title="No event source sends this yet, so these channels aren't used"
                        className="rounded-full border border-border bg-background-subtle px-1.5 text-[10px] font-bold leading-4 text-text-muted"
                      >
                        N/A
                      </span>
                    )}
                  </span>
                  <span className={cn("text-caption truncate", isSelected ? "text-primary" : "text-text-muted")}>
                    {isSelected ? "Editing template →" : row.subtitle}
                  </span>
                </div>
              </td>
              {CHANNELS.map((ch) => (
                <td key={ch} className="px-3 text-center" onClick={(e) => e.stopPropagation()}>
                  <div className="inline-flex justify-center">
                    <Checkbox
                      checked={value[ch]}
                      disabled={na || busy}
                      onCheckedChange={(v) => toggle(row, ch, v === true)}
                      aria-label={`${row.label} · ${CHANNEL_LABEL[ch]}`}
                    />
                  </div>
                </td>
              ))}
            </tr>
          );
        })}
      </React.Fragment>
    );
  };

  const smsOn = providers?.sms;
  const subtitle = !providers
    ? " "
    : [
        "Channels each event may use",
        smsOn ? null : "SMS N/A until MSG91 templates are set",
        "WhatsApp and email N/A until a provider is connected",
      ]
        .filter(Boolean)
        .join(" · ");

  return (
    <SettingsShell
      active="notifications"
      overline="SETTINGS · WORKSPACE"
      title="Notifications"
      actions={
        <>
          {dirty && (
            <Button
              type="button"
              variant="workspace"
              size="compact"
              disabled={save.isPending}
              onClick={() => {
                reset();
                save.reset();
                setNotice(null);
              }}
            >
              Discard
            </Button>
          )}
          <Button
            type="button"
            variant="workspace"
            size="compact"
            disabled={!template || sendTest.isPending || templateEdits[template.event_key] !== undefined}
            title={
              template && templateEdits[template.event_key]
                ? "Save the template first; tests use the saved version"
                : "Sends the saved template to your own inbox and devices"
            }
            onClick={() => template && sendTest.mutate(template.event_key)}
          >
            {sendTest.isPending ? "Sending…" : "Send test"}
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            disabled={
              !dirty ||
              save.isPending ||
              changedTemplates.some((row) => !row.title.trim() || !row.body.trim())
            }
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      {notice && (
        <p role={notice.error ? "alert" : "status"} className={cn("text-sm", notice.error ? "text-error" : "text-text")}>
          {notice.text}
        </p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        {/* Events & channels */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden min-w-0">
          <div className="px-5 pt-5 pb-4">
            <h2 className="text-title text-text">Events &amp; channels</h2>
            <p className="text-caption text-text-muted mt-0.5">{subtitle}</p>
          </div>

          {query.error ? (
            <ModuleEmptyState
              compact
              title="Unable to load notification settings"
              description={query.error.message}
              actionLabel="Retry"
              onAction={() => void query.refetch()}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse">
                <thead>
                  <tr className="h-9 border-t border-border text-left">
                    <th className="px-5 text-caption-bold uppercase tracking-wider text-text-muted">Event</th>
                    {CHANNELS.map((ch) => (
                      <th
                        key={ch}
                        className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-center w-24"
                        title={
                          providers && !providers[ch]
                            ? `No ${CHANNEL_LABEL[ch]} provider is connected. Choices are saved and apply once it is.`
                            : undefined
                        }
                      >
                        {CHANNEL_LABEL[ch]}
                        {providers && !providers[ch] && (
                          <span className="ml-1 align-middle rounded-full border border-border bg-background-subtle px-1 text-[9px] font-bold normal-case tracking-normal">
                            N/A
                          </span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {!data && (
                    <tr>
                      <td colSpan={5} className="px-5 py-6 text-caption text-text-muted">
                        Loading notification settings…
                      </td>
                    </tr>
                  )}
                  {data && renderGroup("CUSTOMERS", "CUSTOMERS")}
                  {data && renderGroup("STAFF_OPS", "STAFF & OPS ALERTS")}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Template editor + quiet hours */}
        <div className="flex flex-col gap-6">
          {template && current && selectedRow ? (
            <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
              <div>
                <h2 className="text-title text-text">{selectedRow.label} · Push</h2>
                <p className="text-caption text-text-muted mt-0.5 tnum">
                  Template v{template.version} · sent {template.sent_today.toLocaleString("en-IN")} time
                  {template.sent_today === 1 ? "" : "s"} today
                </p>
              </div>

              <FormField label="Title" htmlFor="notif-tpl-title">
                <FormInput
                  id="notif-tpl-title"
                  value={current.title}
                  maxLength={140}
                  disabled={busy}
                  onChange={(e) => editTemplate({ title: e.target.value })}
                />
              </FormField>

              <div className="flex flex-col gap-2">
                <label htmlFor="notif-tpl-body" className="text-label text-text">
                  Message
                </label>
                <textarea
                  id="notif-tpl-body"
                  value={current.body}
                  maxLength={1000}
                  disabled={busy}
                  onChange={(e) => editTemplate({ body: e.target.value })}
                  className="w-full min-h-20 rounded-[12px] border border-border-input bg-surface px-3.5 py-2.5 text-body-s text-text outline-none resize-none focus:border-2 focus:border-primary"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {TEMPLATE_VARS[template.event_key].map((v) => (
                    <button
                      key={v}
                      type="button"
                      disabled={busy}
                      onClick={() => editTemplate({ body: `${current.body.trimEnd()} {{${v}}}` })}
                      className="rounded-[6px] bg-background-subtle border border-border px-2 py-0.5 text-caption text-text-secondary hover:text-text cursor-pointer"
                    >
                      {`{{${v}}}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-[16px] bg-surface-inverse p-4 flex flex-col gap-2.5">
                <span className="text-overline text-text-inverse-secondary">PREVIEW · LOCK SCREEN</span>
                <div className="rounded-[12px] bg-surface p-3.5 flex flex-col gap-1 shadow-raised">
                  <div className="flex items-center justify-between">
                    <WordmarkIcon size={16} className="text-primary" />
                    <span className="text-caption text-text-muted">now</span>
                  </div>
                  <span className="text-label text-text">{preview(current.title)}</span>
                  <p className="text-caption text-text-secondary whitespace-pre-line">{preview(current.body)}</p>
                </div>
              </div>
            </section>
          ) : (
            <section className="rounded-[16px] border border-border bg-surface p-6">
              <ModuleEmptyState
                compact
                title={data ? "No template selected" : "Loading template…"}
                description="Choose a customer event to edit its push message."
              />
            </section>
          )}

          <section className="rounded-[16px] border border-border bg-surface p-5 shadow-2xs flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Quiet hours</h2>
                <p className="text-caption text-text-muted mt-0.5">
                  Marketing messages only · a customer&apos;s own window wins
                </p>
              </div>
              <Switch
                checked={quiet?.enabled ?? false}
                disabled={!quiet || busy}
                onCheckedChange={(enabled) => quiet && setQuietDraft({ ...quiet, enabled })}
                aria-label="Quiet hours"
              />
            </div>
            <div className="flex items-center gap-2 text-body-s text-text-muted">
              <TimePill
                id="quiet-start"
                label="Quiet hours start"
                value={quiet?.start ?? "22:00"}
                disabled={!quiet || busy || !quiet.enabled}
                onChange={(start) => quiet && setQuietDraft({ ...quiet, start })}
              />
              <span>to</span>
              <TimePill
                id="quiet-end"
                label="Quiet hours end"
                value={quiet?.end ?? "08:00"}
                disabled={!quiet || busy || !quiet.enabled}
                onChange={(end) => quiet && setQuietDraft({ ...quiet, end })}
              />
              <span className="text-caption">IST</span>
            </div>
            {quiet && quiet.start === quiet.end && (
              <p role="alert" className="text-caption text-error">
                Start and end must differ.
              </p>
            )}
          </section>
        </div>
      </div>
    </SettingsShell>
  );
}
