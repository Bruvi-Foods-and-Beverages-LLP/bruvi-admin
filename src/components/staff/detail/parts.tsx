"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

export type Tone = "success" | "warning" | "error" | "neutral" | "brand" | "info";

const CHIP: Record<Tone, string> = {
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  error: "bg-error-surface text-error",
  neutral: "bg-background-subtle text-text-secondary",
  brand: "bg-surface-brand text-primary",
  info: "bg-info-surface text-info",
};

const DOT: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  neutral: "bg-text-muted",
  brand: "bg-primary",
  info: "bg-info",
};

/** The profile's status pill: tinted surface, bold caption, optional dot. */
export function Chip({ tone, dot, children, className }: { tone: Tone; dot?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-[12px] px-2.5 py-0.5 text-caption-bold tnum", CHIP[tone], className)}>
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", DOT[tone])} />}
      {children}
    </span>
  );
}

export function dotClass(tone: Tone) {
  return DOT[tone];
}

/** A grey metric tile, as on the overview ("Next 2 weeks · 80h"). */
export function Tile({
  label,
  value,
  detail,
  delta,
}: {
  label: string;
  value: string;
  detail?: React.ReactNode;
  /** Change against the period before: positive is better when [goodWhenUp]. */
  delta?: { text: string; good: boolean | null } | null;
}) {
  return (
    <div className="rounded-[12px] bg-background-subtle p-3.5">
      <p className="text-caption text-text-secondary">{label}</p>
      <p className="mt-1 text-heading-s text-text tnum">{value}</p>
      {delta && (
        <p
          className={cn(
            "mt-0.5 text-caption-bold tnum",
            delta.good === null ? "text-text-muted" : delta.good ? "text-success" : "text-error",
          )}
        >
          {delta.text}
        </p>
      )}
      {detail && <p className="mt-0.5 text-caption text-text-secondary tnum">{detail}</p>}
    </div>
  );
}

/** A profile card with a title row and optional actions. */
export function Section({
  title,
  meta,
  actions,
  children,
  className,
}: {
  title: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("flex min-w-0 flex-col gap-4 rounded-[16px] p-5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-title text-text">{title}</h2>
          {meta && <span className="text-caption text-text-muted tnum">{meta}</span>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}

/** Segmented choice: "7 days · 14 days · 30 days". */
export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-[12px] bg-background-subtle p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "cursor-pointer rounded-[8px] px-3 py-1 text-caption-bold transition-colors",
            o.value === value ? "bg-surface text-text shadow-raised" : "text-text-secondary hover:text-text",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function TabLoading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[92px] w-full rounded-[12px]" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-[16px]" />
    </div>
  );
}

export function TabError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="flex items-start gap-3 rounded-[16px] p-5">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
      <div>
        <p className="text-label-semi text-text">{message}</p>
        <Button type="button" variant="workspace" size="compact" className="mt-3" onClick={onRetry}>
          Retry
        </Button>
      </div>
    </Card>
  );
}

/** Loads a tab's data, refetches on [deps] and on live changes, never blanks what is shown. */
export function useTabData<T>(load: () => Promise<T>, deps: React.DependencyList) {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const loadRef = React.useRef(load);
  React.useLayoutEffect(() => {
    loadRef.current = load;
  });
  const reload = React.useCallback(async () => {
    try {
      setData(await loadRef.current());
      setError(null);
    } catch (e) {
      const message =
        e && typeof e === "object" && "response" in e
          ? ((e as { response?: { message?: string } }).response?.message ?? null)
          : null;
      setError(message ?? "Could not load this tab.");
    }
  }, []);
  React.useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, error, reload, setData };
}
