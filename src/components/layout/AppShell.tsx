"use client";

import React, { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useCRMStore } from "@/hooks/useCRMStore";
import translate from "@/utils/translate";
import { Header } from "./Header";
import { Sidebar, type SidebarItem } from "./Sidebar";

export interface AppShellProps {
  title?: string;
  subtitle?: string;
  onExport?: () => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  onExport,
  actions,
  children,
}: AppShellProps) {
  const { t } = useCRMStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState<SidebarItem | null>(null);

  return (
    <div className="min-h-screen flex bg-page-bg text-ink">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelectPending={(item) => setPendingItem(item)}
      />

      <div className="flex-1 lg:pl-[252px] min-w-0 flex flex-col">
        <Header
          title={title}
          subtitle={subtitle}
          mobileTitle={title ? undefined : t.brand}
          onOpenSidebar={() => setSidebarOpen(true)}
          onExport={onExport}
          actions={actions}
        />

        <main className="flex-1 p-4 sm:p-5 max-w-[1600px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={Boolean(pendingItem)}
        title={
          pendingItem
            ? `${pendingItem.label} — ${translate.MODULE_PENDING_TITLE}`
            : ""
        }
        message={translate.MODULE_PENDING_DESCRIPTION}
        confirmLabel={translate.OK}
        hideCancel
        onConfirm={() => setPendingItem(null)}
        onCancel={() => setPendingItem(null)}
      />
    </div>
  );
}

export default AppShell;
