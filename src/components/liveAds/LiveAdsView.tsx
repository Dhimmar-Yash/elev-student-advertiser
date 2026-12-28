"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Edit3,
  Eye,
  MousePointerClick,
  Percent,
  Plus,
  Radio,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { StatCard } from "@/components/ui/StatCard";
import { PlatformBadge, StatusBadge } from "@/components/ui/Badge";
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
import { Advertisement, Platform } from "@/types/crm";
import {
  calcCPC,
  calcCTR,
  downloadCSV,
  formatCurrency,
  formatNumber,
  formatPercent,
  isWithinDatePreset,
} from "@/lib/utils";
import { AdFormModal } from "./AdFormModal";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];
const PAGE_SIZE = 10;

type SortCriteria =
  | "mostClicks"
  | "mostViews"
  | "highestConsumption"
  | "mostConversations"
  | "lowestCpc"
  | "titleAZ";

export function LiveAdsView() {
  const {
    state,
    t,
    lang,
    openAdDetails,
    deleteAd,
    showToast,
  } = useCRMStore();

  const [duration, setDuration] = useState("all");
  const [customStart, setCustomStart] = useState("2026-10-01");
  const [customEnd, setCustomEnd] = useState("2026-12-31");
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState<"All" | Platform>("All");
  const [sortBy, setSortBy] = useState<SortCriteria>("mostClicks");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);

  const getCampaignName = (id: string) =>
    state.campaigns.find((c) => c.id === id)?.name || "—";

  const filteredAds = useMemo(() => {
    const campNameMap = new Map(state.campaigns.map((c) => [c.id, c.name]));
    const list = state.ads.filter((ad) => {
      if (!isWithinDatePreset(ad.createdDate, duration, customStart, customEnd)) {
        return false;
      }
      if (platformFilter !== "All" && !ad.platforms.includes(platformFilter)) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const campName = (campNameMap.get(ad.campaignId) || "").toLowerCase();
        if (
          !ad.title.toLowerCase().includes(q) &&
          !campName.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "mostClicks":
          return b.clicks - a.clicks;
        case "mostViews":
          return b.views - a.views;
        case "highestConsumption":
          return b.consumption - a.consumption;
        case "mostConversations":
          return b.conversations - a.conversations;
        case "lowestCpc":
          return (
            calcCPC(a.consumption, a.clicks) - calcCPC(b.consumption, b.clicks)
          );
        case "titleAZ":
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    });

    return list;
  }, [state.ads, state.campaigns, duration, customStart, customEnd, platformFilter, search, sortBy]);

  const analytics = useMemo(() => {
    const totalAds = filteredAds.length;
    const totalViews = filteredAds.reduce((sum, a) => sum + a.views, 0);
    const totalClicks = filteredAds.reduce((sum, a) => sum + a.clicks, 0);
    const totalConsumption = filteredAds.reduce(
      (sum, a) => sum + a.consumption,
      0
    );
    const ctr = calcCTR(totalClicks, totalViews);
    return { totalAds, totalViews, totalClicks, totalConsumption, ctr };
  }, [filteredAds]);

  const columns = useMemo<TableColumn<Advertisement>[]>(
    () => [
      {
        key: "title",
        header: t.liveAds.columns.adDetails,
        sortable: true,
        sortValue: (a) => a.title,
        render: (ad) => {
          const camp = state.campaigns.find((c) => c.id === ad.campaignId);
          return (
            <div className="flex items-center gap-3 min-w-[230px]">
              <img
                src={ad.mediaUrl}
                alt={ad.title}
                onClick={() => openAdDetails(ad.slug)}
                className="w-16 h-11 rounded-lg object-cover border border-[#E2E8F1] shrink-0 cursor-pointer"
              />
              <div className="min-w-0">
                <Link
                  href={`/live-ads/${ad.slug}`}
                  className="font-normal text-[#17243B] hover:text-[#2563EB] text-left block truncate"
                >
                  {ad.title}
                </Link>
                {camp ? (
                  <Link
                    href={`/campaigns/${camp.slug}`}
                    className="text-[12px] font-medium text-[#52627A] hover:text-[#2563EB] hover:underline truncate block mt-0.5"
                  >
                    {camp.name}
                  </Link>
                ) : (
                  <div className="text-[12px] text-[#52627A] truncate mt-0.5">
                    —
                  </div>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: "platform",
        header: t.common.platform,
        sortable: true,
        sortValue: (a) => a.platforms.join(", "),
        render: (ad) => (
          <div className="flex flex-wrap gap-1.5">
            {ad.platforms.map((p) => (
              <PlatformBadge key={p} platform={p} />
            ))}
          </div>
        ),
      },
      {
        key: "views",
        header: t.common.views,
        sortable: true,
        sortValue: (a) => a.views,
        className: "whitespace-nowrap",
        render: (ad) => formatNumber(ad.views, lang),
      },
      {
        key: "clicks",
        header: t.common.clicks,
        sortable: true,
        sortValue: (a) => a.clicks,
        className: "whitespace-nowrap",
        render: (ad) => formatNumber(ad.clicks, lang),
      },
      {
        key: "ctr",
        header: t.common.ctr,
        sortable: true,
        sortValue: (a) => calcCTR(a.clicks, a.views),
        className: "whitespace-nowrap",
        render: (ad) => formatPercent(calcCTR(ad.clicks, ad.views)),
      },
      {
        key: "cpc",
        header: t.common.cpc,
        sortable: true,
        sortValue: (a) => calcCPC(a.consumption, a.clicks),
        className: "whitespace-nowrap",
        render: (ad) => `${calcCPC(ad.consumption, ad.clicks).toFixed(2)} ${t.common.nok}`,
      },
      {
        key: "mediaType",
        header: t.liveAds.columns.mediaType,
        sortable: true,
        sortValue: (a) => a.adType,
        render: (ad) => (
          <span className="text-[13.5px] font-normal text-[#334155]">
            {ad.adType === "Image" ? t.common.image : t.common.video}
          </span>
        ),
      },
      {
        key: "consumption",
        header: t.common.consumption,
        sortable: true,
        sortValue: (a) => a.consumption,
        className: "whitespace-nowrap font-normal",
        render: (ad) => formatCurrency(ad.consumption, lang),
      },
      {
        key: "status",
        header: t.common.status,
        sortable: true,
        sortValue: (a) => a.status,
        render: (ad) => <StatusBadge status={ad.status} />,
      },
    ],
    [lang, openAdDetails, state.campaigns, t]
  );

  const handleExportCSV = () => {
    const headers = [
      t.liveAds.form.title,
      t.liveAds.form.campaign,
      t.common.platforms,
      t.liveAds.columns.mediaType,
      t.common.views,
      t.common.clicks,
      t.common.ctr,
      t.common.cpc,
      t.common.consumption,
      t.common.status,
    ];
    const rows = filteredAds.map((a) => [
      a.title,
      getCampaignName(a.campaignId),
      a.platforms.join(", "),
      a.adType,
      a.views,
      a.clicks,
      formatPercent(calcCTR(a.clicks, a.views)),
      calcCPC(a.consumption, a.clicks).toFixed(2),
      a.consumption,
      a.status,
    ]);
    downloadCSV("live-ads.csv", headers, rows);
  };

  const handleDelete = (ad: Advertisement) => {
    if (window.confirm(t.common.confirmDelete)) {
      deleteAd(ad.id);
      showToast(
        lang === "no" ? "Annonse slettet" : "Advertisement deleted",
        "info"
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h1 className="crm-page-title">{t.liveAds.title}</h1>
          <p className="crm-page-subtitle">{t.liveAds.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCSV}
          >
            <Download className="w-4 h-4" />
            {t.liveAds.exportAds}
          </Button>
          <Button
            type="button"
            onClick={() => {
              setEditingAd(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            {t.liveAds.addAd}
          </Button>
        </div>
      </div>

      {/* Top 5 KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          label={t.liveAds.kpis.totalAds}
          value={analytics.totalAds}
          icon={Radio}
        />
        <StatCard
          label={t.liveAds.kpis.totalViews}
          value={formatNumber(analytics.totalViews, lang)}
          icon={Eye}
          iconColorClass="bg-sky-50 text-sky-600"
        />
        <StatCard
          label={t.liveAds.kpis.totalClicks}
          value={formatNumber(analytics.totalClicks, lang)}
          icon={MousePointerClick}
        />
        <StatCard
          label={t.liveAds.kpis.totalConsumption}
          value={formatCurrency(analytics.totalConsumption, lang)}
          icon={Wallet}
          iconColorClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label={t.liveAds.kpis.ctr}
          value={formatPercent(analytics.ctr)}
          icon={Percent}
          iconColorClass="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Unified Filters & Table Card */}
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
              placeholder={t.liveAds.searchPlaceholder}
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
              <SelectItem value="all">{t.liveAds.durations.all}</SelectItem>
              <SelectItem value="today">{t.liveAds.durations.today}</SelectItem>
              <SelectItem value="week">{t.liveAds.durations.week}</SelectItem>
              <SelectItem value="month">{t.liveAds.durations.month}</SelectItem>
              <SelectItem value="3m">{t.liveAds.durations["3m"]}</SelectItem>
              <SelectItem value="6m">{t.liveAds.durations["6m"]}</SelectItem>
              <SelectItem value="year">{t.liveAds.durations.year}</SelectItem>
              <SelectItem value="custom">{t.liveAds.durations.custom}</SelectItem>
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

          <Select
            value={sortBy}
            onValueChange={(val) => {
              setSortBy(val as SortCriteria);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mostClicks">{t.liveAds.sortCriteria.mostClicks}</SelectItem>
              <SelectItem value="mostViews">{t.liveAds.sortCriteria.mostViews}</SelectItem>
              <SelectItem value="highestConsumption">
                {t.liveAds.sortCriteria.highestConsumption}
              </SelectItem>
              <SelectItem value="mostConversations">
                {t.liveAds.sortCriteria.mostConversations}
              </SelectItem>
              <SelectItem value="lowestCpc">{t.liveAds.sortCriteria.lowestCpc}</SelectItem>
              <SelectItem value="titleAZ">{t.liveAds.sortCriteria.titleAZ}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {duration === "custom" && (
          <div className="grid grid-cols-2 sm:max-w-xs gap-2.5">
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

        <Table<Advertisement>
          columns={columns}
          data={filteredAds}
          rowKey={(ad) => ad.id}
          pageSize={PAGE_SIZE}
          actionsHeader={t.common.actions}
          emptyContent={<EmptyState message={t.common.noData} />}
          renderActions={(ad) => (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setEditingAd(ad);
                  setModalOpen(true);
                }}
                className="p-1.5 rounded-lg text-[#52627A] hover:bg-[#F1F5F9] hover:text-[#17243B] transition-colors"
                title={t.common.edit}
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(ad)}
                className="p-1.5 rounded-lg text-[#52627A] hover:bg-red-50 hover:text-red-600 transition-colors"
                title={t.common.delete}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        />
      </Card>

      <AdFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingAd={editingAd}
      />
    </div>
  );
}
