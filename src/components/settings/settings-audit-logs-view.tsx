"use client";

import * as React from "react";
import Link from "next/link";
import { Copy, Search } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { ModuleEmptyState } from "@/components/feedback/module-state";
import { apiClient } from "@/lib/api/client";
import { useWorkspaceSettingsQuery } from "@/lib/settings/use-workspace-settings";
import { cn } from "@/lib/utils/cn";

type Source = "platform" | "settings" | "catalog" | "roles";

interface AuditItem {
  source: Source;
  id: string;
  occurred_at: string;
  actor_id: string | null;
  actor_name: string;
  actor_role: string | null;
  action: string;
  target: string | null;
  store_id: string | null;
  store_name: string | null;
  store_code: string | null;
  ip_address: string | null;
  device_id: string | null;
  reason: string | null;
}
interface AuditEvent extends AuditItem {
  before_value: Record<string, unknown> | null;
  after_value: Record<string, unknown> | null;
}
interface AuditPage {
  items: AuditItem[];
  total: number;
  page: number;
  limit: number;
  oldest: string | null;
  stores: Array<{ id: string; name: string; code: string }>;
}

const SOURCES: Array<{ id: Source; label: string }> = [
  { id: "platform", label: "Operations" },
  { id: "settings", label: "Settings" },
  { id: "catalog", label: "Catalog" },
  { id: "roles", label: "Staff permissions" },
];

const IST = "Asia/Kolkata";
const todayIst = () => new Date().toLocaleDateString("en-CA", { timeZone: IST });
const clock = (iso: string, seconds = false) =>
  new Date(iso)
    .toLocaleTimeString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit", ...(seconds ? { second: "2-digit" } : {}) })
    .toLowerCase();
const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: IST, weekday: "short", day: "numeric", month: "short" });

/** "REFUND_APPROVED" → "Refund approved"; text that is already readable is kept. */
const human = (text: string | null | undefined) => {
  if (!text) return "—";
  if (!/^[A-Z0-9_]+$/.test(text)) return text;
  const words = text.toLowerCase().replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};
const roleLabel = (role: string | null) => (role === "SYSTEM" || !role ? "System" : human(role));

/** Where "Open …" in the drawer goes, when the target has a page. */
function targetLink(e: AuditItem): { href: string; label: string } | null {
  const t = e.target ?? "";
  const settingsPage: Record<string, string> = {
    general: "/settings",
    brand: "/settings/brand",
    payments: "/settings/payment",
    notifications: "/settings/notifications",
  };
  if (e.source === "settings") {
    if (settingsPage[t]) return { href: settingsPage[t], label: `Open ${human(t).toLowerCase()} settings` };
    if (t.startsWith("integration:")) return { href: "/settings/integrations", label: "Open integrations" };
    if (t.startsWith("invite:")) return { href: "/settings/roles", label: "Open roles" };
    return { href: "/settings/notifications", label: "Open notifications" };
  }
  if (e.source === "roles") return { href: "/staff/roles", label: "Open staff roles" };
  const [resource, id] = t.split(" · ");
  if (resource?.toUpperCase() === "ORDER" && id) return { href: `/orders/${id}`, label: `Open order` };
  return null;
}

const show = (v: unknown) => (v === undefined ? "—" : JSON.stringify(v));

function changes(e: AuditEvent) {
  const before = e.before_value ?? {};
  const after = e.after_value ?? {};
  const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  return fields.map((field) => {
    const b = show(before[field]);
    const a = show(after[field]);
    return { field, before: b, after: a, changed: b !== a };
  });
}

const filterSelect =
  "h-9 rounded-[12px] border border-border-input bg-surface px-3 text-label text-text cursor-pointer";

/**
 * A157 Settings — Audit Logs (Figma node 829:317898) with the A157.1 entry drawer (829:318351).
 */
