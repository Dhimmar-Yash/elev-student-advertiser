"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Eye,
  Layers,
  MessageSquare,
  Search,
  Wallet,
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
import { PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Campaign, CampaignStatus, Platform } from "@/types/crm";
import {
  calcCostPerConversation,
  calcCPC,
  calcCTR,
  downloadCSV,
  formatCurrency,
  formatNumber,
  formatPercent,
  isWithinDatePreset,
} from "@/lib/utils";

const PLATFORMS: Platform[] = ["Instagram", "Snapchat", "TikTok", "Facebook"];
const PAGE_SIZE = 10;

type ReportSortKey =
  | "name"
  | "platform"
  | "status"
  | "views"
  | "clicks"
  | "ctr"
  | "conversations"
  | "cpc"
  | "costPerConv";

const REPORT_SORT_COLUMNS: Record<ReportSortKey, SortColumnDef<Campaign>> = {
  name: { type: "text", getValue: (c) => c.name },
  platform: { type: "text", getValue: (c) => c.platforms.join(", ") },
  status: { type: "status", getValue: (c) => c.status },
  views: { type: "number", getValue: (c) => c.views },
  clicks: { type: "number", getValue: (c) => c.clicks },
  ctr: { type: "number", getValue: (c) => calcCTR(c.clicks, c.views) },
  conversations: { type: "number", getValue: (c) => c.conversations },
  cpc: {
    type: "number",
    getValue: (c) => (c.clicks > 0 ? calcCPC(c.consumption, c.clicks) : null),
  },
  costPerConv: {
    type: "number",
    getValue: (c) =>
      c.conversations > 0
        ? calcCostPerConversation(c.consumption, c.conversations)
        : null,
  },
};

