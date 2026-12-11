"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { ModuleEmptyState } from "@/components/feedback/module-state";
import { SettingsShell } from "@/components/settings/settings-shell";
import { IntegrationDrawer } from "@/components/settings/settings-integration-drawer";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import type {
  IntegrationLogEntry,
  IntegrationOverview,
  PartnerIntegration,
  PartnerStatus,
  PartnerTone,
} from "@/lib/settings/integrations";
import { useWorkspaceSettingsQuery } from "@/lib/settings/use-workspace-settings";
import { cn } from "@/lib/utils/cn";

type Filter = "all" | "connected" | "attention";

const TONE: Record<PartnerTone, string> = {
  neutral: "bg-background-subtle text-text-secondary",
  brand: "bg-surface-brand text-primary",
  orange: "bg-warning-surface text-warning",
  red: "bg-error-surface text-error",
  blue: "bg-info-surface text-info",
  green: "bg-success-surface text-success",
};

interface Card {
  id: string;
  name: string;
  category: string;
  monogram: string;
  tone: PartnerTone;
  status: PartnerStatus;
  description: string;
  footer: string;
  partner?: PartnerIntegration;
  href?: string;
}

const STATUS_LABEL: Record<PartnerStatus, string> = {
  "N/A": "N/A",
  CONNECTED: "Connected",
  PAUSED: "Paused",
  ERROR: "Error",
};

