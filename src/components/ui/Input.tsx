"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input(
    {
      label,
      error,
      helperText,
      id,
      className = "",
      containerClassName = "",
      type,
      ...props
    },
    ref
  ) {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    const hasWrapper = Boolean(label || error || helperText || containerClassName);

    const inputEl = (
      <input
        ref={ref}
        id={hasWrapper ? inputId : id}
        type={type}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={error ? `${inputId}-error` : props["aria-describedby"]}
        className={cn("crm-input", className)}
        {...props}
      />
    );

    if (!hasWrapper) {
      return inputEl;
    }

    return (
      <div className={cn("flex flex-col gap-[6px] mb-[14px]", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-[12px] font-[650] text-ink-label"
          >
            {label}
          </label>
        )}
        {inputEl}
        {error ? (
          <span
            id={`${inputId}-error`}
            className="text-[12px] text-[#ef4444] leading-[1.3]"
          >
            {error}
          </span>
        ) : helperText ? (
          <span className="text-[12px] text-ink-muted">{helperText}</span>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;
