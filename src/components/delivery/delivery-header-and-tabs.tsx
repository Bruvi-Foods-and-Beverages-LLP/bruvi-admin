"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import type { DeliverySectionTab } from "@/types/delivery";

interface DeliveryModuleHeaderProps {
  overline?: string;
  breadcrumb?: Array<{ label: string; href?: string }>;
  title: string;
  badge?: React.ReactNode;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function DeliveryModuleHeader({
  overline,
  breadcrumb,
  title,
  badge,
  subtitle,
  actions,
}: DeliveryModuleHeaderProps) {
  return (
    <div className="flex w-full flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="flex flex-col gap-1">
        {overline && (
          <span className="text-overline uppercase text-text-muted">
            {overline}
          </span>
        )}
        {breadcrumb && breadcrumb.length > 0 && (
          <div className="flex items-center gap-1.5 text-caption text-text-muted">
            {breadcrumb.map((item, idx) => (
              <React.Fragment key={item.label}>
                {idx > 0 && <span>/</span>}
                {item.href ? (
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-text"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-text-secondary">{item.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-display-s text-text">{title}</h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-body-s text-text-secondary">{subtitle}</p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center justify-end gap-2 self-stretch sm:self-auto">
          {actions}
        </div>
      )}
    </div>
  );
}

const DELIVERY_TABS: Array<{
  id: DeliverySectionTab;
  label: string;
  href: string;
}> = [
  { id: "overview", label: "Overview", href: "/delivery" },
  { id: "live", label: "Live dispatch · 7", href: "/delivery/live" },
  { id: "riders", label: "Riders · 34", href: "/delivery/riders" },
  { id: "zones", label: "Zones", href: "/delivery/zones" },
  { id: "payouts", label: "Payouts", href: "/delivery/payouts" },
  { id: "incidents", label: "Incidents · 2", href: "/delivery/incidents" },
  { id: "analytics", label: "Analytics", href: "/delivery/analytics" },
];

export function DeliveryTabBar({ active }: { active: DeliverySectionTab }) {
  return (
    <nav
      aria-label="Delivery sections"
      className="no-scrollbar flex w-full items-end gap-6 overflow-x-auto overflow-y-hidden border-b border-border [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {DELIVERY_TABS.map((tab) => {
        const isActive = active === tab.id;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            className={cn(
              "-mb-px flex h-9 items-center justify-center border-b-2 pb-2 text-label whitespace-nowrap transition-all tnum",
              isActive
                ? "border-primary text-label-semi text-text"
                : "border-transparent text-text-muted hover:border-border-input hover:text-text",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
