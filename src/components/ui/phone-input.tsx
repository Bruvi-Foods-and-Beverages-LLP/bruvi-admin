"use client";

import * as React from "react";
import { FormInput, type FormInputProps } from "@/components/ui/form-field";
import { DEFAULT_COUNTRY_CODE, formatPhoneInput } from "@/lib/utils/phone";

export interface PhoneInputProps
  extends Omit<FormInputProps, "type" | "value" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Global phone input that auto-fills `+91 ` when no country code is entered
 * and caps the local number after the country code to 10 digits.
 */
export const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ value, onChange, onFocus, onBlur, placeholder = "+91 9876543210", ...props }, ref) => {
    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      if (!value.trim()) {
        onChange(`${DEFAULT_COUNTRY_CODE} `);
      }
      onFocus?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = formatPhoneInput(e.target.value);
      onChange(next);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      const trimmed = value.trim();
      if (trimmed === DEFAULT_COUNTRY_CODE || trimmed === "+") {
        onChange("");
      } else if (trimmed) {
        onChange(formatPhoneInput(trimmed));
      }
      onBlur?.(e);
    };

    return (
      <FormInput
        ref={ref}
        type="tel"
        inputMode="tel"
        value={value}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        {...props}
      />
    );
  },
);
PhoneInput.displayName = "PhoneInput";
