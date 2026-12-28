import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-xl border p-3.5 text-[13px] flex items-start gap-2.5",
  {
    variants: {
      variant: {
        default: "bg-[#F8FAFC] border-[#E2E8F1] text-[#17243B]",
        info: "bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]",
        destructive: "bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, ...props }, ref) => (
  <div
    ref={ref}
    role="alert"
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
));
Alert.displayName = "Alert";

export { Alert };
