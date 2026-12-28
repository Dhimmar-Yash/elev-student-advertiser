"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Megaphone,
  Radio,
  GalleryHorizontalEnd,
  BarChart3,
  Users,
  CalendarDays,
  TrendingUp,
  Link2,
  LogOut,
  Menu,
  X,
  Sparkles,
  Globe,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t, lang, setLang, logout, auth } = useCRM();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/campaigns", label: t.nav.campaigns, icon: Megaphone },
    { href: "/live-ads", label: t.nav.liveAds, icon: Radio },
    {
      href: "/coupon-carousels",
      label: t.nav.carousels,
      icon: GalleryHorizontalEnd,
    },
    { href: "/reports", label: t.nav.reports, icon: BarChart3 },
    { href: "/target-groups", label: t.nav.targetGroups, icon: Users },
    {
      href: "/publish-calendar",
      label: t.nav.publishCalendar,
      icon: CalendarDays,
    },
    {
      href: "/analysis-insights",
      label: t.nav.analysisInsights,
      icon: TrendingUp,
    },
    { href: "/links-tracking", label: t.nav.linksTracking, icon: Link2 },
  ];

  return (
    <div className="min-h-screen flex bg-[#F3F6FB] text-[#17243B]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B1935]/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[252px] bg-[#101E36] text-white flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-4 overflow-y-auto">
          <div className="flex items-center justify-between px-2 pt-2 pb-6">
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block"
            >
              <div className="flex items-center gap-2 text-lg font-bold tracking-tight">
                <Sparkles className="w-5 h-5 text-[#3B82F6]" />
                <span>{t.brand}</span>
              </div>
              <p className="text-[11px] font-medium tracking-wider text-[#9FB1CF] mt-1">
                {t.brandSub}
              </p>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#B8C6DF] hover:bg-[#263B5C]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                    isActive
                      ? "bg-[#263B5C] text-white shadow-sm"
                      : "text-[#B8C6DF] hover:bg-[#263B5C]/70 hover:text-white"
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Footer: Language, Admin Profile & Logout */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center justify-between px-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9FB1CF]">
              <Globe className="w-3.5 h-3.5" />
              {lang === "no" ? "Språk" : "Language"}
            </span>
            <div className="inline-flex items-center rounded-lg bg-[#0B1528] p-0.5 border border-white/10">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  lang === "en"
                    ? "bg-[#2563EB] text-white"
                    : "text-[#9FB1CF] hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("no")}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  lang === "no"
                    ? "bg-[#2563EB] text-white"
                    : "text-[#9FB1CF] hover:text-white"
                }`}
              >
                NO
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-8 h-8 rounded-full bg-[#2563EB] flex items-center justify-center text-xs font-bold shrink-0">
              AD
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {auth.adminEmail}
              </div>
              <div className="text-[11px] text-[#9FB1CF] truncate">
                {t.adminRole}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-[#B8C6DF] hover:text-red-200 border border-white/10 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t.nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-[252px] min-w-0 flex flex-col">
        {/* Mobile-only header to open sidebar drawer */}
        <div className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#E2E8F1] px-4 py-2.5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-lg border border-[#E2E8F1] bg-white text-[#17243B] hover:bg-[#F3F6FB]"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-[#17243B]">{t.brand}</span>
        </div>

        <main className="flex-1 p-4 sm:p-5 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
