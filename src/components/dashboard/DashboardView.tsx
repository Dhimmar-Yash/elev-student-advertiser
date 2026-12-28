"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  PauseCircle,
  Layers,
  Wallet,
  Eye,
  MousePointerClick,
  Percent,
  Coins,
  MessageSquare,
  PiggyBank,
  Download,
  SlidersHorizontal,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useCRMStore } from "@/hooks/useCRMStore";
import { StatCard } from "@/components/ui/StatCard";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/Modal";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, type TableColumn } from "@/components/ui/Table";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/empty-state";
import { AppTarget, Campaign, Platform } from "@/types/crm";
import { formatMoney } from "@/lib/formatters";
import {
  calcCPC,
  calcCTR,
  downloadCSV,
  formatCurrency,
  formatNumber,
  formatPercent,
  isWithinDatePreset,
} from "@/lib/utils";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];
const PAGE_SIZE = 10;

export function DashboardView() {
  const { state, t, lang, openCampaignDetails } = useCRMStore();

  const [duration, setDuration] = useState<string>("overall");
  const [customStart, setCustomStart] = useState<string>("2026-08-01");
  const [customEnd, setCustomEnd] = useState<string>("2027-02-28");
  const [appFilter, setAppFilter] = useState<AppTarget>("Both Apps");
  const [platformFilter, setPlatformFilter] = useState<"All" | Platform>("All");
  const [recentCount, setRecentCount] = useState<5 | 10>(5);
  const [filterOpen, setFilterOpen] = useState(false);

  // Draft values inside the filter modal (applied on "Filter" click)
  const [draftDuration, setDraftDuration] = useState<string>("overall");
  const [draftCustomStart, setDraftCustomStart] = useState<string>("2026-08-01");
  const [draftCustomEnd, setDraftCustomEnd] = useState<string>("2027-02-28");
  const [draftAppFilter, setDraftAppFilter] = useState<AppTarget>("Both Apps");
  const [draftPlatformFilter, setDraftPlatformFilter] = useState<"All" | Platform>("All");

  const activeFilterCount =
    (duration !== "overall" ? 1 : 0) +
    (appFilter !== "Both Apps" ? 1 : 0) +
    (platformFilter !== "All" ? 1 : 0);

  const openFilterModal = () => {
    setDraftDuration(duration);
    setDraftCustomStart(customStart);
    setDraftCustomEnd(customEnd);
    setDraftAppFilter(appFilter);
    setDraftPlatformFilter(platformFilter);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    setDuration(draftDuration);
    setCustomStart(draftCustomStart);
    setCustomEnd(draftCustomEnd);
    setAppFilter(draftAppFilter);
    setPlatformFilter(draftPlatformFilter);
    setFilterOpen(false);
  };

  const resetFilters = () => {
    setDraftDuration("overall");
    setDraftCustomStart("2026-08-01");
    setDraftCustomEnd("2027-02-28");
    setDraftAppFilter("Both Apps");
    setDraftPlatformFilter("All");
    setDuration("overall");
    setCustomStart("2026-08-01");
    setCustomEnd("2027-02-28");
    setAppFilter("Both Apps");
    setPlatformFilter("All");
    setFilterOpen(false);
  };

  const filteredCampaigns = useMemo(() => {
    return state.campaigns.filter((c) => {
      if (!isWithinDatePreset(c.startDate, duration, customStart, customEnd)) {
        return false;
      }
      if (
        appFilter !== "Both Apps" &&
        c.application !== appFilter &&
        c.application !== "Both Apps"
      ) {
        return false;
      }
      if (platformFilter !== "All" && !c.platforms.includes(platformFilter)) {
        return false;
      }
      return true;
    });
  }, [state.campaigns, duration, customStart, customEnd, appFilter, platformFilter]);

  const metrics = useMemo(() => {
    const activeCampaigns = filteredCampaigns.filter(
      (c) => c.status === "Active"
    ).length;
    const pausedCampaigns = filteredCampaigns.filter(
      (c) => c.status === "Paused"
    ).length;
    const totalCampaigns = filteredCampaigns.length;

    let spending = 0;
    let totalBudget = 0;
    let views = 0;
    let clicks = 0;
    let conversations = 0;

    for (const c of filteredCampaigns) {
      if (platformFilter === "All") {
        spending += c.consumption;
        totalBudget += c.budget;
        views += c.views;
        clicks += c.clicks;
        conversations += c.conversations;
      } else {
        const pb = c.platformBudgets[platformFilter];
        const ratio = c.budget > 0 && pb ? pb.budget / c.budget : 1 / Math.max(1, c.platforms.length);
        spending += pb ? pb.spent : c.consumption * ratio;
        totalBudget += pb ? pb.budget : c.budget * ratio;
        views += Math.round(c.views * ratio);
        clicks += Math.round(c.clicks * ratio);
        conversations += Math.round(c.conversations * ratio);
      }
    }

    const remainingBudget = Math.max(0, totalBudget - spending);
    const ctr = calcCTR(clicks, views);
    const cpc = calcCPC(spending, clicks);

    return {
      activeCampaigns,
      pausedCampaigns,
      totalCampaigns,
      spending,
      views,
      clicks,
      ctr,
      cpc,
      conversations,
      remainingBudget,
    };
  }, [filteredCampaigns, platformFilter]);

  const platformBreakdown = useMemo(() => {
    return PLATFORMS.map((plat) => {
      let spent = 0;
      let budget = 0;
      let clicks = 0;
      for (const c of filteredCampaigns) {
        if (!c.platforms.includes(plat)) continue;
        const pb = c.platformBudgets[plat];
        const ratio =
          c.budget > 0 && pb
            ? pb.budget / c.budget
            : 1 / Math.max(1, c.platforms.length);
        spent += pb ? pb.spent : Math.round(c.consumption * ratio);
        budget += pb ? pb.budget : Math.round(c.budget * ratio);
        clicks += Math.round(c.clicks * ratio);
      }
      return {
        platform: plat,
        spent,
        budget,
        clicks,
      };
    });
  }, [filteredCampaigns]);

  const totalPlatformSpent = useMemo(
    () => platformBreakdown.reduce((acc, p) => acc + p.spent, 0),
    [platformBreakdown]
  );

  const recentCampaigns = useMemo(() => {
    return [...filteredCampaigns]
      .sort((a, b) => b.createdDate.localeCompare(a.createdDate))
      .slice(0, recentCount);
  }, [filteredCampaigns, recentCount]);

  const recentColumns = useMemo<TableColumn<Campaign>[]>(
    () => [
      {
        key: "name",
        header: t.dashboard.campaignName,
        sortable: true,
        sortValue: (c) => c.name,
        render: (c) => (
          <Link
            href={`/campaigns/${c.slug}`}
            onClick={(e) => e.stopPropagation()}
            className="font-normal text-[#17243B] hover:text-[#2563EB] transition-colors"
          >
            {c.name}
          </Link>
        ),
      },
      {
        key: "application",
        header: t.common.application,
        sortable: true,
        sortValue: (c) => c.application,
        render: (c) => <AppBadge app={c.application} />,
      },
      {
        key: "platform",
        header: t.common.platform,
        sortable: true,
        sortValue: (c) => c.platforms.join(", "),
        render: (c) => (
          <div className="flex flex-wrap gap-1.5">
            {c.platforms.map((p) => (
              <PlatformBadge key={p} platform={p} />
            ))}
          </div>
        ),
      },
      {
        key: "budget",
        header: t.common.budget,
        sortable: true,
        sortValue: (c) => c.budget,
        className: "whitespace-nowrap font-normal",
        render: (c) => formatCurrency(c.budget, lang),
      },
      {
        key: "consumption",
        header: t.common.consumption,
        sortable: true,
        sortValue: (c) => c.consumption,
        className: "whitespace-nowrap font-normal",
        render: (c) => formatCurrency(c.consumption, lang),
      },
      {
        key: "clicks",
        header: t.common.clicks,
        sortable: true,
        sortValue: (c) => c.clicks,
        className: "whitespace-nowrap",
        render: (c) => formatNumber(c.clicks, lang),
      },
      {
        key: "views",
        header: t.common.views,
        sortable: true,
        sortValue: (c) => c.views,
        className: "whitespace-nowrap",
        render: (c) => formatNumber(c.views, lang),
      },
      {
        key: "status",
        header: t.common.status,
        sortable: true,
        sortValue: (c) => c.status,
        render: (c) => <StatusBadge status={c.status} />,
      },
    ],
    [lang, t]
  );

  const handleExportDashboardCSV = () => {
    const headers = [
      t.dashboard.campaignName,
      t.common.application,
      t.common.platforms,
      t.common.budget,
      t.common.consumption,
      t.common.remainingBudget,
      t.common.views,
      t.common.clicks,
      t.common.ctr,
      t.common.cpc,
      t.common.conversations,
      t.common.status,
    ];
    const rows = filteredCampaigns.map((c) => [
      c.name,
      c.application,
      c.platforms.join(", "),
      c.budget,
      c.consumption,
      Math.max(0, c.budget - c.consumption),
      c.views,
      c.clicks,
      formatPercent(calcCTR(c.clicks, c.views)),
      calcCPC(c.consumption, c.clicks).toFixed(2),
      c.conversations,
      c.status,
    ]);
    downloadCSV("dashboard-summary.csv", headers, rows);
  };

  const handleExportRecentCSV = () => {
    const headers = [
      t.dashboard.campaignName,
      t.common.application,
      t.common.platforms,
      t.common.budget,
      t.common.consumption,
      t.common.clicks,
      t.common.views,
      t.common.status,
    ];
    const rows = recentCampaigns.map((c) => [
      c.name,
      c.application,
      c.platforms.join(", "),
      c.budget,
      c.consumption,
      c.clicks,
      c.views,
      c.status,
    ]);
    downloadCSV(`recent-${recentCount}-campaigns.csv`, headers, rows);
  };

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="crm-page-title">{t.dashboard.title}</h1>
          <p className="crm-page-subtitle mt-0.5">{t.dashboard.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap shrink-0 mr-5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openFilterModal}
            className="h-9 px-4"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{lang === "no" ? "Filtre" : "Filters"}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[11px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </Button>
          {/* <Button
            type="button"
            size="sm"
            onClick={handleExportDashboardCSV}
            className="h-9 px-4"
          >
            <Download className="w-4 h-4" />
            {t.dashboard.exportAllCsv}
          </Button> */}
        </div>
      </div>

      {/* Filter Modal */}
      <Modal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title={lang === "no" ? "Filter" : "Filter"}
        maxWidthClass="max-w-[440px]"
        headerClassName="px-6 py-3"
        bodyClassName="px-6 pt-3 pb-5"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="mb-0 text-[13px] font-medium text-ink">
              {t.dashboard.duration}
            </Label>
            <Select
              value={draftDuration}
              onValueChange={(val) => setDraftDuration(val)}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="overall">{t.dashboard.durations.overall}</SelectItem>
                <SelectItem value="7d">{t.dashboard.durations["7d"]}</SelectItem>
                <SelectItem value="90d">{t.dashboard.durations["90d"]}</SelectItem>
                <SelectItem value="6m">{t.dashboard.durations["6m"]}</SelectItem>
                <SelectItem value="1y">{t.dashboard.durations["1y"]}</SelectItem>
                <SelectItem value="custom">{t.dashboard.durations.custom}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {draftDuration === "custom" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="mb-0 text-[13px] font-medium text-ink">
                  {t.common.fromDate}
                </Label>
                <DatePicker
                  value={draftCustomStart}
                  onChange={(e) => setDraftCustomStart(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="mb-0 text-[13px] font-medium text-ink">
                  {t.common.toDate}
                </Label>
                <DatePicker
                  value={draftCustomEnd}
                  onChange={(e) => setDraftCustomEnd(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="mb-0 text-[13px] font-medium text-ink">
              {t.common.application}
            </Label>
            <Select
              value={draftAppFilter}
              onValueChange={(val) => setDraftAppFilter(val as AppTarget)}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Both Apps">{t.common.bothApps}</SelectItem>
                <SelectItem value="Studentkalender">{t.common.studentkalender}</SelectItem>
                <SelectItem value="Elevkalender">{t.common.elevkalender}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="mb-0 text-[13px] font-medium text-ink">
              {t.common.platform}
            </Label>
            <Select
              value={draftPlatformFilter}
              onValueChange={(val) => setDraftPlatformFilter(val as "All" | Platform)}
            >
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">{t.common.allPlatforms}</SelectItem>
                {PLATFORMS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
              className="h-11 rounded-xl w-full"
            >
              {lang === "no" ? "Nullstill" : "Reset"}
            </Button>
            <Button
              type="button"
              onClick={applyFilters}
              className="h-11 rounded-xl w-full"
            >
              {lang === "no" ? "Filtrer" : "Filter"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* 10 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5">
        <StatCard
          compact
          label={t.dashboard.kpis.activeCampaigns}
          value={metrics.activeCampaigns}
          icon={Activity}
          iconColorClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.pausedCampaigns}
          value={metrics.pausedCampaigns}
          icon={PauseCircle}
          iconColorClass="bg-amber-50 text-amber-600"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.totalCampaigns}
          value={metrics.totalCampaigns}
          icon={Layers}
          iconColorClass="bg-blue-50 text-[#2563EB]"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.spending}
          value={formatCurrency(metrics.spending, lang)}
          icon={Wallet}
          iconColorClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.remainingBudget}
          value={formatCurrency(metrics.remainingBudget, lang)}
          icon={PiggyBank}
          iconColorClass="bg-teal-50 text-teal-600"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.views}
          value={formatNumber(metrics.views, lang)}
          icon={Eye}
          iconColorClass="bg-sky-50 text-sky-600"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.clicks}
          value={formatNumber(metrics.clicks, lang)}
          icon={MousePointerClick}
          iconColorClass="bg-blue-50 text-[#3B82F6]"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.ctr}
          value={formatPercent(metrics.ctr)}
          icon={Percent}
          iconColorClass="bg-violet-50 text-violet-600"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.cpc}
          value={`${metrics.cpc.toFixed(2)} ${t.common.nok}`}
          icon={Coins}
          iconColorClass="bg-orange-50 text-orange-600"
        />
        <StatCard
          compact
          label={t.dashboard.kpis.conversations}
          value={formatNumber(metrics.conversations, lang)}
          icon={MessageSquare}
          iconColorClass="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Platform-wise Advertising Consumption + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <Card className="lg:col-span-5 p-5 flex flex-col min-h-[340px]">
          <h2 className="crm-section-title mb-2">
            {t.dashboard.platformConsumption}
          </h2>
          <div className="flex-1 flex flex-col justify-between gap-2">
            {platformBreakdown.map((item, idx) => {
              const share =
                totalPlatformSpent > 0
                  ? ((item.spent / totalPlatformSpent) * 100).toFixed(1)
                  : "0.0";
              return (
                <ProgressBar
                  key={item.platform}
                  label={item.platform}
                  value={item.spent}
                  max={totalPlatformSpent || 1}
                  valueLabel={formatMoney(item.spent)}
                  variant="default"
                  size="medium"
                  tooltipPosition={idx === 0 ? "bottom" : "top"}
                  tooltipContent={
                    <div className="space-y-0.5">
                      <div className="font-medium text-[#17243B]">
                        {item.platform} · {share}%
                      </div>
                      <div className="text-[#52627A]">
                        {t.common.consumption}: {formatMoney(item.spent)}
                      </div>
                      <div className="text-[#52627A]">
                        {t.common.budget}: {formatMoney(item.budget)}
                      </div>
                      <div className="text-[#52627A]">
                        {t.common.clicks}: {formatNumber(item.clicks, lang)}
                      </div>
                    </div>
                  }
                />
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-7 p-5 flex flex-col min-h-[340px]">
          <h2 className="crm-section-title mb-3">
            {t.dashboard.platformChart}
          </h2>
          <div className="flex-1 h-[280px] min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={platformBreakdown}
                margin={{ top: 10, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F1" />
                <XAxis
                  dataKey="platform"
                  tick={{ fill: "#26364D", fontSize: 13, fontWeight: 500 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={{ stroke: "#CBD5E1" }}
                />
                <YAxis
                  tick={{ fill: "#26364D", fontSize: 12, fontWeight: 500 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={{ stroke: "#CBD5E1" }}
                  tickFormatter={(val) => formatNumber(Number(val), lang)}
                  width={68}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, lang)}
                  labelStyle={{ color: "#17243B", fontWeight: 600 }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #CBD5E1",
                    color: "#17243B",
                    fontSize: "13px",
                    boxShadow: "0 4px 16px rgba(16,30,54,0.08)",
                  }}
                />
                <Legend
                  wrapperStyle={{
                    fontSize: "13px",
                    fontWeight: 500,
                    color: "#17243B",
                    paddingTop: "6px",
                  }}
                />
                <Bar
                  dataKey="spent"
                  name={t.common.consumption}
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="budget"
                  name={t.common.budget}
                  fill="#60A5FA"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent 5 or 10 Campaigns */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="crm-section-title">
              {t.dashboard.recentCampaigns}
            </h2>
            <Tabs
              value={String(recentCount)}
              onValueChange={(val) => {
                setRecentCount(val === "10" ? 10 : 5);
              }}
              className="w-auto"
            >
              <TabsList className="bg-transparent border-0 p-0 gap-1">
                <TabsTrigger
                  value="5"
                  className="px-3 py-1 rounded-lg font-medium text-[#52627A] hover:bg-[#F3F6FB] data-[state=active]:bg-[#EFF6FF] data-[state=active]:text-[#2563EB] data-[state=active]:shadow-none"
                >
                  {t.dashboard.showLast5}
                </TabsTrigger>
                <TabsTrigger
                  value="10"
                  className="px-3 py-1 rounded-lg font-medium text-[#52627A] hover:bg-[#F3F6FB] data-[state=active]:bg-[#EFF6FF] data-[state=active]:text-[#2563EB] data-[state=active]:shadow-none"
                >
                  {t.dashboard.showLast10}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportRecentCSV}
          >
            <Download className="w-4 h-4" />
            {t.dashboard.exportRecentCsv}
          </Button>
        </div>

        <Table<Campaign>
          columns={recentColumns}
          data={recentCampaigns}
          rowKey={(c) => c.id}
          pageSize={PAGE_SIZE}
          onRowClick={(c) => openCampaignDetails(c.slug)}
          emptyContent={<EmptyState message={t.common.noData} />}
          className="[&_th]:py-2.5 [&_td]:py-2.5"
        />
      </Card>
    </div>
  );
}
