"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  MousePointerClick,
  Link2,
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
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/StatCard";
import { Alert } from "@/components/ui/alert";
import { DatePicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/Pagination";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTableSort } from "@/hooks/useTableSort";
import { AppTarget, CampaignStatus, Platform } from "@/types/crm";

interface CampaignReportRow {
  campaignId: string;
  slug: string;
  campaignName: string;
  platforms: Platform[];
  application: AppTarget;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  inAppClicks: number;
  branchClicks: number;
  verifiedRecordCount: number;
  impressions: number | null;
  ctr: number | null;
}

interface PlatformOverviewRow {
  platform: Platform;
  campaignsCount: number;
  inAppClicks: number;
  branchClicks: number;
}

interface AppComparisonRow {
  application: "Elevkalender" | "Studentkalender";
  inAppClicks: number;
  branchClicks: number;
  campaignsCount: number;
}

interface InsightsResponse {
  reliableImpressionsAvailable: boolean;
  impressionsUnavailableReason: string | null;
  deduplicatedClickSources: boolean;
  totals: {
    campaignsCount: number;
    inAppClicks: number;
    branchClicks: number;
    verifiedClickRecords: number;
    unlinkedExcludedCount: number;
  };
  excludedRecords: { recordId: string; reason: string }[];
  appComparison: AppComparisonRow[];
  platformOverview: PlatformOverviewRow[];
  campaignReports: CampaignReportRow[];
}

type DatePreset = "overall" | "7d" | "30d" | "90d" | "custom";
type ReportSortKey =
  | "campaignName"
  | "application"
  | "inAppClicks"
  | "branchClicks"
  | "status";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];
const PAGE_SIZE = 10;

