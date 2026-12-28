import * as React from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  message: string;
  className?: string;
}

export function EmptyState({ message, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-8 text-center text-[#52627A]",
        className
      )}
    >
      <div className="w-10 h-10 rounded-full bg-[#F1F5F9] flex items-center justify-center mb-2.5 text-[#71809A]">
        <Inbox className="w-5 h-5" />
      </div>
      <p className="text-[14px] font-medium text-[#52627A]">{message}</p>
    </div>
  );
}