export function SettingsAuditLogsView() {
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<{
    search: string;
    day: string | undefined;
    actor: "people" | "system" | undefined;
    store: string | undefined;
    source: Source | undefined;
    page: number;
  }>({ search: "", day: todayIst(), actor: undefined, store: undefined, source: undefined, page: 1 });
  const [selected, setSelected] = React.useState<AuditItem | null>(null);
  const [exporting, setExporting] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const params = Object.fromEntries(
    Object.entries({ ...filter, search: filter.search || undefined }).filter(([, v]) => v !== undefined),
  ) as Record<string, string | number>;
  const history = useWorkspaceSettingsQuery<AuditPage>("audit", params);
  const data = history.data;
  const items = data?.items ?? [];
  const update = (patch: Partial<typeof filter>) => setFilter((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  React.useEffect(() => {
    const t = window.setTimeout(() => {
      setFilter((f) => (f.search === search.trim() ? f : { ...f, search: search.trim(), page: 1 }));
    }, 220);
    return () => window.clearTimeout(t);
  }, [search]);

  async function exportCsv() {
    setExporting(true);
    setNotice(null);
    try {
      const { page: _page, ...rest } = params;
      void _page;
      const blob = await apiClient.get<Blob>("/admin/settings/audit/export", { params: rest, responseType: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bruvi-audit-${filter.day ?? "all"}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  const from = data && data.total ? (data.page - 1) * data.limit + 1 : 0;
  const to = data ? Math.min(data.total, data.page * data.limit) : 0;
  const scope = filter.day === todayIst() ? "today" : filter.day ? `on ${dayLabel(filter.day)}` : "in total";

  return (
    <SettingsShell
      active="audit-logs"
      overline="SETTINGS · SECURITY"
      title="Audit logs"
      actions={
        <>
          <span className="inline-flex h-8 items-center rounded-full border border-border bg-surface px-3 text-caption-bold text-text-secondary">
            {data?.oldest
              ? `Retention · all history since ${new Date(data.oldest).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`
              : "Retention · all history"}
          </span>
          <Button type="button" size="compact" variant="workspace" disabled={exporting || !data?.total} onClick={() => void exportCsv()}>
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-[300px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              type="search"
              aria-label="Search audit log"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, order, transfer, SKU…"
              className="h-9 w-full rounded-[12px] border border-border-input bg-surface pl-9 pr-3 text-body-s text-text"
            />
          </div>
          <label className={cn(filterSelect, "relative inline-flex items-center")}>
            <span>{filter.day ? `${filter.day === todayIst() ? "Today · " : ""}${dayLabel(filter.day)}` : "All dates"}</span>
            <input
              type="date"
              aria-label="Day"
              max={todayIst()}
              value={filter.day ?? ""}
              onChange={(e) => update({ day: e.target.value || undefined })}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
          {filter.day && (
            <button type="button" onClick={() => update({ day: undefined })} className="text-label text-primary hover:underline cursor-pointer">
              All dates
            </button>
          )}
          <select
            aria-label="Actors"
            value={filter.actor ?? ""}
            onChange={(e) => update({ actor: (e.target.value || undefined) as typeof filter.actor })}
            className={filterSelect}
          >
            <option value="">All actors</option>
            <option value="people">People</option>
            <option value="system">System</option>
          </select>
          <select
            aria-label="Store"
            value={filter.store ?? ""}
            onChange={(e) => update({ store: e.target.value || undefined })}
            className={filterSelect}
          >
            <option value="">Store · All {data?.stores.length ?? ""}</option>
            {(data?.stores ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Action type"
            value={filter.source ?? ""}
            onChange={(e) => update({ source: (e.target.value || undefined) as Source | undefined })}
            className={filterSelect}
          >
            <option value="">Action type</option>
            {SOURCES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        {notice && (
          <p role="alert" className="text-caption text-error">
            {notice}
          </p>
        )}

        <section className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse">
              <thead>
                <tr className="h-10 bg-background-subtle/70 text-left">
                  {["Time", "Actor", "Action", "Target", "Store", "IP / device"].map((h) => (
                    <th key={h} className="px-4 first:pl-5 text-caption-bold uppercase tracking-wider text-text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      <ModuleEmptyState
                        compact
                        title={
                          history.error
                            ? "Unable to load the audit log"
                            : history.isPending
                              ? "Loading audit log…"
                              : `No events ${scope}`
                        }
                        description={
                          history.error?.message ??
                          (filter.day ? "Try another day or show all dates." : "Clear the search or filters to see more.")
                        }
                        actionLabel={history.error ? "Retry" : filter.day && !history.isPending ? "Show all dates" : undefined}
                        onAction={() => (history.error ? void history.refetch() : update({ day: undefined }))}
                      />
                    </td>
                  </tr>
                )}
                {items.map((e) => (
                  <tr
                    key={`${e.source}:${e.id}`}
                    onClick={() => setSelected(e)}
                    className={cn(
                      "h-14 cursor-pointer transition-colors",
                      selected?.id === e.id && selected.source === e.source ? "bg-surface-brand" : "hover:bg-background-subtle/40",
                    )}
                  >
                    <td className="pl-5 pr-4 text-body-s text-text-secondary tnum whitespace-nowrap">
                      {filter.day ? clock(e.occurred_at) : `${new Date(e.occurred_at).toLocaleDateString("en-IN", { timeZone: IST, day: "numeric", month: "short" })} · ${clock(e.occurred_at)}`}
                    </td>
                    <td className="px-4">
                      <button type="button" onClick={() => setSelected(e)} className="flex flex-col text-left">
                        <span className="text-label text-text">{e.actor_name}</span>
                        <span className="text-caption text-text-muted">{roleLabel(e.actor_role)}</span>
                      </button>
                    </td>
                    <td className="px-4 text-body-s text-text">{human(e.action)}</td>
                    <td className="px-4 text-body-s text-text-secondary max-w-[220px] truncate">{e.target || "—"}</td>
                    <td className="px-4 text-body-s text-text-secondary">{e.store_name ?? "—"}</td>
                    <td className="px-4 text-body-s text-text-secondary tnum">
                      {[e.ip_address, e.device_id].filter(Boolean).join(" · ") || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
            <span className="text-caption text-text-muted tnum">
              {data ? `${from}–${to} of ${data.total.toLocaleString("en-IN")} events ${scope}` : "—"}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                size="compact"
                variant="workspace"
                disabled={!data || data.page <= 1}
                onClick={() => update({ page: filter.page - 1 })}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="compact"
                variant="workspace"
                disabled={!data || to >= data.total}
                onClick={() => update({ page: filter.page + 1 })}
              >
                Next
              </Button>
            </div>
          </div>
        </section>
      </div>

      {selected && <AuditEntryDrawer item={selected} onClose={() => setSelected(null)} />}
    </SettingsShell>
  );
}

function AuditEntryDrawer({ item, onClose }: { item: AuditItem; onClose: () => void }) {
  const event = useWorkspaceSettingsQuery<AuditEvent>(`audit/${item.source}/${item.id}`);
  const [copied, setCopied] = React.useState<string | null>(null);
  const e = event.data;
  const rows = e ? changes(e) : [];
  const changedCount = rows.filter((r) => r.changed).length;
  const link = targetLink(item);

  const details: Array<[string, string]> = [
    ["Actor", `${item.actor_name} · ${roleLabel(item.actor_role)}`],
    ["Target", item.target || "—"],
    ["Store", item.store_name ? `${item.store_name}${item.store_code ? ` · ${item.store_code}` : ""}` : "—"],
    ["IP / device", [item.ip_address, item.device_id].filter(Boolean).join(" · ") || "—"],
    ["Reason", item.reason || "—"],
  ];

  return (
    <SlideOverDrawer
      open
      onClose={onClose}
      overline={`AUDIT EVENT · ${clock(item.occurred_at, true)}`}
      title={human(item.action)}
      subtitle={
        <span className="tnum">
          {item.id.slice(0, 13)} · {SOURCES.find((s) => s.id === item.source)?.label.toLowerCase()} ·{" "}
          {new Date(item.occurred_at).toLocaleDateString("en-IN", { timeZone: IST, weekday: "short", day: "numeric", month: "short", year: "numeric" })}
        </span>
      }
      widthClassName="max-w-[480px]"
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          <span role="status" className="mr-auto text-caption text-text-muted">
            {copied}
          </span>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            disabled={!e}
            onClick={() =>
              void navigator.clipboard
                .writeText(JSON.stringify(e, null, 2))
                .then(() => setCopied("Copied"))
                .catch(() => setCopied("Copy failed"))
            }
          >
            <Copy className="h-4 w-4" />
            Copy event JSON
          </Button>
          {link && (
            <Button asChild variant="default" size="compact">
              <Link href={link.href}>{link.label}</Link>
            </Button>
          )}
        </div>
      }
    >
      <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-3">
        {details.map(([k, v]) => (
          <React.Fragment key={k}>
            <dt className="text-body-s text-text-secondary">{k}</dt>
            <dd className="text-label text-text break-words">{v}</dd>
          </React.Fragment>
        ))}
      </dl>

      <div className="flex items-baseline justify-between">
        <h3 className="text-title text-text">Changes</h3>
        <span className="text-caption text-text-muted">
          {e ? `${changedCount} field${changedCount === 1 ? "" : "s"} changed` : ""}
        </span>
      </div>
      {event.error ? (
        <ModuleEmptyState compact title="Unable to load this event" description={event.error.message} actionLabel="Retry" onAction={() => void event.refetch()} />
      ) : !e ? (
        <p className="text-caption text-text-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-[12px] border border-border bg-background-subtle px-3.5 py-2.5 text-caption text-text-secondary">
          This event recorded no field values.
        </p>
      ) : (
        <div className="overflow-hidden rounded-[12px] border border-border">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr className="h-9 bg-background-subtle text-left">
                <th className="w-[34%] px-3 text-caption-bold uppercase tracking-wider text-text-muted">Field</th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">Before</th>
                <th className="px-3 text-caption-bold uppercase tracking-wider text-text-muted">After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.field} className="h-11 align-middle">
                  <td className="px-3 text-caption text-text-secondary font-mono truncate">{r.field}</td>
                  <td className="px-3">
                    <span className={cn("inline-block max-w-full truncate rounded px-1.5 font-mono text-caption", r.changed ? "bg-error-surface text-error" : "text-text-secondary")}>
                      {r.before}
                    </span>
                  </td>
                  <td className="px-3">
                    <span className={cn("inline-block max-w-full truncate rounded px-1.5 font-mono text-caption", r.changed ? "bg-success-surface text-success" : "text-text-secondary")}>
                      {r.after}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SlideOverDrawer>
  );
}
