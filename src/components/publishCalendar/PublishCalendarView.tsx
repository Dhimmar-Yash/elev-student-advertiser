"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/Modal";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { AppTarget, CampaignStatus, Platform } from "@/types/crm";

interface CalendarEvent {
  campaignId: string;
  slug: string;
  campaignName: string;
  application: AppTarget;
  placements: Platform[];
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  area: string;
}

interface CalendarResponse {
  readOnly: boolean;
  campaigns: {
    id: string;
    slug: string;
    name: string;
    application: AppTarget;
  }[];
  events: CalendarEvent[];
}

type CalendarViewMode = "day" | "week" | "month";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];

const STATUS_PILL_STYLES: Record<CampaignStatus, string> = {
  Active: "bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100",
  Scheduled: "bg-blue-50 border-blue-300 text-blue-900 hover:bg-blue-100",
  Paused: "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100",
  Draft: "bg-slate-100 border-slate-300 text-[#26364D] hover:bg-slate-200",
  Completed: "bg-purple-50 border-purple-300 text-purple-900 hover:bg-purple-100",
};

const STATUS_DOT_LEGEND: { status: CampaignStatus; dot: string }[] = [
  { status: "Active", dot: "bg-emerald-500" },
  { status: "Scheduled", dot: "bg-blue-500" },
  { status: "Paused", dot: "bg-amber-500" },
  { status: "Draft", dot: "bg-slate-400" },
  { status: "Completed", dot: "bg-purple-500" },
];

function formatDateYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function PublishCalendarView() {
  const { t, lang } = useCRMStore();

  const [viewMode, setViewMode] = useState<CalendarViewMode>("day");
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [miniMonthCursor, setMiniMonthCursor] = useState<Date>(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(() =>
    new Date().getFullYear()
  );
  const miniHeaderRef = useRef<HTMLDivElement>(null);

  const [applicationFilter, setApplicationFilter] = useState<string>("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [campaignFilter, setCampaignFilter] = useState<string>("all");

  const [data, setData] = useState<CalendarResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        miniHeaderRef.current &&
        !miniHeaderRef.current.contains(e.target as Node)
      ) {
        setMonthPickerOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMonthPickerOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadCalendar() {
      setLoading(true);
      setErrorMsg("");
      try {
        const params = new URLSearchParams();
        if (applicationFilter !== "all") {
          params.set("application", applicationFilter);
        }
        if (platformFilter !== "all") {
          params.set("platform", platformFilter);
        }
        if (campaignFilter !== "all") {
          params.set("campaignId", campaignFilter);
        }
        const res = await fetch(
          `/api/publish-calendar?${params.toString()}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(json?.error || "Failed to load publish calendar.");
          setData(null);
        } else {
          setData(json as CalendarResponse);
        }
      } catch {
        if (!active) return;
        setErrorMsg("Unable to reach Publish Calendar API.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCalendar();
    return () => {
      active = false;
    };
  }, [applicationFilter, platformFilter, campaignFilter]);

  const locale = lang === "no" ? "nb-NO" : "en-US";
  const events = useMemo(() => data?.events || [], [data?.events]);

  // Mini Calendar Monday-first grid driven by miniMonthCursor
  const miniCalendarCells = useMemo(() => {
    const year = miniMonthCursor.getFullYear();
    const month = miniMonthCursor.getMonth();
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const startOffset = (first.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const totalCells = Math.ceil((startOffset + last.getDate()) / 7) * 7;

    const cells: {
      date: Date;
      dateStr: string;
      dayNum: number;
      inCurrentMonth: boolean;
      colIdx: number;
    }[] = [];

    for (let i = 0; i < totalCells; i++) {
      const d = new Date(year, month, 1 - startOffset + i);
      cells.push({
        date: d,
        dateStr: formatDateYMD(d),
        dayNum: d.getDate(),
        inCurrentMonth: d.getMonth() === month,
        colIdx: i % 7,
      });
    }
    return cells;
  }, [miniMonthCursor]);

  const miniMonthTitle = useMemo(() => {
    return miniMonthCursor.toLocaleDateString(locale, {
      month: "long",
      year: "numeric",
    });
  }, [miniMonthCursor, locale]);

  const shortMonthNames = useMemo(() => {
    return Array.from({ length: 12 }, (_, m) =>
      new Date(2026, m, 1).toLocaleDateString(locale, { month: "short" })
    );
  }, [locale]);

  const weekStartStr = useMemo(() => formatDateYMD(anchorDate), [anchorDate]);
  const weekEndStr = useMemo(
    () => formatDateYMD(addDays(anchorDate, 6)),
    [anchorDate]
  );
  const anchorYMD = useMemo(() => formatDateYMD(anchorDate), [anchorDate]);

  const mainGridDays = useMemo(() => {
    if (viewMode === "day") {
      return [
        {
          date: anchorDate,
          dateStr: formatDateYMD(anchorDate),
          dayNum: anchorDate.getDate(),
          inCurrentMonth: true,
        },
      ];
    }

    if (viewMode === "week") {
      return Array.from({ length: 7 }, (_, i) => {
        const d = addDays(anchorDate, i);
        return {
          date: d,
          dateStr: formatDateYMD(d),
          dayNum: d.getDate(),
          inCurrentMonth: d.getMonth() === anchorDate.getMonth(),
        };
      });
    }

    return miniCalendarCells.map((c) => ({
      date: c.date,
      dateStr: c.dateStr,
      dayNum: c.dayNum,
      inCurrentMonth: c.inCurrentMonth,
    }));
  }, [viewMode, anchorDate, miniCalendarCells]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const allNeededDates = new Set<string>();
    for (const c of miniCalendarCells) allNeededDates.add(c.dateStr);
    for (const d of mainGridDays) allNeededDates.add(d.dateStr);

    allNeededDates.forEach((dateStr) => {
      const matching = events.filter(
        (ev) => ev.startDate <= dateStr && ev.endDate >= dateStr
      );
      map.set(dateStr, matching);
    });
    return map;
  }, [miniCalendarCells, mainGridDays, events]);

  const selectedScopeTitle = useMemo(() => {
    if (campaignFilter !== "all") {
      const cmp = (data?.campaigns || []).find((c) => c.id === campaignFilter);
      if (cmp) return cmp.name;
    }
    if (platformFilter !== "all") {
      return platformFilter;
    }
    if (applicationFilter !== "all") {
      return applicationFilter;
    }
    return t.common.allPlatforms;
  }, [
    campaignFilter,
    platformFilter,
    applicationFilter,
    data?.campaigns,
    t.common.allPlatforms,
  ]);

  const periodSubtitle = useMemo(() => {
    if (viewMode === "day") {
      return anchorDate.toLocaleDateString(locale, {
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    }
    if (viewMode === "week") {
      const end = addDays(anchorDate, 6);
      const startPart = anchorDate.toLocaleDateString(locale, {
        month: "short",
        day: "numeric",
      });
      const endPart = end.toLocaleDateString(locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      return `${startPart} - ${endPart}`;
    }
    return miniMonthCursor.toLocaleDateString(locale, {
      month: "long",
      year: "numeric",
    });
  }, [viewMode, anchorDate, miniMonthCursor, locale]);

  const periodCampaignCount = useMemo(() => {
    const visibleDates =
      viewMode === "month"
        ? mainGridDays.filter((d) => d.inCurrentMonth)
        : mainGridDays;
    if (visibleDates.length === 0) return 0;
    const rangeStart = visibleDates[0].dateStr;
    const rangeEnd = visibleDates[visibleDates.length - 1].dateStr;
    return events.filter(
      (ev) => !(ev.endDate < rangeStart || ev.startDate > rangeEnd)
    ).length;
  }, [events, mainGridDays, viewMode]);

  const campaignOptions = useMemo(
    () =>
      (data?.campaigns || []).map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: c.application,
      })),
    [data?.campaigns]
  );

  const statusLabelMap: Record<CampaignStatus, string> = {
    Active: t.common.active,
    Scheduled: t.common.scheduled,
    Paused: t.common.paused,
    Draft: t.common.draft,
    Completed: t.common.completed,
  };

  const handleMiniCalendarMonthStep = (delta: number) => {
    setMiniMonthCursor(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  const handleMiniDateClick = (clickedDate: Date) => {
    setAnchorDate(clickedDate);
    setMiniMonthCursor(
      new Date(clickedDate.getFullYear(), clickedDate.getMonth(), 1)
    );
    if (viewMode === "month") {
      setViewMode("day");
    }
  };

  const hasActiveFilters =
    applicationFilter !== "all" ||
    platformFilter !== "all" ||
    campaignFilter !== "all";

  const clearAllFilters = () => {
    setApplicationFilter("all");
    setPlatformFilter("all");
    setCampaignFilter("all");
  };

  return (
    <div className="space-y-4">
      {/* Top Header + Status Legend Pill */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="crm-page-title flex items-center gap-2.5">
            <CalendarDays className="w-6 h-6 text-[#2563EB]" />
            <span>{t.publishCalendar.title}</span>
          </h1>
          <p className="crm-page-subtitle">{t.publishCalendar.subtitle}</p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-3.5 px-4 py-2 rounded-xl bg-white border border-[#E2E8F1] shadow-[0_2px_9px_rgba(21,36,60,0.04)] self-start lg:self-auto">
          {STATUS_DOT_LEGEND.map((item) => (
            <span
              key={item.status}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#26364D]"
            >
              <span className={`w-2 h-2 rounded-full ${item.dot}`} />
              <span>{statusLabelMap[item.status]}</span>
            </span>
          ))}
        </div>
      </div>

      {errorMsg && (
        <Alert variant="destructive">
          <span className="font-medium">{errorMsg}</span>
        </Alert>
      )}

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-4 items-start">
        {/* LEFT RAIL */}
        <div className="space-y-4">
          {/* Mini Month Date / Range Picker Card */}
          <Card className="p-4">
            <div
              ref={miniHeaderRef}
              className="relative flex items-center justify-between mb-3"
            >
              <button
                type="button"
                onClick={() => {
                  setPickerYear(miniMonthCursor.getFullYear());
                  setMonthPickerOpen((prev) => !prev);
                }}
                className="inline-flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-lg text-[14px] font-bold text-[#17243B] hover:bg-[#F1F5F9] capitalize transition-colors cursor-pointer"
              >
                <span>{miniMonthTitle}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    monthPickerOpen
                      ? "rotate-180 text-[#1E3A8A]"
                      : "text-[#52627A]"
                  }`}
                />
              </button>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-lg"
                  aria-label="Previous month"
                  onClick={() => handleMiniCalendarMonthStep(-1)}
                >
                  <ChevronLeft className="w-4 h-4 text-[#52627A]" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-lg"
                  aria-label="Next month"
                  onClick={() => handleMiniCalendarMonthStep(1)}
                >
                  <ChevronRight className="w-4 h-4 text-[#52627A]" />
                </Button>
              </div>

              {monthPickerOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-[#CBD5E1] bg-white shadow-xl p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => setPickerYear((y) => y - 1)}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <span className="text-[13px] font-bold text-[#17243B]">
                      {pickerYear}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => setPickerYear((y) => y + 1)}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {shortMonthNames.map((mLabel, mIdx) => {
                      const isCurrent =
                        miniMonthCursor.getFullYear() === pickerYear &&
                        miniMonthCursor.getMonth() === mIdx;
                      return (
                        <button
                          key={mLabel}
                          type="button"
                          onClick={() => {
                            const nextFirst = new Date(pickerYear, mIdx, 1);
                            setMiniMonthCursor(nextFirst);
                            setAnchorDate(nextFirst);
                            setMonthPickerOpen(false);
                          }}
                          className={`py-1.5 px-2 rounded-lg text-[12px] font-semibold capitalize transition-colors cursor-pointer ${
                            isCurrent
                              ? "bg-[#2563EB] text-white"
                              : "bg-[#F8FAFC] text-[#17243B] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                          }`}
                        >
                          {mLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 text-center mb-1.5">
              {t.publishCalendar.weekdays.map((wd) => (
                <div
                  key={wd}
                  className="text-[11px] font-semibold text-[#71809A] py-1"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Day Numbers Grid */}
            <div className="grid grid-cols-7 gap-y-1 text-center">
              {miniCalendarCells.map((cell) => {
                const isDaySelected =
                  viewMode !== "week" && cell.dateStr === anchorYMD;
                const isWeekStart =
                  viewMode === "week" && cell.dateStr === weekStartStr;
                const isWeekEnd =
                  viewMode === "week" && cell.dateStr === weekEndStr;
                const isInWeekRange =
                  viewMode === "week" &&
                  cell.dateStr >= weekStartStr &&
                  cell.dateStr <= weekEndStr;

                const dayEvents = eventsByDate.get(cell.dateStr) || [];
                const dayTooltip =
                  dayEvents.length > 0
                    ? `${dayEvents.length} campaign(s)`
                    : undefined;

                const paddedDay = String(cell.dayNum).padStart(2, "0");

                return (
                  <div
                    key={cell.dateStr}
                    className={`relative flex items-center justify-center h-9 ${
                      isInWeekRange
                        ? isWeekStart && isWeekEnd
                          ? "rounded-full bg-[#E8F0FE]"
                          : isWeekStart
                          ? "rounded-l-full bg-[#E8F0FE]"
                          : isWeekEnd
                          ? "rounded-r-full bg-[#E8F0FE]"
                          : cell.colIdx === 0
                          ? "rounded-l-full bg-[#E8F0FE]"
                          : cell.colIdx === 6
                          ? "rounded-r-full bg-[#E8F0FE]"
                          : "bg-[#E8F0FE]"
                        : ""
                    }`}
                  >
                    <button
                      type="button"
                      title={dayTooltip}
                      onClick={() => handleMiniDateClick(cell.date)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-semibold transition-colors cursor-pointer ${
                        isDaySelected || isWeekStart || isWeekEnd
                          ? "bg-[#101E36] text-white shadow-sm"
                          : isInWeekRange
                          ? "text-[#101E36] hover:bg-[#DBEAFE]"
                          : cell.inCurrentMonth
                          ? "text-[#17243B] hover:bg-[#F1F5F9]"
                          : "text-[#94A3B8] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <span>{paddedDay}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Filters Card: Application, Advertising Platform, Campaign */}
          <Card className="p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-[#17243B]">
                {t.publishCalendar.filtersTitle}
              </h2>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[12px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                >
                  {t.publishCalendar.clearAll}
                </button>
              )}
            </div>

            <div>
              <label className="crm-label">{t.common.application}</label>
              <Select
                value={applicationFilter}
                onValueChange={(val) => setApplicationFilter(val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t.common.all}</SelectItem>
                  <SelectItem value="Both Apps">{t.common.bothApps}</SelectItem>
                  <SelectItem value="Elevkalender">
                    {t.common.elevkalender}
                  </SelectItem>
                  <SelectItem value="Studentkalender">
                    {t.common.studentkalender}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="crm-label">{t.common.platform}</label>
              <Select
                value={platformFilter}
                onValueChange={(val) => setPlatformFilter(val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t.common.allPlatforms}</SelectItem>
                  {PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="crm-label">{t.publishCalendar.campaign}</label>
              <SearchableSelect
                value={campaignFilter}
                onChange={(val) => setCampaignFilter(val)}
                options={campaignOptions}
                allowAll
                allValue="all"
                allLabel={t.publishCalendar.allCampaigns}
                searchPlaceholder={t.publishCalendar.searchCampaigns}
                emptyMessage={t.publishCalendar.noCampaignsFound}
                sortAsc
              />
            </div>
          </Card>
        </div>

        {/* RIGHT MAIN SCHEDULE CARD */}
        <Card className="p-5 min-h-[540px] flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E2E8F1]">
            <div>
              <h2 className="text-[20px] font-bold text-[#17243B] leading-tight">
                {selectedScopeTitle}
              </h2>
              <p className="text-[13px] font-medium text-[#52627A] mt-0.5 capitalize">
                {periodSubtitle}
              </p>
            </div>

            <div className="flex items-center border-b border-[#E2E8F1] sm:border-b-0">
              {(
                [
                  ["day", t.publishCalendar.dayView],
                  ["week", t.publishCalendar.weekView],
                  ["month", t.publishCalendar.monthView],
                ] as const
              ).map(([modeKey, label]) => {
                const isActive = viewMode === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => {
                      setViewMode(modeKey);
                      if (modeKey === "month") {
                        setMiniMonthCursor(
                          new Date(
                            anchorDate.getFullYear(),
                            anchorDate.getMonth(),
                            1
                          )
                        );
                      }
                    }}
                    className={`px-4 py-2 text-[13px] font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
                      isActive
                        ? "border-[#101E36] text-[#17243B]"
                        : "border-transparent text-[#71809A] hover:text-[#17243B]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 flex-1 flex flex-col">
            {viewMode === "day" && (
              <>
                {(eventsByDate.get(anchorYMD) || []).length === 0 ? (
                  !loading && (
                    <div className="flex-1 flex flex-col items-center justify-center py-14 text-center">
                      <div className="w-12 h-12 rounded-full bg-[#F1F5F9] text-[#71809A] flex items-center justify-center mb-3">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <h3 className="text-[16px] font-bold text-[#17243B]">
                        {t.publishCalendar.emptyTitle}
                      </h3>
                      <p className="text-[13px] text-[#71809A] mt-1 max-w-md">
                        {t.publishCalendar.emptyDayDesc}
                      </p>
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(eventsByDate.get(anchorYMD) || []).map((ev) => (
                      <button
                        key={ev.campaignId}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                          STATUS_PILL_STYLES[ev.status]
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-[14px] text-[#17243B] leading-snug">
                            {ev.campaignName}
                          </div>
                          <StatusBadge status={ev.status} />
                        </div>
                        <div className="text-[12px] text-[#52627A]">
                          {ev.area}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <AppBadge app={ev.application} />
                          {ev.placements.map((p) => (
                            <PlatformBadge key={p} platform={p} />
                          ))}
                        </div>
                        <div className="text-[11px] font-medium text-[#52627A]">
                          {ev.startDate} → {ev.endDate}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {viewMode === "week" && (
              <>
                {periodCampaignCount === 0 ? (
                  !loading && (
                    <div className="flex-1 flex flex-col items-center justify-center py-14 text-center">
                      <div className="w-12 h-12 rounded-full bg-[#F1F5F9] text-[#71809A] flex items-center justify-center mb-3">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <h3 className="text-[16px] font-bold text-[#17243B]">
                        {t.publishCalendar.emptyTitle}
                      </h3>
                      <p className="text-[13px] text-[#71809A] mt-1 max-w-md">
                        {t.publishCalendar.emptyWeekDesc}
                      </p>
                    </div>
                  )
                ) : (
                  <div className="overflow-x-auto">
                    <div className="min-w-[780px] grid grid-cols-7 gap-2">
                      {mainGridDays.map((day) => {
                        const dayEvents = eventsByDate.get(day.dateStr) || [];
                        return (
                          <div
                            key={day.dateStr}
                            className="rounded-xl border border-[#E2E8F1] bg-[#F8FAFC]/60 p-2 min-h-[340px] flex flex-col gap-1.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setAnchorDate(day.date);
                                setViewMode("day");
                              }}
                              className="pb-2 mb-1 border-b border-[#E2E8F1] text-center cursor-pointer hover:text-[#2563EB]"
                            >
                              <div className="text-[11px] font-semibold text-[#71809A] uppercase">
                                {day.date.toLocaleDateString(locale, {
                                  weekday: "short",
                                })}
                              </div>
                              <div className="text-[14px] font-bold text-[#17243B]">
                                {day.date.toLocaleDateString(locale, {
                                  day: "2-digit",
                                  month: "short",
                                })}
                              </div>
                            </button>

                            <div className="space-y-1.5 flex-1">
                              {dayEvents.map((ev) => (
                                <button
                                  key={`${day.dateStr}-${ev.campaignId}`}
                                  type="button"
                                  onClick={() => setSelectedEvent(ev)}
                                  title={`${ev.campaignName} · ${ev.application} · ${ev.status}`}
                                  className={`w-full text-left px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                    STATUS_PILL_STYLES[ev.status]
                                  }`}
                                >
                                  <div className="truncate leading-tight">
                                    {ev.campaignName}
                                  </div>
                                  <div className="text-[10px] opacity-85 truncate mt-0.5">
                                    {ev.application === "Both Apps"
                                      ? "Both"
                                      : ev.application === "Studentkalender"
                                      ? "SK"
                                      : "EK"}{" "}
                                    · {ev.placements.join(", ")}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {viewMode === "month" && (
              <>
                {periodCampaignCount === 0 ? (
                  !loading && (
                    <div className="flex-1 flex flex-col items-center justify-center py-14 text-center">
                      <div className="w-12 h-12 rounded-full bg-[#F1F5F9] text-[#71809A] flex items-center justify-center mb-3">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <h3 className="text-[16px] font-bold text-[#17243B]">
                        {t.publishCalendar.emptyTitle}
                      </h3>
                      <p className="text-[13px] text-[#71809A] mt-1 max-w-md">
                        {t.publishCalendar.emptyMonthDesc}
                      </p>
                    </div>
                  )
                ) : (
                  <div className="overflow-x-auto">
                    <div className="min-w-[760px]">
                      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                        {t.publishCalendar.weekdays.map((day) => (
                          <div
                            key={day}
                            className="py-2 px-2 rounded-lg bg-[#EAF2FF] text-[#1E3A5F] text-[12px] font-semibold text-center"
                          >
                            {day}
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-1.5">
                        {mainGridDays.map((cell) => {
                          const dayEvents =
                            eventsByDate.get(cell.dateStr) || [];
                          const visible = dayEvents.slice(0, 2);
                          const extraCount = dayEvents.length - visible.length;

                          return (
                            <div
                              key={cell.dateStr}
                              className={`min-h-[96px] rounded-xl border p-2 flex flex-col gap-1 transition-colors ${
                                cell.inCurrentMonth
                                  ? "bg-white border-[#E2E8F1]"
                                  : "bg-[#F8FAFC] border-[#EEF2F7] opacity-65"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAnchorDate(cell.date);
                                    setViewMode("day");
                                  }}
                                  className={`text-[12px] font-bold hover:text-[#2563EB] cursor-pointer ${
                                    cell.inCurrentMonth
                                      ? "text-[#17243B]"
                                      : "text-[#71809A]"
                                  }`}
                                >
                                  {cell.dayNum}
                                </button>
                                {dayEvents.length > 0 && (
                                  <span className="text-[10px] font-semibold text-[#52627A]">
                                    {dayEvents.length}
                                  </span>
                                )}
                              </div>

                              <div className="space-y-1 flex-1">
                                {visible.map((ev) => (
                                  <button
                                    key={`${cell.dateStr}-${ev.campaignId}`}
                                    type="button"
                                    onClick={() => setSelectedEvent(ev)}
                                    title={`${ev.campaignName} · ${ev.application} · ${ev.status}`}
                                    className={`w-full text-left px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                                      STATUS_PILL_STYLES[ev.status]
                                    }`}
                                  >
                                    <div className="truncate leading-tight">
                                      {ev.campaignName}
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5 text-[10px] font-medium opacity-85 truncate">
                                      <span>
                                        {ev.application === "Both Apps"
                                          ? "Both"
                                          : ev.application === "Studentkalender"
                                          ? "SK"
                                          : "EK"}
                                      </span>
                                      <span>·</span>
                                      <span className="truncate">
                                        {ev.placements.join(", ")}
                                      </span>
                                    </div>
                                  </button>
                                ))}
                                {extraCount > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAnchorDate(cell.date);
                                      setViewMode("day");
                                    }}
                                    className="w-full text-left px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                                  >
                                    +{extraCount}{" "}
                                    {t.publishCalendar.moreCampaigns}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Read-Only Schedule Detail Dialog */}
      <Modal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={t.publishCalendar.campaignDetailsTitle}
      >
        {selectedEvent && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-base font-bold text-[#17243B]">
                  {selectedEvent.campaignName}
                </div>
                <div className="text-[#52627A] mt-0.5">{selectedEvent.area}</div>
              </div>
              <StatusBadge status={selectedEvent.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F1]">
              <div>
                <div className="text-[11px] font-semibold text-[#71809A] uppercase">
                  {t.common.application}
                </div>
                <div className="mt-1">
                  <AppBadge app={selectedEvent.application} />
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#71809A] uppercase">
                  {t.publishCalendar.dates}
                </div>
                <div className="mt-1 font-semibold text-[#17243B]">
                  {selectedEvent.startDate} → {selectedEvent.endDate}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[11px] font-semibold text-[#71809A] uppercase">
                  {t.publishCalendar.placements}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {selectedEvent.placements.map((p) => (
                    <PlatformBadge key={p} platform={p} />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F1]">
              <Link href={`/campaigns/${selectedEvent.slug}`}>
                <Button type="button" variant="outline" size="sm">
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t.common.view}
                </Button>
              </Link>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => setSelectedEvent(null)}
              >
                {t.common.close}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
