"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Plus, Search, SlidersHorizontal } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
import TargetGroupSearchSelect from "@/components/ui/TargetGroupSearchSelect";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/Pagination";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { SortColumnDef, useTableSort } from "@/hooks/useTableSort";
import { AppTarget, CarouselStatus, CouponCarousel, Platform } from "@/types/crm";
import {
  formatCurrency,
  formatNumber,
  isWithinDatePreset,
} from "@/lib/utils";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];
const PAGE_SIZE = 10;

type CarouselSortKey =
  | "campaignName"
  | "area"
  | "platform"
  | "coupon"
  | "createdDate"
  | "startDate"
  | "endDate"
  | "budget"
  | "clicks"
  | "views"
  | "status";

const CAROUSEL_SORT_COLUMNS: Record<
  CarouselSortKey,
  SortColumnDef<CouponCarousel>
> = {
  campaignName: { type: "text", getValue: (c) => c.campaignName },
  area: { type: "text", getValue: (c) => c.area },
  platform: { type: "text", getValue: (c) => c.platform },
  coupon: { type: "text", getValue: (c) => c.coupon },
  createdDate: { type: "date", getValue: (c) => c.createdDate },
  startDate: { type: "date", getValue: (c) => c.startDate },
  endDate: { type: "date", getValue: (c) => c.endDate },
  budget: { type: "number", getValue: (c) => c.budget },
  clicks: { type: "number", getValue: (c) => c.clicks },
  views: { type: "number", getValue: (c) => c.views },
  status: { type: "status", getValue: (c) => c.status },
};

export function CarouselsView() {
  const {
    state,
    t,
    lang,
    openCarouselDetails,
  } = useCRM();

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
  const [page, setPage] = useState(1);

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
    setPage(1);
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

  const {
    sortedItems: sortedCarousels,
    sortConfig,
    toggleSort,
  } = useTableSort(filtered, CAROUSEL_SORT_COLUMNS);

  const handleSort = (key: CarouselSortKey) => {
    toggleSort(key);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(sortedCarousels.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCarousels = sortedCarousels.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="crm-page-title">{t.carousels.title}</h1>
          <p className="crm-page-subtitle">{t.carousels.subtitle}</p>
        </div>
        <Button asChild>
          <Link href="/coupon-carousels/new">
            <Plus className="w-4 h-4" />
            {t.carousels.addNew}
          </Link>
        </Button>
      </div>

      {/* Compact Single-Row Filters */}
      <Card className="p-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.carousels.searchPlaceholder}
              className="pl-10"
            />
          </div>

          <div className="w-full lg:w-[230px]">
            <TargetGroupSearchSelect
              allowAll
              value={tgFilter}
              onChange={(val) => {
                setTgFilter(val);
                setPage(1);
              }}
            />
          </div>

          <div className="w-full lg:w-[210px]">
            <AreaSearchSelect
              allowAll
              value={areaFilter}
              onChange={(val) => {
                setAreaFilter(val);
                setPage(1);
              }}
            />
          </div>

          {/* Filter Dropdown Popover Trigger */}
          <div className="relative" ref={filtersRef}>
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`crm-input w-full lg:w-auto min-w-[140px] flex items-center justify-between gap-2.5 px-3.5 cursor-pointer transition-colors ${
                filtersOpen || activeAdvancedCount > 0
                  ? "!border-[#1E3A8A] text-[#17243B] font-semibold"
                  : "hover:border-[#94A3B8] text-[#17243B] font-medium"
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
                      setPage(1);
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
                      setPage(1);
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
                      setPage(1);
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
                      setPage(1);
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
      </Card>

      {/* Table */}
      <Card className="p-5">
        <Table>
          <TableHeader>
            <TableRow className="crm-thead-row">
              <SortableHeader
                label={t.dashboard.campaignName}
                sortKey="campaignName"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.area}
                sortKey="area"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.platform}
                sortKey="platform"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.carousels.coupon}
                sortKey="coupon"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.createdDate}
                sortKey="createdDate"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.startDate}
                sortKey="startDate"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.endDate}
                sortKey="endDate"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.budget}
                sortKey="budget"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.clicks}
                sortKey="clicks"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.views}
                sortKey="views"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.status}
                sortKey="status"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedCarousels.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="p-0">
                  <EmptyState message={t.common.noData} />
                </TableCell>
              </TableRow>
            ) : (
              paginatedCarousels.map((car) => (
                <TableRow
                  key={car.id}
                  onClick={() => openCarouselDetails(car.slug)}
                  className="cursor-pointer"
                >
                  <TableCell className="font-semibold">
                    <Link
                      href={`/coupon-carousels/${car.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-[#17243B] hover:text-[#2563EB]"
                    >
                      {car.campaignName}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{car.area}</TableCell>
                  <TableCell>
                    <PlatformBadge platform={car.platform} />
                  </TableCell>
                  <TableCell className="text-[13px] font-semibold text-[#2563EB]">
                    {car.coupon}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[13px] text-[#52627A]">
                    {car.createdDate}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[13px]">
                    {car.startDate}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[13px]">
                    {car.endDate}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium">
                    {formatCurrency(car.budget, lang)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatNumber(car.clicks, lang)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatNumber(car.views, lang)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={car.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          total={sortedCarousels.length}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
