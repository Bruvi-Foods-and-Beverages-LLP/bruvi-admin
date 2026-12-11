import * as React from "react";
import { BruviIcon, type BruviIconName } from "@/components/icons";
import { cn } from "@/lib/utils/cn";

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  leftIcon?: BruviIconName;
  selectSize?: "compact" | "default";
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      containerClassName,
      leftIcon,
      selectSize = "compact",
      children,
      ...props
    },
    ref,
  ) => (
    <div className={cn("relative flex items-center", containerClassName)}>
      {leftIcon && (
        <BruviIcon
          name={leftIcon}
          size={16}
          className="pointer-events-none absolute left-3 text-text-secondary"
        />
      )}
      <select
        ref={ref}
        className={cn(
          "w-full appearance-none rounded-[12px] border border-border-input bg-white text-[14px] font-bold text-text focus:outline-none focus:ring-2 focus:ring-focus cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
          selectSize === "compact" ? "h-9" : "h-12",
          leftIcon ? "pl-9 pr-9" : "pl-3.5 pr-9",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <BruviIcon
        name="chevron-down"
        size={16}
        className="pointer-events-none absolute right-3 text-text-secondary"
      />
    </div>
  ),
);
Select.displayName = "Select";
