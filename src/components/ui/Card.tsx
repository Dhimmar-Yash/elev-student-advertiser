import * as React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  noMargin?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(function Card(
  { children, noMargin = true, className = "", ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn(
        "bg-surface border border-border-card rounded-[14px] text-ink shadow-[var(--shadow-card)] print-card min-w-0",
        noMargin ? "" : "mb-[17px]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});
Card.displayName = "Card";

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  actions?: React.ReactNode;
}

export const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  function CardHeader({ children, actions, className = "", ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn(
          "flex items-center justify-between gap-[10px] flex-wrap p-5",
          className
        )}
        {...props}
      >
        <div className="min-w-0">{children}</div>
        {actions ? (
          <div className="flex items-center gap-[7px] flex-wrap">{actions}</div>
        ) : null}
      </div>
    );
  }
);
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(function CardTitle({ children, className = "", ...props }, ref) {
  return (
    <h3
      ref={ref}
      className={cn(
        "m-0 text-[18px] font-bold text-ink leading-[1.25] tracking-tight",
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
});
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(function CardDescription({ children, className = "", ...props }, ref) {
  return (
    <p
      ref={ref}
      className={cn("m-0 mt-1 text-[12px] text-ink-muted", className)}
      {...props}
    >
      {children}
    </p>
  );
});
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function CardContent({ children, className = "", ...props }, ref) {
  return (
    <div ref={ref} className={cn("min-w-0", className)} {...props}>
      {children}
    </div>
  );
});
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function CardFooter({ children, className = "", ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn("flex items-center p-5 pt-0", className)}
      {...props}
    >
      {children}
    </div>
  );
});
CardFooter.displayName = "CardFooter";

export const CardActions = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function CardActions({ children, className = "", ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn("flex items-center gap-[9px] flex-wrap", className)}
      {...props}
    >
      {children}
    </div>
  );
});
CardActions.displayName = "CardActions";

export default Card;
