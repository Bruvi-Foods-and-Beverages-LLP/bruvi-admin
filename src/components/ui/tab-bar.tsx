"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export interface TabBarItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  href?: string;
  tone?: "default" | "error";
  badge?: React.ReactNode;
}

interface TabBarProps<T extends string = string> {
  items: readonly TabBarItem<T>[];
  activeId: T;
  onChange?: (id: T) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * Global underline TabBar matching Figma QA-3 (e.g. node 474:222664).
 * - Container: 37px height (36px tabs + 1px bottom border), 24px gap
 * - Typography: `text-label` (Manrope Bold 14px / 20px) for both active and inactive tabs
 * - Active: `text-text` (#0f2340) + 2px `border-primary` (#1c3a66)
 * - Inactive: `text-text-secondary` (#3f4b5e) hover `text-text`
 */
export function TabBar<T extends string = string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  className,
}: TabBarProps<T>) {
  return (
    <nav
      aria-label={ariaLabel}
      role="tablist"
      className={cn(
        "w-full h-[37px] pb-px flex items-start gap-6 border-b border-border overflow-x-auto overflow-y-hidden no-scrollbar select-none",
        className,
      )}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        const tabClassName = cn(
          "h-9 shrink-0 inline-flex items-center gap-1.5 text-label [font-variation-settings:'wght'_700] whitespace-nowrap transition-colors cursor-pointer relative",
          isActive
            ? "text-text border-b-2 border-primary pb-[2px]"
            : item.tone === "error"
              ? "text-error hover:text-error/80"
              : "text-text-secondary hover:text-text",
        );

        if (item.href) {
          return (
            <Link
              key={item.id}
              href={item.href}
              role="tab"
              aria-selected={isActive}
              aria-current={isActive ? "page" : undefined}
              className={tabClassName}
            >
              <span>{item.label}</span>
              {item.badge}
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(item.id)}
            className={tabClassName}
          >
            <span>{item.label}</span>
            {item.badge}
          </button>
        );
      })}
    </nav>
  );
}
