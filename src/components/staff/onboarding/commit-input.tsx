"use client";

import * as React from "react";
import { FormInput, type FormInputProps } from "@/components/ui/form-field";

interface CommitInputProps extends Omit<FormInputProps, "value" | "onChange" | "onBlur"> {
  /** The saved value. */
  value: string;
  /** Called when the user leaves the field (or presses Enter) with a changed value. */
  onCommit: (value: string) => void;
}

/**
 * An input that saves on blur, for values that only make sense once fully
 * typed (phone numbers, email, amounts), so half-typed input is never sent.
 */
export function CommitInput({ value, onCommit, onKeyDown, ...props }: CommitInputProps) {
  const [text, setText] = React.useState(value);
  const focused = React.useRef(false);

  React.useEffect(() => {
    if (!focused.current) setText(value);
  }, [value]);

  const commit = () => {
    if (text.trim() !== value.trim()) onCommit(text.trim());
  };

  return (
    <FormInput
      {...props}
      value={text}
      onFocus={() => {
        focused.current = true;
      }}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        focused.current = false;
        commit();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        onKeyDown?.(e);
      }}
    />
  );
}
