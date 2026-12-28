"use client";

import type { StaticImageData } from "next/image";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Check,
  ChevronUp,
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

  if (
    typeof item.icon === "function" ||
    (typeof item.icon === "object" && "$$typeof" in item.icon)
  ) {
    const IconComp = item.icon as React.ComponentType<{ className?: string }>;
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
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [profileOpen]);

  const adminInitials = "AD";
  const adminDisplayName = auth.adminEmail.split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

  const sidebarItems: SidebarItem[] = [
    {
      id: "dashboard",
      label: t.nav.dashboard,
      href: ROUTES.DASHBOARD,
      icon: LayoutDashboard,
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
      id: "publishCalendar",
      label: t.nav.publishCalendar,
      href: ROUTES.CALENDAR,
      icon: CalendarDays,
      implemented: true,
    },
    {
      id: "linksTracking",
      label: t.nav.linksTracking,
      href: ROUTES.TRACKING,
      icon: Link2,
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
      id: "analysisInsights",
      label: t.nav.analysisInsights,
      href: ROUTES.ANALYTICS,
      icon: TrendingUp,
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
                pathname === item.href || pathname?.startsWith(`${item.href}/`);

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

        {/* Bottom Sidebar Footer: Compact Profile Card + Popover */}
        <div
          ref={profileRef}
          className="relative p-3 border-t border-white/10 bg-white/[0.03]"
        >
          {profileOpen && (
            <div
              role="menu"
              className="absolute bottom-full left-3 right-3 mb-2 z-50 rounded-xl bg-white text-[#17243B] border border-[#E2E8F1] shadow-[0_12px_32px_rgba(11,25,53,0.28)] overflow-hidden"
            >
              <div className="px-3.5 py-2.5 border-b border-[#F1F5F9]">
                <div className="text-[12px] font-medium text-[#17243B] truncate">
                  {auth.adminEmail}
                </div>
                <div className="text-[11px] text-[#64748B] mt-0.5">
                  {t.adminRole}
                </div>
              </div>

              <div className="p-1.5 border-b border-[#F1F5F9]">
                <div className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
                  <Globe className="w-3.5 h-3.5" />
                  <span>{lang === "no" ? "Språk" : "Language"}</span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setLang("en");
                    setProfileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                    lang === "en"
                      ? "bg-[#EFF6FF] text-[#2563EB] font-medium"
                      : "text-[#334155] hover:bg-[#F3F6FB]"
                  }`}
                >
                  <span>English (EN)</span>
                  {lang === "en" && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setLang("no");
                    setProfileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                    lang === "no"
                      ? "bg-[#EFF6FF] text-[#2563EB] font-medium"
                      : "text-[#334155] hover:bg-[#F3F6FB]"
                  }`}
                >
                  <span>Norsk (NO)</span>
                  {lang === "no" && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              </div>

              <div className="p-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] text-[#334155] hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>{t.nav.logout}</span>
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen((prev) => !prev)}
            className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-full bg-white text-[#101E36] flex items-center justify-center text-[13px] font-bold shrink-0">
              {adminInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-semibold text-white truncate leading-tight">
                {adminDisplayName}
              </div>
              <div className="text-[12px] text-sidebar-subtitle truncate leading-tight mt-0.5">
                {t.adminRole}
              </div>
            </div>
            <ChevronUp
              className={`w-4 h-4 text-sidebar-subtitle shrink-0 transition-transform duration-150 ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
