import * as React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

export interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: React.ReactNode;
  variant?: "default" | "inverse";
  valueTone?: "default" | "success" | "warning" | "error";
  className?: string;
}

export function KpiCard({
  label,
  value,
  sublabel,
  variant = "default",
  valueTone = "default",
  className,
}: KpiCardProps) {
  const isInverse = variant === "inverse";
  return (
    <Card
      className={cn(
        "rounded-[16px] shadow-none p-5 flex flex-col justify-between gap-2",
        isInverse && "bg-surface-inverse border-surface-inverse text-text-inverse",
        className,
      )}
    >
      <span
        className={cn(
          "text-[13px] font-medium truncate",
          isInverse ? "text-text-inverse-secondary" : "text-text-muted",
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "text-price-l font-display font-extrabold tracking-[-0.96px] tnum",
          isInverse
            ? "text-white"
            : valueTone === "success"
              ? "text-success"
              : valueTone === "warning"
                ? "text-warning"
                : valueTone === "error"
                  ? "text-error"
                  : "text-text",
        )}
      >
        {value}
      </span>
      {sublabel !== undefined && (
        <span
          className={cn(
            "text-[12px] font-medium tnum truncate",
            isInverse ? "text-text-inverse-muted" : "text-text-muted",
          )}
        >
          {sublabel}
        </span>
      )}
    </Card>
  );
}
