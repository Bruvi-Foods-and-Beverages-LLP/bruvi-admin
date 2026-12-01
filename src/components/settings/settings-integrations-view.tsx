"use client";

import * as React from "react";
import { Plus, Search } from "lucide-react";
import { SettingsShell } from "@/components/settings/settings-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

type IntegrationFilter = "all" | "connected" | "attention";

interface IntegrationCardItem {
  id: string;
  badge: string;
  badgeTone: "warm" | "error" | "info" | "success" | "brand";
  name: string;
  category: string;
  status: "Connected" | "Error";
  warningBanner?: string;
  description?: string;
  footerLeft: string;
}

const INITIAL_INTEGRATIONS: IntegrationCardItem[] = [
  {
    id: "swiggy",
    badge: "S",
    badgeTone: "warm",
    name: "Swiggy",
    category: "Partner delivery",
    status: "Connected",
    warningBanner: "Paused at Indiranagar · 8:05 am",
    footerLeft: "Menu synced 9:38 am",
  },
  {
    id: "zomato",
    badge: "Z",
    badgeTone: "error",
    name: "Zomato",
    category: "Partner delivery",
    status: "Connected",
    warningBanner: "Paused at Indiranagar · 8:05 am",
    footerLeft: "Menu synced 9:38 am",
  },
  {
    id: "tally",
    badge: "T",
    badgeTone: "info",
    name: "Tally Prime",
    category: "Accounting",
    status: "Connected",
    description: "Daily vouchers & GST ledgers",
    footerLeft: "Last sync 2:00 am",
  },
  {
    id: "google",
    badge: "G",
    badgeTone: "brand",
    name: "Google Profile",
    category: "Business listings",
    status: "Connected",
    description: "12 listings · hours synced",
    footerLeft: "Last sync 9:30 am",
  },
  {
    id: "segment",
    badge: "S",
    badgeTone: "success",
    name: "Segment",
    category: "Analytics events",
    status: "Connected",
    description: "App, kiosk & POS events · 2.4 M today",
    footerLeft: "Streaming · live",
  },
  {
    id: "petpooja",
    badge: "P",
    badgeTone: "info",
    name: "Petpooja import",
    category: "Legacy POS data",
    status: "Error",
    warningBanner: "Disconnected · token expired 28 Sep",
    footerLeft: "Last sync 27 Sep",
  },
  {
    id: "whatsapp",
    badge: "W",
    badgeTone: "success",
    name: "WhatsApp API",
    category: "Business messaging",
    status: "Connected",
    description: "9 approved templates · quality rating High",
    footerLeft: "Last message 9:41 am",
  },
  {
    id: "slack",
    badge: "#",
    badgeTone: "warm",
    name: "Slack",
    category: "Ops alerts",
    status: "Connected",
    description: "#ops-alerts · #finance-recon",
    footerLeft: "Last alert 9:37 am",
  },
];

/**
 * A155 Settings — Integrations (Figma node 474:259614)
 */