function StatusChip({ status }: { status: PartnerStatus }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-caption-bold",
        status === "CONNECTED" && "bg-success-surface text-success",
        status === "PAUSED" && "bg-warning-surface text-warning",
        status === "ERROR" && "bg-error-surface text-error",
        status === "N/A" && "border border-border bg-background-subtle text-text-muted",
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** A155 Settings — Integrations (Figma node 829:315864) */
export function SettingsIntegrationsView() {
  const status = useWorkspaceSettingsQuery<IntegrationOverview>("integrations");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);

  const partners = status.data?.partners ?? [];
  const cards: Card[] = [
    ...partners.map((p) => ({
      id: p.key,
      name: p.name,
      category: p.category,
      monogram: p.monogram,
      tone: p.tone,
      status: p.status,
      description: p.description,
      footer: p.last_synced_at ? `Last sync ${when(p.last_synced_at)}` : "Not connected",
      partner: p,
    })),
    ...(status.data?.providers ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      monogram: p.name[0],
      tone: "brand" as const,
      status: (p.configured ? "CONNECTED" : "N/A") as PartnerStatus,
      description: "Built into BRUVI · set in deployment configuration",
      footer: p.configured ? "Configured" : "Not configured",
      href: p.href,
    })),
  ];
  const search = query.trim().toLowerCase();
  const matches = (c: Card) =>
    (filter === "all" ||
      (filter === "connected" ? c.status === "CONNECTED" : c.status === "ERROR" || c.status === "PAUSED")) &&
    `${c.name} ${c.category}`.toLowerCase().includes(search);
  const filtered = cards.filter(matches);
  const counts: Record<Filter, number> = {
    all: cards.length,
    connected: cards.filter((c) => c.status === "CONNECTED").length,
    attention: cards.filter((c) => c.status === "ERROR" || c.status === "PAUSED").length,
  };
  const filters: Array<{ id: Filter; label: string }> = [
    { id: "all", label: "All" },
    { id: "connected", label: "Connected" },
    { id: "attention", label: "Needs attention" },
  ];
  const open = partners.find((p) => p.key === openKey);

  return (
    <SettingsShell
      active="integrations"
      overline="SETTINGS · WORKSPACE"
      title="Integrations"
      actions={
        <>
          <Button type="button" size="compact" variant="workspace" onClick={() => setLogOpen(true)}>
            View sync log
          </Button>
          <Button asChild size="compact" variant="default">
            <Link href="/settings/api">Browse integrations</Link>
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-[260px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              type="search"
              aria-label="Search integrations"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search integrations"
              className="h-9 w-full rounded-[12px] border border-border-input bg-surface pl-9 pr-3 text-body-s text-text"
            />
          </div>
          {filters.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-[18px] px-3.5 text-label",
                filter === id ? "bg-primary text-white" : "border border-border-input bg-surface text-text",
              )}
            >
              {id === "attention" && <span className="h-1.5 w-1.5 rounded-full bg-error" aria-hidden />}
              {label} · {status.data ? counts[id] : "—"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {!filtered.length && (
            <section className="col-span-full rounded-[16px] border border-border bg-surface">
              <ModuleEmptyState
                title={
                  status.error
                    ? "Unable to load integrations"
                    : status.isPending
                      ? "Loading integrations…"
                      : filter === "attention"
                        ? "Nothing needs attention"
                        : filter === "connected"
                          ? "No connected integrations"
                          : "No matching integrations"
                }
                description={status.error?.message ?? "Clear the search or change the filter to see more integrations."}
                actionLabel={status.error ? "Retry" : undefined}
                onAction={() => void status.refetch()}
              />
            </section>
          )}
          {filtered.map((card) => (
            <section
              key={card.id}
              className={cn(
                "flex min-h-[210px] flex-col gap-3 rounded-[16px] border bg-surface p-5 shadow-2xs",
                card.status === "ERROR" ? "border-error" : "border-border",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[15px] font-extrabold",
                      TONE[card.tone],
                    )}
                    aria-hidden
                  >
                    {card.monogram}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-label text-text">{card.name}</h3>
                    <p className="text-caption text-text-muted">{card.category}</p>
                  </div>
                </div>
                <StatusChip status={card.status} />
              </div>
              <p className="flex-1 text-caption text-text-secondary">{card.description}</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-caption text-text-muted">{card.footer}</span>
                {card.partner ? (
                  <button
                    type="button"
                    onClick={() => setOpenKey(card.id)}
                    className="text-label text-primary hover:underline cursor-pointer"
                  >
                    Configure
                  </button>
                ) : card.href ? (
                  <Link href={card.href} className="text-label text-primary hover:underline">
                    Open
                  </Link>
                ) : null}
              </div>
            </section>
          ))}
          {status.data && filter === "all" && !search && (
            <Link
              href="/settings/api"
              className="flex min-h-[210px] flex-col items-center justify-center gap-1.5 rounded-[16px] border border-dashed border-border-input text-center hover:bg-background-subtle/50"
            >
              <Plus className="h-5 w-5 text-text-secondary" aria-hidden />
              <span className="text-label text-text">Browse integrations</span>
              <span className="text-caption text-text-muted">Or use the API &amp; webhooks</span>
            </Link>
          )}
        </div>
      </div>

      {open && status.data && (
        <IntegrationDrawer
          key={`${open.key}:${open.revision}`}
          partner={open}
          stores={status.data.stores}
          queryKey={status.queryKey}
          onClose={() => setOpenKey(null)}
        />
      )}
      {logOpen && <SyncLogDrawer partners={partners} onClose={() => setLogOpen(false)} />}
    </SettingsShell>
  );
}

function SyncLogDrawer({ partners, onClose }: { partners: PartnerIntegration[]; onClose: () => void }) {
  const log = useWorkspaceSettingsQuery<{ items: IntegrationLogEntry[] }>("integrations/log");
  const names = new Map(partners.map((p) => [p.key, p.name]));
  const items = log.data?.items ?? [];
  return (
    <SlideOverDrawer
      open
      onClose={onClose}
      title="Sync log"
      subtitle="No partner is connected, so nothing has synced yet. Settings changes are listed here."
      widthClassName="max-w-[480px]"
    >
      {items.length === 0 ? (
        <ModuleEmptyState
          compact
          title={log.error ? "Unable to load the log" : log.isPending ? "Loading…" : "No activity yet"}
          description={log.error?.message ?? "Changes made in a Configure drawer appear here."}
          actionLabel={log.error ? "Retry" : undefined}
          onAction={() => void log.refetch()}
        />
      ) : (
        <ul className="divide-y divide-border rounded-[12px] border border-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-0.5 px-4 py-3">
              <span className="text-label text-text">
                {names.get(item.integration_key) ?? item.integration_key} · {item.action}
              </span>
              <span className="text-caption text-text-muted">
                {item.actor_name} · {when(item.occurred_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SlideOverDrawer>
  );
}
