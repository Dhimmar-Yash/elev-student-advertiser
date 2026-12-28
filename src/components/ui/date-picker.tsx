import * as React from "react";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DatePickerProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, ...props }, ref) => {
    return (
      <div className="relative flex items-center">
        <Calendar className="w-4 h-4 text-[#52627A] pointer-events-none absolute left-3" />
        <input
          type="date"
          ref={ref}
          className={cn(
            "crm-input pl-9 pr-3 text-[13px] cursor-pointer",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
DatePicker.displayName = "DatePicker";

export { DatePicker };
