"use client";

import * as React from "react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField, FormInput } from "@/components/ui/form-field";
import { Switch } from "@/components/ui/switch";
import { WordmarkIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";

type ChannelKey = "push" | "sms" | "whatsapp" | "email";

interface NotificationEventRow {
  id: string;
  group: "CUSTOMERS" | "STAFF & OPS ALERTS";
  title: string;
  subtitle: string;
  channels: Record<ChannelKey, boolean>;
  templateVersion: string;
  sentToday: number;
  templateTitle: string;
  templateBody: string;
}

const INITIAL_EVENTS: NotificationEventRow[] = [
  {
    id: "order-accepted",
    group: "CUSTOMERS",
    title: "Order accepted",
    subtitle: "App & QR orders",
    channels: { push: true, sms: false, whatsapp: false, email: false },
    templateVersion: "Template v2",
    sentToday: 618,
    templateTitle: "We're brewing your order",
    templateBody: "{order_no} is confirmed at BRUVI {store}. Ready in about 5 min.",
  },
  {
    id: "order-ready",
    group: "CUSTOMERS",
    title: "Order ready",
    subtitle: "Pick up notification",
    channels: { push: true, sms: true, whatsapp: true, email: false },
    templateVersion: "Template v3",
    sentToday: 412,
    templateTitle: "Your order is ready",
    templateBody: "{order_no} is ready at BRUVI {store}.\nPick it up at the counter.",
  },
  {
    id: "order-delayed",
    group: "CUSTOMERS",
    title: "Order delayed",
    subtitle: "10+ min past promise",
    channels: { push: true, sms: true, whatsapp: false, email: false },
    templateVersion: "Template v1",
    sentToday: 19,
    templateTitle: "Taking a couple more minutes",
    templateBody: "{first_name}, {order_no} at BRUVI {store} is finishing up now.",
  },
  {
    id: "refund-issued",
    group: "CUSTOMERS",
    title: "Refund issued",
    subtitle: "Includes RF reference",
    channels: { push: true, sms: true, whatsapp: true, email: true },
    templateVersion: "Template v2",
    sentToday: 14,
    templateTitle: "Refund processed",
    templateBody: "Refund for {order_no} at BRUVI {store} has been initiated.",
  },
  {
    id: "kds-offline",
    group: "STAFF & OPS ALERTS",
    title: "KDS offline",
    subtitle: "After 2 min · mgr + HQ",
    channels: { push: true, sms: true, whatsapp: true, email: false },
    templateVersion: "Ops v2",
    sentToday: 2,
    templateTitle: "KDS heartbeat lost",
    templateBody: "KDS screen offline at BRUVI {store}. Check store Wi-Fi.",
  },
  {
    id: "stock-out",
    group: "STAFF & OPS ALERTS",
    title: "Stock out",
    subtitle: "Auto-86 at a store",
    channels: { push: true, sms: false, whatsapp: true, email: false },
    templateVersion: "Ops v1",
    sentToday: 5,
    templateTitle: "Auto-86 triggered",
    templateBody: "An ingredient hit 0 at BRUVI {store}. Menu items paused.",
  },
  {
    id: "cash-variance",
    group: "STAFF & OPS ALERTS",
    title: "Cash variance",
    subtitle: "Over ₹200 at shift close",
    channels: { push: true, sms: false, whatsapp: false, email: true },
    templateVersion: "Ops v1",
    sentToday: 1,
    templateTitle: "Drawer variance flagged",
    templateBody: "Shift close variance reported at BRUVI {store}.",
  },
];

const TEMPLATE_VARS = ["{order_no}", "{store}", "{first_name}"];

/**
 * A153 Settings — Notifications (Figma node 474:258836)
 */
export function SettingsNotificationsView() {
  const [events, setEvents] = React.useState<NotificationEventRow[]>(INITIAL_EVENTS);
  const [selectedId, setSelectedId] = React.useState<string>("order-ready");
  const [quietHours, setQuietHours] = React.useState(true);
  const [quietFrom, setQuietFrom] = React.useState("10:00 pm");
  const [quietTo, setQuietTo] = React.useState("8:00 am");
  const [toast, setToast] = React.useState<string | null>(null);

  const selected = events.find((e) => e.id === selectedId) ?? events[1];

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const toggleChannel = (eventId: string, channel: ChannelKey) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? {
            ...ev,
            channels: { ...ev.channels, [channel]: !ev.channels[channel] },
          }
          : ev
      )
    );
  };

  const updateSelectedTemplate = (patch: Partial<NotificationEventRow>) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === selected.id ? { ...ev, ...patch } : ev))
    );
  };

  const insertVariable = (token: string) => {
    updateSelectedTemplate({
      templateBody: `${selected.templateBody}${selected.templateBody.endsWith(" ") ? "" : " "}${token}`,
    });
  };

  const previewBody = selected.templateBody
    .replaceAll("{order_no}", "A-047")
    .replaceAll("{store}", "Indiranagar")
    .replaceAll("{first_name}", "Kavya");

  const renderGroup = (group: "CUSTOMERS" | "STAFF & OPS ALERTS") => {
    const groupRows = events.filter((e) => e.group === group);
    return (
      <React.Fragment key={group}>
        <tr className="h-8 bg-background-subtle border-y border-border">
          <td colSpan={5} className="px-6 text-overline text-text-muted">
            {group}
          </td>
        </tr>
        {groupRows.map((ev) => {
          const isSelected = ev.id === selected.id;
          return (
            <tr
              key={ev.id}
              onClick={() => setSelectedId(ev.id)}
              className={cn(
                "h-16 transition-colors cursor-pointer",
                isSelected ? "bg-surface-brand/55" : "hover:bg-background-subtle/40"
              )}
            >
              <td className="px-6 py-2">
                <div className="flex flex-col">
                  <span className="text-label text-text">{ev.title}</span>
                  <span
                    className={cn(
                      "text-caption",
                      isSelected ? "text-primary" : "text-text-muted"
                    )}
                  >
                    {isSelected ? "Editing template →" : ev.subtitle}
                  </span>
                </div>
              </td>
              {(["push", "sms", "whatsapp", "email"] as const).map((ch) => (
                <td
                  key={ch}
                  className="px-3 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex justify-center">
                    <Checkbox
                      checked={ev.channels[ch]}
                      onCheckedChange={() => toggleChannel(ev.id, ch)}
                      aria-label={`${ev.title} ${ch}`}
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

  return (
    <SettingsShell
      active="notifications"
      overline="SETTINGS · WORKSPACE"
      title="Notifications"
      actions={
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => showToast(`Test notification sent for "${selected.title}"`)}
          >
            Send test
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => showToast("Notification rules & templates saved")}
          >
            Save changes
          </Button>
        </>
      }
    >
      {toast && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        {/* Left: Events & channels matrix */}
        <section className="rounded-[16px] border border-border bg-surface shadow-2xs overflow-hidden min-w-0">
          <div className="p-6 pb-4">
            <h2 className="text-title text-text">Events &amp; channels</h2>
            <p className="text-caption text-text-muted mt-0.5">
              SMS is used as fallback when push isn&apos;t delivered in 60 s
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse">
              <thead>
                <tr className="h-9 border-t border-border bg-background-subtle/50 text-left">
                  <th className="px-6 text-caption-bold uppercase tracking-wider text-text-muted">
                    Event
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-center w-20">
                    Push
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-center w-20">
                    SMS
                  </th>
                  <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted text-center w-24">
                    WhatsApp
                  </th>
                  <th className="px-4 text-caption-bold uppercase tracking-wider text-text-muted text-center w-20">
                    Email
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {renderGroup("CUSTOMERS")}
                {renderGroup("STAFF & OPS ALERTS")}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Template Editor + Lock Screen Preview + Quiet hours */}
        <div className="flex flex-col gap-6">
          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div>
              <h2 className="text-title text-text">{selected.title} · Push</h2>
              <p className="text-caption text-text-muted mt-0.5 tnum">
                {selected.templateVersion} · sent {selected.sentToday} times today
              </p>
            </div>

            <FormField label="Title" htmlFor="notif-tpl-title">
              <FormInput
                id="notif-tpl-title"
                value={selected.templateTitle}
                onChange={(e) =>
                  updateSelectedTemplate({ templateTitle: e.target.value })
                }
              />
            </FormField>

            <div className="flex flex-col gap-2">
              <label htmlFor="notif-tpl-body" className="text-label text-text">
                Message
              </label>
              <textarea
                id="notif-tpl-body"
                value={selected.templateBody}
                onChange={(e) =>
                  updateSelectedTemplate({ templateBody: e.target.value })
                }
                className="w-full min-h-20 rounded-[12px] border-2 border-primary bg-surface px-3 py-2 text-body-s text-text outline-none resize-none"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {TEMPLATE_VARS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVariable(v)}
                    className="rounded-[6px] bg-background-subtle border border-border px-2 py-0.5 text-caption text-text-secondary hover:text-text cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Lock Screen Preview */}
            <div className="rounded-[16px] bg-surface-inverse p-4 flex flex-col gap-2.5">
              <span className="text-overline text-text-inverse-secondary">
                PREVIEW · LOCK SCREEN
              </span>
              <div className="rounded-[12px] bg-surface p-3.5 flex flex-col gap-1 shadow-raised">
                <div className="flex items-center justify-between">
                  <WordmarkIcon size={16} className="text-primary" />
                  <span className="text-caption text-text-muted">now</span>
                </div>
                <span className="text-label text-text">{selected.templateTitle}</span>
                <p className="text-caption text-text-secondary whitespace-pre-line">
                  {previewBody}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-surface p-6 shadow-2xs flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-title text-text">Quiet hours</h2>
                <p className="text-caption text-text-muted">
                  Marketing messages only
                </p>
              </div>
              <Switch
                checked={quietHours}
                onCheckedChange={setQuietHours}
                aria-label="Quiet hours"
              />
            </div>

            <div className="flex items-center gap-2">
              <FormInput
                value={quietFrom}
                onChange={(e) => setQuietFrom(e.target.value)}
                disabled={!quietHours}
                className="h-9 text-center tnum"
              />
              <span className="text-body-s text-text-muted">to</span>
              <FormInput
                value={quietTo}
                onChange={(e) => setQuietTo(e.target.value)}
                disabled={!quietHours}
                className="h-9 text-center tnum"
              />
              <span className="text-caption text-text-muted shrink-0">IST</span>
            </div>
          </section>
        </div>
      </div>
    </SettingsShell>
  );
}
