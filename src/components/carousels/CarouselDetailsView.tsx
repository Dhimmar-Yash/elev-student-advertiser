"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Eye,
  MapPin,
  MousePointerClick,
  Pause,
  Play,
  Tag,
  Users,
  Wallet,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SortPillButton } from "@/components/ui/SortableHeader";
import { SortColumnDef, useTableSort } from "@/hooks/useTableSort";
import { Advertisement } from "@/types/crm";
import { formatCurrency, formatNumber } from "@/lib/utils";

const CAROUSEL_AD_SORT_COLUMNS: Record<
  "title" | "status" | "views" | "clicks",
  SortColumnDef<Advertisement>
> = {
  title: { type: "text", getValue: (a) => a.title },
  status: { type: "status", getValue: (a) => a.status },
  views: { type: "number", getValue: (a) => a.views },
  clicks: { type: "number", getValue: (a) => a.clicks },
};

export function CarouselDetailsView({
  carouselSlug,
  onBack,
}: {
  carouselSlug: string;
  onBack: () => void;
}) {
  const {
    state,
    t,
    lang,
    openAdDetails,
    updateCarousel,
    showToast,
  } = useCRM();

  const carousel = state.carousels.find((c) => c.slug === carouselSlug);

  const carouselAds = useMemo(
    () =>
      carousel
        ? state.ads.filter((ad) => carousel.adIds.includes(ad.id))
        : [],
    [state.ads, carousel]
  );

  const {
    sortedItems: sortedCarouselAds,
    sortConfig: adSortConfig,
    toggleSort: toggleAdSort,
  } = useTableSort(carouselAds, CAROUSEL_AD_SORT_COLUMNS);

  if (!carousel) {
    return (
      <Card className="p-10 text-center max-w-lg mx-auto my-8">
        <div className="text-3xl font-bold text-[#2563EB] mb-2">404</div>
        <h1 className="text-lg font-bold text-[#17243B]">
          {lang === "no" ? "Karusell ikke funnet" : "Carousel Not Found"}
        </h1>
        <p className="text-sm text-[#71809A] mt-1.5">
          {lang === "no"
            ? `Vi fant ingen karusellkampanje for "${carouselSlug}".`
            : `No coupon carousel matched the URL "${carouselSlug}".`}
        </p>
        <Button type="button" onClick={onBack} className="mt-5">
          {t.common.back}
        </Button>
      </Card>
    );
  }

  const targetGroup = state.targetGroups.find(
    (tg) => tg.id === carousel.targetGroupId
  );

  const toggleStatus = () => {
    const next = carousel.status === "Active" ? "Paused" : "Active";
    updateCarousel({ ...carousel, status: next });
    showToast(
      lang === "no"
        ? `Karusellstatus endret til ${next}`
        : `Carousel status updated to ${next}`,
      "success"
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onBack}
            className="mt-0.5 shrink-0"
            aria-label={t.common.back}
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="crm-page-title">{carousel.campaignName}</h1>
              <StatusBadge status={carousel.status} />
              <PlatformBadge platform={carousel.platform} />
              <AppBadge app={carousel.application} />
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[13px] font-medium text-[#52627A] mt-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {carousel.startDate} → {carousel.endDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {carousel.area} ({carousel.minAge}–{carousel.maxAge} yrs)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[#2563EB]" />
                <strong className="text-[#17243B]">{carousel.coupon}</strong>
              </span>
            </div>
          </div>
        </div>

        <Button type="button" variant="outline" onClick={toggleStatus}>
          {carousel.status === "Active" ? (
            <>
              <Pause className="w-4 h-4 text-amber-600" />
              {t.campaigns.pauseCampaign}
            </>
          ) : (
            <>
              <Play className="w-4 h-4 text-emerald-600" />
              {t.campaigns.resumeCampaign}
            </>
          )}
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={t.common.budget}
          value={formatCurrency(carousel.budget, lang)}
          icon={Wallet}
        />
        <StatCard
          label={t.common.views}
          value={formatNumber(carousel.views, lang)}
          icon={Eye}
          iconColorClass="bg-sky-50 text-sky-600"
        />
        <StatCard
          label={t.common.clicks}
          value={formatNumber(carousel.clicks, lang)}
          icon={MousePointerClick}
        />
        <StatCard
          label={t.common.targetGroup}
          value={targetGroup ? targetGroup.name : "—"}
          icon={Users}
          iconColorClass="bg-indigo-50 text-indigo-600"
        />
      </div>

      {/* Carousel Ads List */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="crm-section-title">
            {t.carousels.details.carouselAds} ({carouselAds.length})
          </h2>
          {carouselAds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <SortPillButton
                label={t.liveAds.form.title}
                sortKey="title"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
              <SortPillButton
                label={t.common.status}
                sortKey="status"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
              <SortPillButton
                label={t.common.views}
                sortKey="views"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
              <SortPillButton
                label={t.common.clicks}
                sortKey="clicks"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
            </div>
          )}
        </div>

        {sortedCarouselAds.length === 0 ? (
          <EmptyState message={t.common.noData} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sortedCarouselAds.map((ad, idx) => {
              const camp = state.campaigns.find((c) => c.id === ad.campaignId);
              return (
                <div
                  key={ad.id}
                  onClick={() => openAdDetails(ad.slug)}
                  className="cursor-pointer border border-[#E2E8F1] rounded-2xl overflow-hidden hover:border-[#2563EB] hover:shadow-md transition-all bg-white"
                >
                  <div className="h-40 bg-[#F1F5F9] relative">
                    <img
                      src={ad.mediaUrl}
                      alt={ad.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#101E36]/90 text-white text-[12px] font-bold">
                      #{idx + 1}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-semibold text-[#17243B]">
                        {ad.title}
                      </h3>
                      <StatusBadge status={ad.status} />
                    </div>
                    <p className="text-[13px] text-[#52627A]">{ad.heading}</p>
                    {camp && (
                      <div className="pt-1">
                        <Link
                          href={`/campaigns/${camp.slug}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[12px] font-semibold text-[#2563EB] hover:underline"
                        >
                          {t.liveAds.form.campaign}: {camp.name}
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