export function ReportsView() {
  const { state, t, lang, openCampaignDetails } = useCRM();

  const [search, setSearch] = useState("");
  const [duration, setDuration] = useState("lifetime");
  const [statusFilter, setStatusFilter] = useState<"All" | CampaignStatus>(
    "All"
  );
  const [platformFilter, setPlatformFilter] = useState<"All" | Platform>("All");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    return state.campaigns.filter((c) => {
      if (
        search.trim() &&
        !c.name.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      if (!isWithinDatePreset(c.startDate, duration)) {
        return false;
      }
      if (statusFilter !== "All" && c.status !== statusFilter) {
        return false;
      }
      if (platformFilter !== "All" && !c.platforms.includes(platformFilter)) {
        return false;
      }
      return true;
    });
  }, [state.campaigns, search, duration, statusFilter, platformFilter]);

  const {
    sortedItems: sortedReports,
    sortConfig,
    toggleSort,
  } = useTableSort(filtered, REPORT_SORT_COLUMNS);

  const handleSort = (key: ReportSortKey) => {
    toggleSort(key);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(sortedReports.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedReports = sortedReports.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const totals = useMemo(() => {
    return {
      totalCampaigns: filtered.length,
      totalBudget: filtered.reduce((s, c) => s + c.budget, 0),
      consumption: filtered.reduce((s, c) => s + c.consumption, 0),
      views: filtered.reduce((s, c) => s + c.views, 0),
      conversations: filtered.reduce((s, c) => s + c.conversations, 0),
    };
  }, [filtered]);

  const chartData = useMemo(() => {
    return filtered.slice(0, 8).map((c) => ({
      name: c.name.length > 18 ? c.name.slice(0, 18) + "…" : c.name,
      clicks: c.clicks,
      conversations: c.conversations,
    }));
  }, [filtered]);

  const handleExportCSV = () => {
    const headers = [
      t.dashboard.campaignName,
      t.common.platforms,
      t.common.views,
      t.common.clicks,
      t.common.ctr,
      t.common.conversations,
      t.common.cpc,
      t.reports.costPerConversation,
      t.common.status,
    ];
    const rows = sortedReports.map((c) => [
      c.name,
      c.platforms.join(", "),
      c.views,
      c.clicks,
      formatPercent(calcCTR(c.clicks, c.views)),
      c.conversations,
      calcCPC(c.consumption, c.clicks).toFixed(2),
      calcCostPerConversation(c.consumption, c.conversations).toFixed(2),
      c.status,
    ]);
    downloadCSV("campaign-reports.csv", headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="crm-page-title">{t.reports.title}</h1>
          <p className="crm-page-subtitle">{t.reports.subtitle}</p>
        </div>
        <Button type="button" onClick={handleExportCSV}>
          <Download className="w-4 h-4" />
          {t.reports.exportCsv}
        </Button>
      </div>

      {/* Top 5 Overall KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label={t.reports.kpis.totalCampaigns}
          value={totals.totalCampaigns}
          icon={Layers}
        />
        <StatCard
          label={t.reports.kpis.totalBudget}
          value={formatCurrency(totals.totalBudget, lang)}
          icon={Wallet}
          iconColorClass="bg-blue-50 text-[#2563EB]"
        />
        <StatCard
          label={t.reports.kpis.registeredConsumption}
          value={formatCurrency(totals.consumption, lang)}
          icon={Wallet}
          iconColorClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label={t.reports.kpis.views}
          value={formatNumber(totals.views, lang)}
          icon={Eye}
          iconColorClass="bg-sky-50 text-sky-600"
        />
        <StatCard
          label={t.reports.kpis.conversations}
          value={formatNumber(totals.conversations, lang)}
          icon={MessageSquare}
          iconColorClass="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.reports.searchPlaceholder}
              className="pl-10"
            />
          </div>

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
              <SelectItem value="lifetime">{t.reports.durations.lifetime}</SelectItem>
              <SelectItem value="today">{t.reports.durations.today}</SelectItem>
              <SelectItem value="week">{t.reports.durations.week}</SelectItem>
              <SelectItem value="month">{t.reports.durations.month}</SelectItem>
              <SelectItem value="3m">{t.reports.durations["3m"]}</SelectItem>
              <SelectItem value="6m">{t.reports.durations["6m"]}</SelectItem>
              <SelectItem value="year">{t.reports.durations.year}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val as "All" | CampaignStatus);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">{t.common.allStatuses}</SelectItem>
              <SelectItem value="Active">{t.common.active}</SelectItem>
              <SelectItem value="Paused">{t.common.paused}</SelectItem>
              <SelectItem value="Completed">{t.common.completed}</SelectItem>
            </SelectContent>
          </Select>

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
              <SelectItem value="All">{t.common.allPlatforms}</SelectItem>
              {PLATFORMS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card className="p-5">
          <h2 className="crm-section-title mb-4">
            {t.common.clicks} & {t.common.conversations}
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 16, left: 8, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F1" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#26364D", fontSize: 12, fontWeight: 500 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={{ stroke: "#CBD5E1" }}
                />
                <YAxis
                  tick={{ fill: "#26364D", fontSize: 12, fontWeight: 500 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={{ stroke: "#CBD5E1" }}
                  tickFormatter={(val) => formatNumber(Number(val), lang)}
                  width={56}
                />
                <Tooltip
                  labelStyle={{ color: "#17243B", fontWeight: 600 }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #CBD5E1",
                    color: "#17243B",
                    fontSize: "13px",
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
                  dataKey="clicks"
                  name={t.common.clicks}
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="conversations"
                  name={t.common.conversations}
                  fill="#10B981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Campaign-wise Report Table */}
      <Card className="p-5">
        <Table>
          <TableHeader>
            <TableRow className="crm-thead-row">
              <SortableHeader
                label={t.dashboard.campaignName}
                sortKey="name"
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
                label={t.common.views}
                sortKey="views"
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
                label={t.common.ctr}
                sortKey="ctr"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.conversations}
                sortKey="conversations"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.cpc}
                sortKey="cpc"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.reports.costPerConversation}
                sortKey="costPerConv"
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
            {paginatedReports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="p-0">
                  <EmptyState message={t.common.noData} />
                </TableCell>
              </TableRow>
            ) : (
              paginatedReports.map((c) => {
                const ctr = calcCTR(c.clicks, c.views);
                const cpc = calcCPC(c.consumption, c.clicks);
                const costPerConv = calcCostPerConversation(
                  c.consumption,
                  c.conversations
                );

                return (
                  <TableRow
                    key={c.id}
                    onClick={() => openCampaignDetails(c.slug)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <Link
                        href={`/campaigns/${c.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-[#17243B] hover:text-[#2563EB]"
                      >
                        {c.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {c.platforms.map((p) => (
                          <PlatformBadge key={p} platform={p} />
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatNumber(c.views, lang)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatNumber(c.clicks, lang)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatPercent(ctr)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatNumber(c.conversations, lang)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      {c.clicks > 0
                        ? `${cpc.toFixed(2)} ${t.common.nok}`
                        : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      {c.conversations > 0
                        ? `${costPerConv.toFixed(2)} ${t.common.nok}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          total={sortedReports.length}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
