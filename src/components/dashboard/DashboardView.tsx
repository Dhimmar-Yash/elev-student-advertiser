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
import { useCRM } from "@/context/CRMContext";
import { StatCard } from "@/components/ui/StatCard";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { AppTarget, Campaign, Platform } from "@/types/crm";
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

type DashboardSortKey =
  | "name"
  | "application"
  | "platform"
  | "status"
  | "budget"
  | "consumption"
  | "clicks"
  | "views";

const DASHBOARD_SORT_COLUMNS: Record<DashboardSortKey, SortColumnDef<Campaign>> = {
  name: { type: "text", getValue: (c) => c.name },
  application: { type: "text", getValue: (c) => c.application },
  platform: { type: "text", getValue: (c) => c.platforms.join(", ") },
  status: { type: "status", getValue: (c) => c.status },
  budget: { type: "number", getValue: (c) => c.budget },
  consumption: { type: "number", getValue: (c) => c.consumption },
  clicks: { type: "number", getValue: (c) => c.clicks },
  views: { type: "number", getValue: (c) => c.views },
};

export function DashboardView() {
  const { state, t, lang, openCampaignDetails } = useCRM();

  const [duration, setDuration] = useState<string>("overall");
  const [customStart, setCustomStart] = useState<string>("2026-08-01");
  const [customEnd, setCustomEnd] = useState<string>("2027-02-28");
  const [appFilter, setAppFilter] = useState<AppTarget>("Both Apps");
  const [platformFilter, setPlatformFilter] = useState<"All" | Platform>("All");
  const [recentCount, setRecentCount] = useState<5 | 10>(5);
  const [page, setPage] = useState(1);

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

  const maxPlatformSpent = Math.max(
    1,
    ...platformBreakdown.map((p) => p.spent)
  );

  const recentCampaigns = useMemo(() => {
    return [...filteredCampaigns]
      .sort((a, b) => b.createdDate.localeCompare(a.createdDate))
      .slice(0, recentCount);
  }, [filteredCampaigns, recentCount]);

  const {
    sortedItems: sortedRecentCampaigns,
    sortConfig,
    toggleSort,
  } = useTableSort(recentCampaigns, DASHBOARD_SORT_COLUMNS);

  const handleSort = (key: DashboardSortKey) => {
    toggleSort(key);
    setPage(1);
  };

  const totalPages = Math.max(
    1,
    Math.ceil(sortedRecentCampaigns.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedRecentCampaigns = sortedRecentCampaigns.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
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
    const rows = sortedRecentCampaigns.map((c) => [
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
        <Button
          type="button"
          size="sm"
          onClick={handleExportDashboardCSV}
          className="shrink-0 h-9 px-4"
        >
          <Download className="w-4 h-4" />
          {t.dashboard.exportAllCsv}
        </Button>
      </div>

      {/* Filters Card */}
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 min-w-[200px] flex-1 sm:flex-initial">
            <Label className="mb-0 whitespace-nowrap text-[#52627A]">
              {t.dashboard.duration}:
            </Label>
            <div className="w-full sm:w-44">
              <Select
                value={duration}
                onValueChange={(val) => {
                  setDuration(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 py-1.5">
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
          </div>

          <div className="flex items-center gap-2 min-w-[200px] flex-1 sm:flex-initial">
            <Label className="mb-0 whitespace-nowrap text-[#52627A]">
              {t.common.application}:
            </Label>
            <div className="w-full sm:w-44">
              <Select
                value={appFilter}
                onValueChange={(val) => {
                  setAppFilter(val as AppTarget);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 py-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Both Apps">{t.common.bothApps}</SelectItem>
                  <SelectItem value="Studentkalender">{t.common.studentkalender}</SelectItem>
                  <SelectItem value="Elevkalender">{t.common.elevkalender}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2 min-w-[190px] flex-1 sm:flex-initial">
            <Label className="mb-0 whitespace-nowrap text-[#52627A]">
              {t.common.platform}:
            </Label>
            <div className="w-full sm:w-44">
              <Select
                value={platformFilter}
                onValueChange={(val) => {
                  setPlatformFilter(val as "All" | Platform);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 py-1.5">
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
          </div>

          {duration === "custom" && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Label className="mb-0 whitespace-nowrap text-[#52627A]">
                  {t.common.fromDate}:
                </Label>
                <DatePicker
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-9 py-1.5"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Label className="mb-0 whitespace-nowrap text-[#52627A]">
                  {t.common.toDate}:
                </Label>
                <DatePicker
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-9 py-1.5"
                />
              </div>
            </div>
          )}
        </div>
      </Card>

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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <Card className="lg:col-span-5 p-4">
          <h2 className="crm-section-title mb-2.5">
            {t.dashboard.platformConsumption}
          </h2>
          <div className="space-y-2.5">
            {platformBreakdown.map((item) => {
              const pct = Math.round((item.spent / maxPlatformSpent) * 100);
              return (
                <div key={item.platform} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <PlatformBadge platform={item.platform} />
                      <span className="text-[13px] font-medium text-[#52627A] whitespace-nowrap">
                        {formatNumber(item.clicks, lang)} {t.common.clicks.toLowerCase()}
                      </span>
                    </div>
                    <span className="text-[14px] font-bold text-[#17243B] whitespace-nowrap">
                      {formatCurrency(item.spent, lang)}
                    </span>
                  </div>
                  <div className="h-2 bg-[#E2E8F1] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-7 p-4">
          <h2 className="crm-section-title mb-2">
            {t.dashboard.platformChart}
          </h2>
          <div className="h-44 w-full">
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
                setPage(1);
              }}
              className="w-auto"
            >
              <TabsList>
                <TabsTrigger value="5">{t.dashboard.showLast5}</TabsTrigger>
                <TabsTrigger value="10">{t.dashboard.showLast10}</TabsTrigger>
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

        <Table className="[&_th]:py-2.5 [&_td]:py-2.5">
          <TableHeader>
            <TableRow className="crm-thead-row">
              <SortableHeader
                label={t.dashboard.campaignName}
                sortKey="name"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.application}
                sortKey="application"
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
                label={t.common.budget}
                sortKey="budget"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.consumption}
                sortKey="consumption"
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
            {paginatedRecentCampaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="p-0">
                  <EmptyState message={t.common.noData} />
                </TableCell>
              </TableRow>
            ) : (
              paginatedRecentCampaigns.map((c) => (
                <TableRow
                  key={c.id}
                  onClick={() => openCampaignDetails(c.slug)}
                  className="cursor-pointer"
                >
                  <TableCell className="font-semibold">
                    <Link
                      href={`/campaigns/${c.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-[#17243B] hover:text-[#2563EB] transition-colors"
                    >
                      {c.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <AppBadge app={c.application} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {c.platforms.map((p) => (
                        <PlatformBadge key={p} platform={p} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium">
                    {formatCurrency(c.budget, lang)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium">
                    {formatCurrency(c.consumption, lang)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatNumber(c.clicks, lang)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatNumber(c.views, lang)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          total={sortedRecentCampaigns.length}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
