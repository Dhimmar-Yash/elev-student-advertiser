"use client";

import type { StaticImageData } from "next/image";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import {
  BarChart3,
  CalendarDays,
  GalleryHorizontalEnd,
  Globe,
  LayoutDashboard,
  Link2,
  LogOut,
  Megaphone,
  Radio,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import ROUTES, { type AppRoutePath } from "@/utils/routes";

export interface SidebarItem {
  id: string;
  label: string;
  href: AppRoutePath;
  icon?: React.ComponentType<{ className?: string }> | StaticImageData | string;
  implemented?: boolean;
}

export interface SidebarProps {
  open: boolean;
  onClose: () => void;
  onSelectPending?: (item: SidebarItem) => void;
}

function renderSidebarIcon(item: SidebarItem) {
  if (!item.icon) return null;

  if (typeof item.icon === "function") {
    const IconComp = item.icon;
    return <IconComp className="w-[18px] h-[18px] shrink-0" />;
  }
  if (typeof item.icon === "string") {
    return (
      <span
        aria-hidden="true"
        className="w-4 h-4 shrink-0 inline-flex items-center justify-center text-[15px] leading-none"
      >
        {item.icon}
      </span>
    );
  }
  return (
    <Image
      src={item.icon}
      alt=""
      width={16}
      height={16}
      className="w-4 h-4 shrink-0"
    />
  );
}

export function Sidebar({ open, onClose, onSelectPending }: SidebarProps) {
  const pathname = usePathname();
  const { t, lang, setLang, logout, auth } = useCRMStore();

  const sidebarItems: SidebarItem[] = [
    {
      id: "dashboard",
      label: t.nav.dashboard,
      href: ROUTES.DASHBOARD,
      icon: LayoutDashboard,
      implemented: true,
    },
    {
      id: "campaigns",
      label: t.nav.campaigns,
      href: ROUTES.CAMPAIGNS,
      icon: Megaphone,
      implemented: true,
    },
    {
      id: "liveAds",
      label: t.nav.liveAds,
      href: ROUTES.LIVE_ADS,
      icon: Radio,
      implemented: true,
    },
    {
      id: "carousels",
      label: t.nav.carousels,
      href: ROUTES.CAROUSELS,
      icon: GalleryHorizontalEnd,
      implemented: true,
    },
    {
      id: "reports",
      label: t.nav.reports,
      href: ROUTES.REPORTS,
      icon: BarChart3,
      implemented: true,
    },
    {
      id: "targetGroups",
      label: t.nav.targetGroups,
      href: ROUTES.TARGET_GROUPS,
      icon: Users,
      implemented: true,
    },
    {
      id: "publishCalendar",
      label: t.nav.publishCalendar,
      href: ROUTES.CALENDAR,
      icon: CalendarDays,
      implemented: true,
    },
    {
      id: "analysisInsights",
      label: t.nav.analysisInsights,
      href: ROUTES.ANALYTICS,
      icon: TrendingUp,
      implemented: true,
    },
    {
      id: "linksTracking",
      label: t.nav.linksTracking,
      href: ROUTES.TRACKING,
      icon: Link2,
      implemented: true,
    },
  ];

  return (
    <>
      {/* Mobile / Tablet backdrop */}
      {open && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-[#0b193580] lg:hidden no-print"
          onClick={onClose}
        />
      )}

      <aside
        aria-label={t.brand}
        className={[
          "sidebar-scroll fixed inset-y-0 left-0 z-50 w-[252px] bg-sidebar text-white flex flex-col justify-between transition-transform duration-200 ease-out no-print",
          open ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0",
        ].join(" ")}
      >
        <div className="p-4 overflow-y-auto">
          <div className="flex items-center justify-between px-2 pt-2 pb-6">
            <Link
              href={ROUTES.DASHBOARD}
              onClick={onClose}
              className="block min-w-0"
            >
              <div className="flex items-center gap-2 text-lg font-bold tracking-tight">
                <Sparkles className="w-5 h-5 text-brand-bar shrink-0" />
                <span className="truncate">{t.brand}</span>
              </div>
              <p className="text-[11px] font-medium tracking-wider text-sidebar-subtitle mt-1">
                {t.brandSub}
              </p>
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="lg:hidden p-1.5 rounded-lg text-sidebar-nav hover:bg-sidebar-hover hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {sidebarItems.map((item) => {
              const isActive =
                pathname === item.href ||
                pathname?.startsWith(`${item.href}/`);

              const itemClasses = [
                "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left no-underline",
                isActive
                  ? "bg-sidebar-hover text-white shadow-sm"
                  : "bg-transparent text-sidebar-nav hover:bg-sidebar-hover/70 hover:text-white",
              ].join(" ");

              if (item.implemented) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onClose}
                    className={itemClasses}
                  >
                    {renderSidebarIcon(item)}
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectPending?.(item);
                    onClose();
                  }}
                  className={itemClasses}
                >
                  {renderSidebarIcon(item)}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Footer: Language, Admin Profile & Logout */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center justify-between px-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sidebar-subtitle">
              <Globe className="w-3.5 h-3.5" />
              {lang === "no" ? "Språk" : "Language"}
            </span>
            <div className="inline-flex items-center rounded-lg bg-[#0B1528] p-0.5 border border-white/10">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  lang === "en"
                    ? "bg-brand text-white"
                    : "text-sidebar-subtitle hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("no")}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  lang === "no"
                    ? "bg-brand text-white"
                    : "text-sidebar-subtitle hover:text-white"
                }`}
              >
                NO
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-xs font-bold shrink-0">
              AD
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {auth.adminEmail}
              </div>
              <div className="text-[11px] text-sidebar-subtitle truncate">
                {t.adminRole}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-sidebar-nav hover:text-red-200 border border-white/10 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t.nav.logout}</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