export function AnalysisInsightsView() {
  const { t } = useCRM();

  const [activeTab, setActiveTab] = useState("overview");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [preset, setPreset] = useState<DatePreset>("overall");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [page, setPage] = useState(1);

  const effectiveDates = useMemo(() => {
    if (preset === "overall") return { startDate: "", endDate: "" };
    if (preset === "custom") return { startDate: fromDate, endDate: toDate };
    const anchor = new Date("2026-12-23T00:00:00");
    const days = preset === "7d" ? 7 : preset === "30d" ? 30 : 90;
    const start = new Date(anchor);
    start.setDate(start.getDate() - days);
    return {
      startDate: start.toISOString().slice(0, 10),
      endDate: "2026-12-23",
    };
  }, [preset, fromDate, toDate]);

  useEffect(() => {
    let active = true;
    async function loadInsights() {
      setLoading(true);
      setErrorMsg("");
      try {
        const params = new URLSearchParams();
        if (platformFilter !== "all") {
          params.set("platform", platformFilter);
        }
        if (effectiveDates.startDate) {
          params.set("startDate", effectiveDates.startDate);
        }
        if (effectiveDates.endDate) {
          params.set("endDate", effectiveDates.endDate);
        }
        const res = await fetch(
          `/api/analysis-insights?${params.toString()}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(json?.error || "Failed to load analysis insights.");
          setData(null);
        } else {
          setData(json as InsightsResponse);
        }
      } catch {
        if (!active) return;
        setErrorMsg("Unable to reach Analysis & Insights API.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInsights();
    return () => {
      active = false;
    };
  }, [platformFilter, effectiveDates.startDate, effectiveDates.endDate]);

  useEffect(() => {
    setPage(1);
  }, [platformFilter, effectiveDates.startDate, effectiveDates.endDate]);

  const campaignReports = data?.campaignReports || [];
  const { sortConfig, toggleSort, sortedItems } = useTableSort<
    CampaignReportRow,
    ReportSortKey
  >(campaignReports, {
    campaignName: { type: "text", getValue: (r) => r.campaignName },
    application: { type: "text", getValue: (r) => r.application },
    inAppClicks: { type: "number", getValue: (r) => r.inAppClicks },
    branchClicks: { type: "number", getValue: (r) => r.branchClicks },
    status: { type: "status", getValue: (r) => r.status },
  });

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / PAGE_SIZE));
  const paginatedReports = sortedItems.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const studentComparison = data?.appComparison.find(
    (a) => a.application === "Studentkalender"
  );
  const elevComparison = data?.appComparison.find(
    (a) => a.application === "Elevkalender"
  );

  const chartData = useMemo(() => {
    return (data?.appComparison || []).map((row) => ({
      name: row.application,
      [t.analysisInsights.verifiedInAppClicks]: row.inAppClicks,
      [t.analysisInsights.separateBranchClicks]: row.branchClicks,
    }));
  }, [data?.appComparison, t]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="crm-page-title flex items-center gap-2.5">
          <TrendingUp className="w-6 h-6 text-[#2563EB]" />
          <span>{t.analysisInsights.title}</span>
        </h1>
        <p className="crm-page-subtitle">{t.analysisInsights.subtitle}</p>
      </div>

      {/* Filters Card: Duration + Advertising Platform */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label className="crm-label">{t.dashboard.duration}</label>
            <Select
              value={preset}
              onValueChange={(val) => setPreset(val as DatePreset)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="overall">
                  {t.analysisInsights.presetOverall}
                </SelectItem>
                <SelectItem value="7d">
                  {t.analysisInsights.preset7d}
                </SelectItem>
                <SelectItem value="30d">
                  {t.analysisInsights.preset30d}
                </SelectItem>
                <SelectItem value="90d">
                  {t.analysisInsights.preset90d}
                </SelectItem>
                <SelectItem value="custom">
                  {t.analysisInsights.presetCustom}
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

          {preset === "custom" && (
            <>
              <div>
                <label className="crm-label">{t.analysisInsights.fromDate}</label>
                <DatePicker
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div>
                <label className="crm-label">{t.analysisInsights.toDate}</label>
                <DatePicker
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </>
          )}
        </div>
      </Card>

      {errorMsg && (
        <Alert variant="destructive">
          <span className="font-medium">{errorMsg}</span>
        </Alert>
      )}

      {/* KPI Cards: Clicks strictly separated between In-App vs Branch */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={t.analysisInsights.verifiedInAppClicks}
          value={
            loading ? "—" : (data?.totals.inAppClicks ?? 0).toLocaleString()
          }
          icon={MousePointerClick}
          iconColorClass="bg-[#EFF6FF] text-[#2563EB]"
        />
        <StatCard
          label={t.analysisInsights.separateBranchClicks}
          value={
            loading ? "—" : (data?.totals.branchClicks ?? 0).toLocaleString()
          }
          icon={Link2}
          iconColorClass="bg-purple-50 text-purple-700"
        />
        <StatCard
          label={t.analysisInsights.elevClicks}
          value={
            loading
              ? "—"
              : (elevComparison?.inAppClicks ?? 0).toLocaleString()
          }
          subtext={`Branch: ${(
            elevComparison?.branchClicks ?? 0
          ).toLocaleString()}`}
          icon={TrendingUp}
          iconColorClass="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          label={t.analysisInsights.studentClicks}
          value={
            loading
              ? "—"
              : (studentComparison?.inAppClicks ?? 0).toLocaleString()
          }
          subtext={`Branch: ${(
            studentComparison?.branchClicks ?? 0
          ).toLocaleString()}`}
          icon={TrendingUp}
          iconColorClass="bg-sky-50 text-sky-700"
        />
      </div>

      {/* Tabs: Comparison & Platform Overview vs Campaign Reports */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">
            {t.analysisInsights.appComparison}
          </TabsTrigger>
          <TabsTrigger value="campaigns">
            {t.analysisInsights.campaignBreakdown}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-5 lg:col-span-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <h2 className="crm-section-title">
                  {t.analysisInsights.appComparison}
                </h2>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    barSize={46}
                    barGap={12}
                    margin={{ top: 16, right: 20, left: 6, bottom: 8 }}
                  >
                    <CartesianGrid
                      vertical={false}
                      strokeDasharray="3 3"
                      stroke="#E2E8F1"
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={{ stroke: "#CBD5E1" }}
                      tickLine={false}
                      tick={{ fill: "#17243B", fontSize: 13, fontWeight: 600 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={60}
                      tickFormatter={(v) => Number(v).toLocaleString()}
                      domain={[
                        0,
                        (dataMax: number) =>
                          Math.max(
                            100,
                            Math.ceil((dataMax * 1.18) / 1000) * 1000
                          ),
                      ]}
                      tick={{ fill: "#52627A", fontSize: 12 }}
                    />
                    <Tooltip
                      cursor={{ fill: "#F1F5F9" }}
                      formatter={(value) => Number(value).toLocaleString()}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #E2E8F1",
                        boxShadow: "0 8px 24px rgba(16, 30, 54, 0.08)",
                        fontSize: 13,
                      }}
                    />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ paddingTop: 12, fontSize: 13 }}
                    />
                    <Bar
                      dataKey={t.analysisInsights.verifiedInAppClicks}
                      fill="#2563EB"
                      radius={[8, 8, 0, 0]}
                    />
                    <Bar
                      dataKey={t.analysisInsights.separateBranchClicks}
                      fill="#7C3AED"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="crm-section-title mb-3">
                  {t.common.application}
                </h2>
                <div className="space-y-3">
                  {(data?.appComparison || []).map((appRow) => {
                    const totalInApp = data?.totals.inAppClicks || 1;
                    const pct = Math.round(
                      (appRow.inAppClicks / totalInApp) * 100
                    );
                    const isStudent = appRow.application === "Studentkalender";
                    return (
                      <div
                        key={appRow.application}
                        className="p-3.5 rounded-xl border border-[#E2E8F1] bg-[#F8FAFC]/70 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-bold text-[#17243B]">
                            {appRow.application}
                          </span>
                          <span className="text-[12px] font-semibold text-[#52627A]">
                            {pct}% share
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#E2E8F1] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isStudent ? "bg-[#2563EB]" : "bg-[#10B981]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[12px] pt-1">
                          <div>
                            <div className="text-[#71809A]">In-App</div>
                            <div className="font-bold text-[#2563EB]">
                              {appRow.inAppClicks.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#71809A]">Branch</div>
                            <div className="font-bold text-purple-700">
                              {appRow.branchClicks.toLocaleString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>

          {/* Platform Overview Table */}
          <Card className="p-4">
            <h2 className="crm-section-title mb-3">
              {t.analysisInsights.platformOverview}
            </h2>
            <div className="crm-table-wrap">
              <table className="crm-table">
                <thead>
                  <tr className="crm-thead-row">
                    <th className="crm-th">{t.common.platform}</th>
                    <th className="crm-th">{t.nav.campaigns}</th>
                    <th className="crm-th">
                      {t.analysisInsights.verifiedInAppClicks}
                    </th>
                    <th className="crm-th">
                      {t.analysisInsights.separateBranchClicks}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.platformOverview || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="crm-td text-center">
                        <EmptyState message={t.common.noData} />
                      </td>
                    </tr>
                  ) : (
                    (data?.platformOverview || []).map((row) => (
                      <tr key={row.platform}>
                        <td className="crm-td">
                          <PlatformBadge platform={row.platform} />
                        </td>
                        <td className="crm-td font-medium text-[#17243B]">
                          {row.campaignsCount}
                        </td>
                        <td className="crm-td font-semibold text-[#17243B]">
                          {row.inAppClicks.toLocaleString()}
                        </td>
                        <td className="crm-td font-semibold text-[#17243B]">
                          {row.branchClicks.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="campaigns">
          <Card className="p-4">
            <h2 className="crm-section-title mb-3">
              {t.analysisInsights.campaignBreakdown}
            </h2>
            <div className="crm-table-wrap">
              <table className="crm-table">
                <thead>
                  <tr className="crm-thead-row">
                    <SortableHeader
                      label={t.dashboard.campaignName}
                      sortKey="campaignName"
                      sortConfig={sortConfig}
                      onSort={toggleSort}
                    />
                    <th className="crm-th">{t.common.platform}</th>
                    <SortableHeader
                      label={t.common.application}
                      sortKey="application"
                      sortConfig={sortConfig}
                      onSort={toggleSort}
                    />
                    <SortableHeader
                      label={t.analysisInsights.verifiedInAppClicks}
                      sortKey="inAppClicks"
                      sortConfig={sortConfig}
                      onSort={toggleSort}
                    />
                    <SortableHeader
                      label={t.analysisInsights.separateBranchClicks}
                      sortKey="branchClicks"
                      sortConfig={sortConfig}
                      onSort={toggleSort}
                    />
                    {data?.reliableImpressionsAvailable && (
                      <>
                        <th className="crm-th">{t.dashboard.kpis.views}</th>
                        <th className="crm-th">{t.dashboard.kpis.ctr}</th>
                      </>
                    )}
                    <SortableHeader
                      label={t.common.status}
                      sortKey="status"
                      sortConfig={sortConfig}
                      onSort={toggleSort}
                    />
                  </tr>
                </thead>
                <tbody>
                  {paginatedReports.length === 0 ? (
                    <tr>
                      <td
                        colSpan={data?.reliableImpressionsAvailable ? 8 : 6}
                        className="crm-td text-center"
                      >
                        <EmptyState message={t.common.noData} />
                      </td>
                    </tr>
                  ) : (
                    paginatedReports.map((row) => (
                      <tr key={row.campaignId}>
                        <td className="crm-td font-semibold">
                          <Link
                            href={`/campaigns/${row.slug}`}
                            className="text-[#17243B] hover:text-[#2563EB] hover:underline transition-colors"
                          >
                            {row.campaignName}
                          </Link>
                        </td>
                        <td className="crm-td">
                          <div className="flex flex-wrap gap-1">
                            {row.platforms.map((p) => (
                              <PlatformBadge key={p} platform={p} />
                            ))}
                          </div>
                        </td>
                        <td className="crm-td">
                          <AppBadge app={row.application} />
                        </td>
                        <td className="crm-td font-semibold text-[#17243B]">
                          {row.inAppClicks.toLocaleString()}
                        </td>
                        <td className="crm-td font-semibold text-[#17243B]">
                          {row.branchClicks.toLocaleString()}
                        </td>
                        {data?.reliableImpressionsAvailable && (
                          <>
                            <td className="crm-td">
                              {row.impressions?.toLocaleString() ?? "—"}
                            </td>
                            <td className="crm-td">
                              {row.ctr !== null ? `${row.ctr.toFixed(2)}%` : "—"}
                            </td>
                          </>
                        )}
                        <td className="crm-td">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={Math.min(page, totalPages)}
              pageSize={PAGE_SIZE}
              total={sortedItems.length}
              onPageChange={setPage}
            />
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
