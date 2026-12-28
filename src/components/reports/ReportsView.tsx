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
import { useCRMStore } from "@/hooks/useCRMStore";
import { StatCard } from "@/components/ui/StatCard";
import { PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Table, type TableColumn } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/empty-state";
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

export function ReportsView() {
  const { state, t, lang, openCampaignDetails } = useCRMStore();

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

  const columns = useMemo<TableColumn<Campaign>[]>(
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
            className="font-normal text-[#17243B] hover:text-[#2563EB]"
          >
            {c.name}
          </Link>
        ),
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
        key: "views",
        header: t.common.views,
        sortable: true,
        sortValue: (c) => c.views,
        className: "whitespace-nowrap",
        render: (c) => formatNumber(c.views, lang),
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
        key: "ctr",
        header: t.common.ctr,
        sortable: true,
        sortValue: (c) => calcCTR(c.clicks, c.views),
        className: "whitespace-nowrap",
        render: (c) => formatPercent(calcCTR(c.clicks, c.views)),
      },
      {
        key: "conversations",
        header: t.common.conversations,
        sortable: true,
        sortValue: (c) => c.conversations,
        className: "whitespace-nowrap",
        render: (c) => formatNumber(c.conversations, lang),
      },
      {
        key: "cpc",
        header: t.common.cpc,
        sortable: true,
        sortValue: (c) => (c.clicks > 0 ? calcCPC(c.consumption, c.clicks) : null),
        className: "whitespace-nowrap font-normal",
        render: (c) =>
          c.clicks > 0
            ? `${calcCPC(c.consumption, c.clicks).toFixed(2)} ${t.common.nok}`
            : "—",
      },
      {
        key: "costPerConv",
        header: t.reports.costPerConversation,
        sortable: true,
        sortValue: (c) =>
          c.conversations > 0
            ? calcCostPerConversation(c.consumption, c.conversations)
            : null,
        className: "whitespace-nowrap font-normal",
        render: (c) =>
          c.conversations > 0
            ? `${calcCostPerConversation(c.consumption, c.conversations).toFixed(2)} ${t.common.nok}`
            : "—",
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
    const rows = filtered.map((c) => [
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
    <div className="space-y-4">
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

      {/* Unified Filters & Campaign-wise Report Table */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
              className="pl-10 h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)] focus:shadow-[0_3px_12px_rgba(37,99,235,0.12)]"
            />
          </div>

          <Select
            value={duration}
            onValueChange={(val) => {
              setDuration(val);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]">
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
            <SelectTrigger className="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]">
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
            <SelectTrigger className="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]">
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

        <Table<Campaign>
          columns={columns}
          data={filtered}
          rowKey={(c) => c.id}
          pageSize={PAGE_SIZE}
          onRowClick={(c) => openCampaignDetails(c.slug)}
          emptyContent={<EmptyState message={t.common.noData} />}
        />
      </Card>
    </div>
  );
}
