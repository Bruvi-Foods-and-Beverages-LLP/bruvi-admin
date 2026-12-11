"use client";

import * as React from "react";
import Link from "next/link";
import { BruviIcon, type BruviIconName } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/**
 * Same-shape card states (Recipes WP4).
 *
 * A screen keeps its page header, tabs and every card frame in place while data loads, fails or
 * comes back empty; only the card *body* changes. So a card looks the same size and sits in the
 * same place in all four states: loading, error, empty and full.
 */

// ── Card frame ──────────────────────────────────────────────────────────────

export interface CardShellProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  /** Body padding; off for cards whose body is a full-bleed table. */
  padded?: boolean;
}

/** Figma card frame: 16px radius, 1px border, no shadow; optional header row. */
export function CardShell({ title, subtitle, actions, padded = true, className, children, ...rest }: CardShellProps) {
  const hasHeader = title !== undefined || actions !== undefined;
  return (
    <section className={cn("w-full rounded-[16px] border border-border bg-surface overflow-hidden flex flex-col", className)} {...rest}>
      {hasHeader && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="flex flex-col gap-0.5 min-w-0">
            {title !== undefined && <h3 className="text-heading-s text-text truncate">{title}</h3>}
            {subtitle !== undefined && <p className="text-caption text-text-muted truncate">{subtitle}</p>}
          </div>
          {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("flex flex-col", padded && "p-5", padded && hasHeader && "pt-4")}>{children}</div>
    </section>
  );
}

// ── Empty ───────────────────────────────────────────────────────────────────

export interface CardEmptyProps {
  icon?: BruviIconName;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  /** Smaller paddings and icon for side cards. */
  compact?: boolean;
  className?: string;
}

/** Empty body inside a card: brand icon tile, bold title, muted line, optional action. */
export function CardEmpty({ icon = "file", title, description, actionLabel, actionHref, onAction, compact = false, className }: CardEmptyProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "py-7 px-4 gap-2.5" : "py-12 px-6 gap-3",
        className
      )}
    >
      <div
        className={cn(
          "rounded-[12px] bg-surface-brand text-primary flex items-center justify-center shrink-0",
          compact ? "h-10 w-10" : "h-12 w-12"
        )}
        aria-hidden
      >
        <BruviIcon name={icon} size={compact ? 18 : 22} />
      </div>
      <div className="flex flex-col gap-1 max-w-[340px]">
        <p className="text-[14px] font-extrabold text-text">{title}</p>
        {description && <p className="text-[12px] leading-relaxed text-text-muted">{description}</p>}
      </div>
      {actionLabel && actionHref && (
        <Button asChild variant="workspace" size="sm" className="mt-1">
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      )}
      {actionLabel && !actionHref && onAction && (
        <Button variant="workspace" size="sm" className="mt-1" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

// ── Error ───────────────────────────────────────────────────────────────────

export interface CardErrorProps {
  title?: string;
  /** The reason, when there is one worth showing. */
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
}

/** Error body inside a card: what failed, the reason, and Retry. */
export function CardError({ title = "Could not load this", message, onRetry, compact = false, className }: CardErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-center justify-between gap-4 rounded-[12px] border border-error/20 bg-error-surface/30",
        compact ? "p-3" : "p-4",
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-10 w-10 rounded-[12px] bg-error-surface text-error flex items-center justify-center shrink-0" aria-hidden>
          <BruviIcon name="alert" size={18} />
        </div>
        <div className="min-w-0">
          <p className="text-[14px] font-extrabold text-text">{title}</p>
          {message && <p className="text-[12px] text-error font-medium break-words">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button variant="workspace" size="compact" onClick={onRetry} className="shrink-0">
          Retry
        </Button>
      )}
    </div>
  );
}

// ── Skeletons ───────────────────────────────────────────────────────────────

const bone = "animate-pulse rounded-[4px] bg-background-subtle";

/** A grey placeholder bar. */
export function SkeletonBar({ className }: { className?: string }) {
  return <div className={cn(bone, "h-3.5", className)} aria-hidden />;
}

export interface TableSkeletonRowsProps {
  rows?: number;
  /** One Tailwind width class per column (e.g. "w-40", "flex-1"); the row mirrors the real grid. */
  columns: string[];
  /** Matches the real row height so the table does not jump when data arrives. */
  rowClassName?: string;
}

/** Placeholder rows the same height and column layout as the real rows. */
export function TableSkeletonRows({ rows = 5, columns, rowClassName = "h-14 px-5 gap-4" }: TableSkeletonRowsProps) {
  return (
    <div className="divide-y divide-border" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className={cn("w-full flex items-center", rowClassName)}>
          {columns.map((width, c) => (
            <div key={c} className={cn("shrink-0", width)}>
              <SkeletonBar className={c === 0 ? "w-3/4" : "w-1/2"} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A KPI value placeholder: label, big number, caption. */
export function StatSkeleton({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  const tone = inverse ? "bg-white/15" : "bg-background-subtle";
  return (
    <div className={cn("flex flex-col gap-2", className)} role="status" aria-label="Loading">
      <div className={cn("animate-pulse rounded-[4px] h-3 w-20", tone)} />
      <div className={cn("animate-pulse rounded-[4px] h-7 w-24", tone)} />
      <div className={cn("animate-pulse rounded-[4px] h-3 w-28", tone)} />
    </div>
  );
}

/** Generic card body placeholder: a few lines of text. */
export function CardBodySkeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)} role="status" aria-label="Loading">
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBar key={i} className={i === lines - 1 ? "w-2/3" : "w-full"} />
      ))}
    </div>
  );
}