export function SettingsIntegrationsView() {
  const [items, setItems] = React.useState<IntegrationCardItem[]>(INITIAL_INTEGRATIONS);
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<IntegrationFilter>("all");
  const [toast, setToast] = React.useState<string | null>(null);

  const connectedCount = items.filter((i) => i.status === "Connected").length;
  const attentionCount = items.filter((i) => i.status === "Error").length;

  const filtered = React.useMemo(() => {
    return items.filter((item) => {
      if (filter === "connected" && item.status !== "Connected") return false;
      if (filter === "attention" && item.status !== "Error") return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleReconnect = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
            ...item,
            status: "Connected",
            warningBanner: undefined,
            description: "OAuth token refreshed",
            footerLeft: "Synced just now",
          }
          : item
      )
    );
    showToast("Integration reconnected");
  };

  return (
    <SettingsShell
      active="integrations"
      overline="SETTINGS · WORKSPACE"
      title="Integrations"
      actions={
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => showToast("Opened integration sync log")}
          >
            View sync log
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => showToast("Browsing 40+ marketplace integrations")}
          >
            Browse integrations
          </Button>
        </>
      }
    >
      {toast && (
        <div className="fixed top-20 right-6 z-50 rounded-[12px] bg-primary px-4 py-2.5 text-caption-bold text-white shadow-floating">
          {toast}
        </div>
      )}

      <div className="flex flex-col gap-5">
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search integrations"
              className="w-full h-9 rounded-[12px] border border-border-input bg-surface pl-9 pr-3 text-body-s text-text placeholder:text-gray-400 focus:outline-none focus:border-2 focus:border-primary"
            />
          </div>

          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "h-9 px-3.5 rounded-full text-label transition-colors cursor-pointer tnum",
              filter === "all"
                ? "bg-primary text-white"
                : "border border-border-input bg-surface text-text hover:bg-background-subtle"
            )}
          >
            All · {items.length}
          </button>

          <button
            type="button"
            onClick={() => setFilter("connected")}
            className={cn(
              "h-9 px-3.5 rounded-full text-label transition-colors cursor-pointer tnum",
              filter === "connected"
                ? "bg-primary text-white"
                : "border border-border-input bg-surface text-text hover:bg-background-subtle"
            )}
          >
            Connected · {connectedCount}
          </button>

          <button
            type="button"
            onClick={() => setFilter("attention")}
            className={cn(
              "h-9 px-3.5 rounded-full text-label inline-flex items-center gap-1.5 transition-colors cursor-pointer tnum",
              filter === "attention"
                ? "bg-primary text-white"
                : "border border-border-input bg-surface text-text hover:bg-background-subtle"
            )}
          >
            <span className="h-2 w-2 rounded-full bg-error" />
            <span>Needs attention · {attentionCount}</span>
          </button>
        </div>

        {/* 3-Column Integration Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const isError = item.status === "Error";
            return (
              <section
                key={item.id}
                className={cn(
                  "rounded-[16px] bg-surface p-5 shadow-2xs flex flex-col justify-between gap-4 border",
                  isError ? "border-error" : "border-border"
                )}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          "h-10 w-10 rounded-[12px] flex items-center justify-center text-label shrink-0",
                          item.badgeTone === "warm" && "bg-surface-warm text-category-coffee",
                          item.badgeTone === "error" && "bg-error-surface text-error",
                          item.badgeTone === "info" && "bg-info-surface text-info",
                          item.badgeTone === "brand" && "bg-surface-brand text-primary",
                          item.badgeTone === "success" && "bg-success-surface text-success"
                        )}
                      >
                        {item.badge}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <h3 className="text-label text-text truncate">{item.name}</h3>
                        <span className="text-caption text-text-muted truncate">
                          {item.category}
                        </span>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption-bold shrink-0",
                        isError
                          ? "bg-error-surface text-error"
                          : "bg-success-surface text-success"
                      )}
                    >
                      {item.status}
                    </span>
                  </div>

                  {item.warningBanner && (
                    <div
                      className={cn(
                        "rounded-[10px] px-3 py-2 text-caption-bold",
                        isError
                          ? "bg-error-surface text-error"
                          : "bg-warning-surface text-warning"
                      )}
                    >
                      {!isError && "● "}
                      {item.warningBanner}
                    </div>
                  )}

                  {item.description && (
                    <p className="text-caption text-text-secondary">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-caption text-text-muted">{item.footerLeft}</span>
                  {isError ? (
                    <Button
                      type="button"
                      variant="default"
                      size="compact"
                      onClick={() => handleReconnect(item.id)}
                    >
                      Reconnect
                    </Button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => showToast(`Configuring ${item.name}`)}
                      className="text-label text-text hover:text-primary transition-colors cursor-pointer"
                    >
                      Configure
                    </button>
                  )}
                </div>
              </section>
            );
          })}

          {/* Browse 40+ integrations dashed card */}
          <button
            type="button"
            onClick={() => showToast("Browsing 40+ marketplace integrations")}
            className="rounded-[16px] border border-dashed border-border-input bg-background-subtle/50 hover:bg-background-subtle p-6 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer min-h-[168px]"
          >
            <Plus className="h-5 w-5 text-text-muted" />
            <span className="text-label text-text">Browse 40+ integrations</span>
            <span className="text-caption text-text-muted">
              Or use the API &amp; webhooks
            </span>
          </button>
        </div>
      </div>
    </SettingsShell>
  );
}
