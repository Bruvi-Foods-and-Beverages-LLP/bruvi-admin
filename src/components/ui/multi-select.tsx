"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { formControlClass } from "@/components/ui/form-field";
import { cn } from "@/lib/utils/cn";

export interface MultiSelectOption {
  value: string;
  label: string;
  /** Shorter text for the closed control; defaults to `label`. */
  shortLabel?: string;
  description?: string;
}

export interface MultiSelectProps {
  id?: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  emptyText?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Dropdown with a checkbox per option. The closed control lists the picks comma-separated,
 * wrapping onto a second line before it shortens the rest to "+N more".
 */
export function MultiSelect({
  id,
  options,
  value,
  onChange,
  placeholder = "Select…",
  emptyText = "Nothing to choose yet.",
  invalid,
  disabled,
  className,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const listId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Keep the order of the options, not the order of clicks.
  const selected = options.filter((o) => value.includes(o.value));
  const toggle = (v: string, on: boolean) =>
    onChange(on ? options.filter((o) => o.value === v || value.includes(o.value)).map((o) => o.value) : value.filter((x) => x !== v));

  const names = selected.map((o) => o.shortLabel ?? o.label);
  const summary = names.join(", ");

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        title={summary || undefined}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          formControlClass(invalid),
          "h-auto min-h-12 py-2.5 pr-9 text-left cursor-pointer flex items-center",
          open && "border-2 border-primary"
        )}
      >
        {names.length === 0 ? (
          <span className="text-gray-400">{placeholder}</span>
        ) : (
          <span className="line-clamp-2 break-words">{summary}</span>
        )}
        {names.length > 1 && (
          <span className="ml-2 shrink-0 rounded-full bg-background-subtle px-2 py-0.5 text-caption-bold text-text-secondary tnum">
            {names.length}
          </span>
        )}
        <ChevronDown
          className={cn(
            "pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-multiselectable
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-[12px] border border-border bg-surface p-1.5 shadow-floating"
        >
          {options.length === 0 ? (
            <p className="px-3 py-2.5 text-body-s text-text-muted">{emptyText}</p>
          ) : (
            options.map((o) => (
              <Checkbox
                key={o.value}
                checked={value.includes(o.value)}
                onCheckedChange={(on) => toggle(o.value, on)}
                title={<span className="text-body-s text-text">{o.label}</span>}
                description={o.description}
                className="items-center rounded-[8px] px-2.5 py-2 hover:bg-background-subtle"
              />
            ))
          )}
          {value.length > 0 && (
            <div className="mt-1 flex items-center justify-between border-t border-border px-2.5 pt-2 pb-1">
              <span className="text-caption text-text-muted tnum">{value.length} selected</span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-caption-bold text-primary hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
