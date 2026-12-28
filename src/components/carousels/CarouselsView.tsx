"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Plus, Search, SlidersHorizontal } from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
import TargetGroupSearchSelect from "@/components/ui/TargetGroupSearchSelect";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Table, type TableColumn } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/empty-state";
import { AppTarget, CarouselStatus, CouponCarousel, Platform } from "@/types/crm";
import {
  formatCurrency,
  formatNumber,
  isWithinDatePreset,
} from "@/lib/utils";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];
const PAGE_SIZE = 10;

export function CarouselsView() {
  const {
    state,
    t,
    lang,
    openCarouselDetails,
  } = useCRMStore();

  const [search, setSearch] = useState("");
  const [duration, setDuration] = useState("all");
  const [customStart, setCustomStart] = useState("2026-10-01");
  const [customEnd, setCustomEnd] = useState("2027-02-28");
  const [platformFilter, setPlatformFilter] = useState<"All" | Platform>("All");
  const [statusFilter, setStatusFilter] = useState<"All" | CarouselStatus>(
    "All"
  );
  const [appFilter, setAppFilter] = useState<"All" | AppTarget>("All");
  const [tgFilter, setTgFilter] = useState<string>("All");
  const [areaFilter, setAreaFilter] = useState<number | "ALL">("ALL");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest("[data-radix-popper-content-wrapper]") ||
        target.closest('[role="listbox"]')
      ) {
        return;
      }
      if (filtersRef.current && !filtersRef.current.contains(target)) {
        setFiltersOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const activeAdvancedCount =
    (duration !== "all" ? 1 : 0) +
    (platformFilter !== "All" ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0) +
    (appFilter !== "All" ? 1 : 0);

  const resetAdvancedFilters = () => {
    setDuration("all");
    setPlatformFilter("All");
    setStatusFilter("All");
    setAppFilter("All");
  };

  const filtered = useMemo(() => {
    return state.carousels.filter((car) => {
      if (
        search.trim() &&
        !car.campaignName.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      if (!isWithinDatePreset(car.createdDate, duration, customStart, customEnd)) {
        return false;
      }
      if (platformFilter !== "All" && car.platform !== platformFilter) {
        return false;
      }
      if (statusFilter !== "All" && car.status !== statusFilter) {
        return false;
      }
      if (
        appFilter !== "All" &&
        car.application !== appFilter &&
        (appFilter === "Both Apps" || car.application !== "Both Apps")
      ) {
        return false;
      }
      if (tgFilter !== "All" && car.targetGroupId !== tgFilter) {
        return false;
      }
      if (areaFilter !== "ALL" && car.areaId !== areaFilter) {
        return false;
      }
      return true;
    });
  }, [
    state.carousels,
    search,
    duration,
    customStart,
    customEnd,
    platformFilter,
    statusFilter,
    appFilter,
    tgFilter,
    areaFilter,
  ]);

  const columns = useMemo<TableColumn<CouponCarousel>[]>(
    () => [
      {
        key: "campaignName",
        header: t.dashboard.campaignName,
        sortable: true,
        sortValue: (car) => car.campaignName,
        render: (car) => (
          <Link
            href={`/coupon-carousels/${car.slug}`}
            onClick={(e) => e.stopPropagation()}
            className="font-normal text-[#17243B] hover:text-[#2563EB]"
          >
            {car.campaignName}
          </Link>
        ),
      },
      {
        key: "area",
        header: t.common.area,
        sortable: true,
        sortValue: (car) => car.area,
        className: "whitespace-nowrap",
        render: (car) => car.area,
      },
      {
        key: "platform",
        header: t.common.platform,
        sortable: true,
        sortValue: (car) => car.platform,
        render: (car) => <PlatformBadge platform={car.platform} />,
      },
      {
        key: "coupon",
        header: t.carousels.coupon,
        sortable: true,
        sortValue: (car) => car.coupon,
        className: "text-[13.5px] font-normal text-[#334155]",
        render: (car) => car.coupon,
      },
      {
        key: "createdDate",
        header: t.common.createdDate,
        sortable: true,
        sortValue: (car) => car.createdDate,
        className: "whitespace-nowrap text-[13px] text-[#52627A]",
        render: (car) => car.createdDate,
      },
      {
        key: "startDate",
        header: t.common.startDate,
        sortable: true,
        sortValue: (car) => car.startDate,
        className: "whitespace-nowrap text-[13px]",
        render: (car) => car.startDate,
      },
      {
        key: "endDate",
        header: t.common.endDate,
        sortable: true,
        sortValue: (car) => car.endDate,
        className: "whitespace-nowrap text-[13px]",
        render: (car) => car.endDate,
      },
      {
        key: "budget",
        header: t.common.budget,
        sortable: true,
        sortValue: (car) => car.budget,
        className: "whitespace-nowrap font-normal",
        render: (car) => formatCurrency(car.budget, lang),
      },
      {
        key: "clicks",
        header: t.common.clicks,
        sortable: true,
        sortValue: (car) => car.clicks,
        className: "whitespace-nowrap",
        render: (car) => formatNumber(car.clicks, lang),
      },
      {
        key: "views",
        header: t.common.views,
        sortable: true,
        sortValue: (car) => car.views,
        className: "whitespace-nowrap",
        render: (car) => formatNumber(car.views, lang),
      },
      {
        key: "status",
        header: t.common.status,
        sortable: true,
        sortValue: (car) => car.status,
        render: (car) => <StatusBadge status={car.status} />,
      },
    ],
    [lang, t]
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="crm-page-title">{t.carousels.title}</h1>
          <p className="crm-page-subtitle mt-0.5">{t.carousels.subtitle}</p>
        </div>
        <Button asChild>
          <Link href="/coupon-carousels/new">
            <Plus className="w-4 h-4" />
            {t.carousels.addNew}
          </Link>
        </Button>
      </div>

      {/* Unified Filters & Table Card */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              placeholder={t.carousels.searchPlaceholder}
              className="pl-10 h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)] focus:shadow-[0_3px_12px_rgba(37,99,235,0.12)]"
            />
          </div>

          <div className="w-full lg:w-[230px]">
            <TargetGroupSearchSelect
              allowAll
              value={tgFilter}
              onChange={(val) => {
                setTgFilter(val);
              }}
              buttonClassName="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]"
            />
          </div>

          <div className="w-full lg:w-[210px]">
            <AreaSearchSelect
              allowAll
              value={areaFilter}
              onChange={(val) => {
                setAreaFilter(val);
              }}
              buttonClassName="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]"
            />
          </div>

          {/* Filter Dropdown Popover Trigger */}
          <div className="relative" ref={filtersRef}>
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`crm-input h-10 w-full lg:w-auto min-w-[140px] flex items-center justify-between gap-2.5 px-3.5 cursor-pointer bg-white rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)] transition-colors ${
                filtersOpen || activeAdvancedCount > 0
                  ? "!border-[#1E3A8A] text-[#17243B] font-semibold"
                  : "border-[#EEF2F7] hover:border-[#CBD5E1] text-[#17243B] font-medium"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" />
                <span>{t.publishCalendar.filtersTitle}</span>
                {activeAdvancedCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[11px] font-bold">
                    {activeAdvancedCount}
                  </span>
                )}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  filtersOpen ? "rotate-180 text-[#1E3A8A]" : "text-[#52627A]"
                }`}
              />
            </button>

            {filtersOpen && (
              <div className="absolute right-0 top-full mt-2 z-40 w-[320px] sm:w-[360px] rounded-2xl border border-[#CBD5E1] bg-white shadow-xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F1]">
                  <span className="text-[13px] font-bold text-[#17243B]">
                    {t.publishCalendar.filtersTitle}
                  </span>
                  {activeAdvancedCount > 0 && (
                    <button
                      type="button"
                      onClick={resetAdvancedFilters}
                      className="text-[12px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      {t.publishCalendar.clearAll}
                    </button>
                  )}
                </div>

                <div>
                  <label className="crm-label">{t.dashboard.duration}</label>
                  <Select
                    value={duration}
                    onValueChange={(val) => {
                      setDuration(val);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        {t.carousels.durations.all}
                      </SelectItem>
                      <SelectItem value="today">
                        {t.carousels.durations.today}
                      </SelectItem>
                      <SelectItem value="week">
                        {t.carousels.durations.week}
                      </SelectItem>
                      <SelectItem value="month">
                        {t.carousels.durations.month}
                      </SelectItem>
                      <SelectItem value="3m">
                        {t.carousels.durations["3m"]}
                      </SelectItem>
                      <SelectItem value="6m">
                        {t.carousels.durations["6m"]}
                      </SelectItem>
                      <SelectItem value="year">
                        {t.carousels.durations.year}
                      </SelectItem>
                      <SelectItem value="custom">
                        {t.carousels.durations.custom}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {duration === "custom" && (
                  <div className="grid grid-cols-2 gap-2">
                    <DatePicker
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                    />
                    <DatePicker
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                    />
                  </div>
                )}

                <div>
                  <label className="crm-label">{t.common.platform}</label>
                  <Select
                    value={platformFilter}
                    onValueChange={(val) => {
                      setPlatformFilter(val as "All" | Platform);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">
                        {t.common.allPlatforms}
                      </SelectItem>
                      {PLATFORMS.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="crm-label">{t.common.status}</label>
                  <Select
                    value={statusFilter}
                    onValueChange={(val) => {
                      setStatusFilter(val as "All" | CarouselStatus);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">
                        {t.common.allStatuses}
                      </SelectItem>
                      <SelectItem value="Active">{t.common.active}</SelectItem>
                      <SelectItem value="Paused">{t.common.paused}</SelectItem>
                      <SelectItem value="Scheduled">
                        {t.common.scheduled}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="crm-label">{t.common.application}</label>
                  <Select
                    value={appFilter}
                    onValueChange={(val) => {
                      setAppFilter(val as "All" | AppTarget);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">
                        {t.common.all} ({t.common.application})
                      </SelectItem>
                      <SelectItem value="Studentkalender">
                        {t.common.studentkalender}
                      </SelectItem>
                      <SelectItem value="Elevkalender">
                        {t.common.elevkalender}
                      </SelectItem>
                      <SelectItem value="Both Apps">
                        {t.common.bothApps}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        </div>
        <Table<CouponCarousel>
          columns={columns}
          data={filtered}
          rowKey={(car) => car.id}
          pageSize={PAGE_SIZE}
          onRowClick={(car) => openCarouselDetails(car.slug)}
          emptyContent={<EmptyState message={t.common.noData} />}
        />
      </Card>
    </div>
  );
}
