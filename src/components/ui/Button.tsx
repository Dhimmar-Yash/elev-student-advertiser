"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";
import { Spinner } from "./Spinner";

export type ButtonVariant =
  | "primary"
  | "default"
  | "secondary"
  | "outline"
  | "danger"
  | "destructive"
  | "ghost"
  | "link";

export type ButtonSize =
  | "small"
  | "sm"
  | "medium"
  | "default"
  | "large"
  | "lg"
  | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  asChild?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white border border-brand hover:bg-brand-hover hover:border-brand-hover shadow-sm",
  default:
    "bg-brand text-white border border-brand hover:bg-brand-hover hover:border-brand-hover shadow-sm",
  secondary:
    "bg-surface text-ink-secondary border border-border-button hover:bg-[#f6f9fc]",
  outline:
    "bg-white text-ink border border-[#CBD5E1] hover:bg-[#F1F5F9]",
  danger:
    "bg-danger-bg text-danger-text border border-danger-border hover:bg-[#ffe4e4]",
  destructive:
    "bg-red-600 text-white border border-red-600 hover:bg-red-700 shadow-sm",
  ghost: "border border-transparent bg-transparent text-ink hover:bg-[#F1F5F9]",
  link: "border border-transparent bg-transparent text-brand underline-offset-4 hover:underline",
};

const sizeClasses: Record<ButtonSize, string> = {
  small: "px-[9px] py-[6px] text-[12px] [line-height:normal] rounded-[9px]",
  sm: "px-3 py-1.5 rounded-lg text-[13px]",
  medium: "px-[14px] py-[10px] text-[14px] [line-height:normal] rounded-[9px]",
  default: "px-4 py-2 text-[13px] sm:text-[14px] rounded-xl",
  large: "px-[18px] py-[12px] text-[16px] [line-height:normal] rounded-[9px]",
  lg: "px-5 py-2.5 text-[15px] rounded-xl",
  icon: "h-9 w-9 rounded-xl",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "default",
      loading = false,
      disabled = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      asChild = false,
      className = "",
      type = "button",
      children,
      ...props
    },
    ref
  ) {
    const isDisabled = disabled || loading;
    const isPrimary =
      variant === "primary" ||
      variant === "default" ||
      variant === "destructive";
    const classes = cn(
      "inline-flex items-center justify-center gap-1.5 font-semibold transition-colors whitespace-nowrap",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
      "disabled:opacity-60 disabled:cursor-not-allowed",
      variantClasses[variant],
      sizeClasses[size],
      fullWidth ? "w-full" : "",
      className
    );

    if (asChild) {
      return (
        <Slot ref={ref} className={classes} {...props}>
          {children}
        </Slot>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={classes}
        {...props}
      >
        {loading ? (
          <Spinner
            size="small"
            className={isPrimary ? "border-white/40 border-t-white" : undefined}
          />
        ) : (
          leftIcon
        )}
        {children}
        {!loading && rightIcon}
      </button>
    );
  }
);

Button.displayName = "Button";

export const buttonVariants = (opts?: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) =>
  cn(
    "inline-flex items-center justify-center gap-1.5 font-semibold transition-colors whitespace-nowrap",
    variantClasses[opts?.variant ?? "primary"],
    sizeClasses[opts?.size ?? "default"],
    opts?.className
  );

export default Button;
