"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export type SettingsNavId =
  | "general"
  | "brand"
  | "payment"
  | "notifications"
  | "tax"
  | "integrations"
  | "roles"
  | "audit-logs"
  | "api";

const WORKSPACE_ITEMS: Array<{ id: SettingsNavId; label: string; href: string }> = [
  { id: "general", label: "General", href: "/settings" },
  { id: "brand", label: "Brand", href: "/settings/brand" },
  { id: "payment", label: "Payment", href: "/settings/payment" },
  { id: "notifications", label: "Notifications", href: "/settings/notifications" },
  { id: "tax", label: "Tax", href: "/settings/gst" },
  { id: "integrations", label: "Integrations", href: "/settings/integrations" },
];

const SECURITY_ITEMS: Array<{ id: SettingsNavId; label: string; href: string }> = [
  { id: "roles", label: "Roles & permissions", href: "/settings/roles" },
  { id: "audit-logs", label: "Audit logs", href: "/settings/audit-logs" },
  { id: "api", label: "API & developers", href: "/settings/api" },
];

export function SettingsShell({
  active,
  overline,
  title,
  actions,
  children,
}: {
  active: SettingsNavId;
  overline: string;
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-14 select-none">
      {/* Header (Figma 1136x58) */}
      <header className="w-full min-h-[58px] flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-overline-l text-text-secondary">{overline}</span>
          <h1 className="text-display-s text-text">{title}</h1>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end shrink-0">
            {actions}
          </div>
        )}
      </header>

      {/* Mobile Horizontal Nav */}
      <nav
        aria-label="Settings sections"
        className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {[...WORKSPACE_ITEMS, ...SECURITY_ITEMS].map((item) => {
          const isActive = active === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "h-9 px-3.5 rounded-[12px] inline-flex items-center whitespace-nowrap transition-colors",
                isActive
                  ? "bg-surface text-label text-text shadow-raised border border-border"
                  : "text-label-semi text-text-muted hover:text-text hover:bg-surface/60"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Desktop 240px Left Sub-Nav + 872px Main Content (gap 24px) */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
        <aside className="hidden lg:flex flex-col gap-0.5 sticky top-4">
          <div className="px-3 py-2">
            <span className="text-overline text-text-muted">Workspace</span>
          </div>
          {WORKSPACE_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "h-9 px-3 rounded-[12px] flex items-center gap-3 transition-all",
                  isActive
                    ? "bg-surface text-label text-text shadow-raised"
                    : "text-label-semi text-text-secondary hover:bg-surface/60 hover:text-text"
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "w-0.5 h-4 rounded-[1px] shrink-0",
                    isActive ? "bg-primary" : "bg-transparent"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="px-3 pt-5 pb-2">
            <span className="text-overline text-text-muted">
              Security &amp; developers
            </span>
          </div>
          {SECURITY_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={cn(
                  "h-9 px-3 rounded-[12px] flex items-center gap-3 transition-all",
                  isActive
                    ? "bg-surface text-label text-text shadow-raised"
                    : "text-label-semi text-text-secondary hover:bg-surface/60 hover:text-text"
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "w-0.5 h-4 rounded-[1px] shrink-0",
                    isActive ? "bg-primary" : "bg-transparent"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
