"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Radio,
  Save,
  Users,
  Wallet,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { SortPillButton } from "@/components/ui/SortableHeader";
import { SortColumnDef, useTableSort } from "@/hooks/useTableSort";
import { Advertisement, Platform } from "@/types/crm";
import { formatCurrency, formatNumber, calcCTR } from "@/lib/utils";
import { AddEditCampaignModal } from "./CampaignModals";
import { AdFormModal } from "@/components/liveAds/AdFormModal";

const AD_SORT_COLUMNS: Record<
  "title" | "status" | "views" | "clicks" | "consumption",
  SortColumnDef<Advertisement>
> = {
  title: { type: "text", getValue: (a) => a.title },
  status: { type: "status", getValue: (a) => a.status },
  views: { type: "number", getValue: (a) => a.views },
  clicks: { type: "number", getValue: (a) => a.clicks },
  consumption: { type: "number", getValue: (a) => a.consumption },
};

export function CampaignDetailsView({
  campaignSlug,
  onBack,
}: {
  campaignSlug: string;
  onBack: () => void;
}) {
  const {
    state,
    t,
    lang,
    updateCampaign,
    openAdDetails,
    showToast,
  } = useCRM();

  const campaign = state.campaigns.find((c) => c.slug === campaignSlug);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [addAdModalOpen, setAddAdModalOpen] = useState(false);
  const [platformBudgetDrafts, setPlatformBudgetDrafts] = useState<
    Record<string, number>
  >({});

  useEffect(() => {
    if (!campaign) return;
    const drafts: Record<string, number> = {};
    campaign.platforms.forEach((p) => {
      drafts[p] =
        campaign.platformBudgets?.[p]?.budget ??
        Math.round(campaign.budget / Math.max(1, campaign.platforms.length));
    });
    setPlatformBudgetDrafts(drafts);
  }, [campaign]);

  const associatedAds = useMemo(
    () =>
      campaign
        ? state.ads.filter((a) => a.campaignId === campaign.id)
        : [],
    [state.ads, campaign]
  );

  const {
    sortedItems: sortedAssociatedAds,
    sortConfig: adSortConfig,
    toggleSort: toggleAdSort,
  } = useTableSort(associatedAds, AD_SORT_COLUMNS);

  if (!campaign) {
    return (
      <Card className="p-10 text-center max-w-lg mx-auto my-8">
        <div className="text-3xl font-bold text-[#2563EB] mb-2">404</div>
        <h1 className="text-lg font-bold text-[#17243B]">
          {lang === "no" ? "Kampanje ikke funnet" : "Campaign Not Found"}
        </h1>
        <p className="text-sm text-[#71809A] mt-1.5">
          {lang === "no"
            ? `Vi fant ingen kampanje for "${campaignSlug}".`
            : `No campaign matched the URL "${campaignSlug}".`}
        </p>
        <Button type="button" onClick={onBack} className="mt-5">
          {t.common.back}
        </Button>
      </Card>
    );
  }

  const targetGroup = state.targetGroups.find(
    (tg) => tg.id === campaign.targetGroupId
  );
  const remainingBudget = Math.max(0, campaign.budget - campaign.consumption);
  const utilizationPct =
    campaign.budget > 0
      ? Math.min(100, Math.round((campaign.consumption / campaign.budget) * 100))
      : 0;

  const handleSavePlatformBudgets = () => {
    const updatedPlatformBudgets = { ...campaign.platformBudgets };
    let newTotalBudget = 0;
    campaign.platforms.forEach((p: Platform) => {
      const nextVal = Math.max(0, Number(platformBudgetDrafts[p]) || 0);
      newTotalBudget += nextVal;
      updatedPlatformBudgets[p] = {
        budget: nextVal,
        spent: campaign.platformBudgets?.[p]?.spent ?? 0,
      };
    });

    updateCampaign({
      ...campaign,
      budget: newTotalBudget,
      platformBudgets: updatedPlatformBudgets,
    });
    showToast(t.campaigns.details.budgetsUpdated, "success");
  };

  const handleToggleStatus = () => {
    const nextStatus =
      campaign.status === "Active" ? "Paused" : "Active";
    updateCampaign({ ...campaign, status: nextStatus });
    showToast(
      lang === "no"
        ? `Kampanjestatus endret til ${nextStatus}`
        : `Campaign status updated to ${nextStatus}`,
      "success"
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
              <h1 className="crm-page-title">{campaign.name}</h1>
              <StatusBadge status={campaign.status} />
              <AppBadge app={campaign.application} />
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#52627A] mt-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {campaign.startDate} → {campaign.endDate}
              </span>
              {campaign.offer && (
                <span>
                  · {t.campaigns.details.offer}:{" "}
                  <strong className="text-[#17243B]">{campaign.offer}</strong>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {campaign.status === "Draft" ? (
            <Button
              type="button"
              onClick={() => {
                updateCampaign({ ...campaign, status: "Active" });
                showToast(
                  lang === "no"
                    ? "Kampanje godkjent og aktivert!"
                    : "Campaign approved & activated!",
                  "success"
                );
              }}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t.campaigns.approvePublish}
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={handleToggleStatus}>
              {campaign.status === "Active" ? (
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
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditModalOpen(true)}
          >
            <Edit3 className="w-4 h-4" />
            {t.campaigns.details.editCampaign}
          </Button>
          <Button type="button" onClick={() => setAddAdModalOpen(true)}>
            <Plus className="w-4 h-4" />
            {t.campaigns.details.addNewAd}
          </Button>
        </div>
      </div>

      {/* Sync info note from SOW */}
      <Alert variant="info" className="font-medium">
        {t.campaigns.details.deepLinkSync}
      </Alert>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label={t.common.budget}
          value={formatCurrency(campaign.budget, lang)}
          icon={Wallet}
        />
        <StatCard
          label={t.common.consumption}
          value={formatCurrency(campaign.consumption, lang)}
          icon={Wallet}
          iconColorClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label={t.common.remainingBudget}
          value={formatCurrency(remainingBudget, lang)}
          icon={Wallet}
          iconColorClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label={t.campaigns.adCount}
          value={associatedAds.length}
          icon={Radio}
          iconColorClass="bg-violet-50 text-violet-600"
        />
        <StatCard
          label={t.common.views}
          value={formatNumber(campaign.views, lang)}
          subtext={`Target: ${formatNumber(campaign.targetViews, lang)}`}
          icon={Eye}
          iconColorClass="bg-sky-50 text-sky-600"
        />
        <StatCard
          label={t.common.clicks}
          value={formatNumber(campaign.clicks, lang)}
          subtext={`CTR: ${calcCTR(campaign.clicks, campaign.views).toFixed(2)}%`}
          icon={MousePointerClick}
          iconColorClass="bg-blue-50 text-[#2563EB]"
        />
      </div>

      {/* Budget Utilization Slider + Target Group + Platform Budgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-5">
          {/* Utilization Progress */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="crm-section-title">
                {t.campaigns.details.budgetUtilization}
              </h2>
              <span className="text-[16px] font-bold text-[#2563EB]">
                {utilizationPct}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={utilizationPct}
              readOnly
              className="w-full accent-[#2563EB] cursor-default"
            />
            <div className="flex justify-between text-[13px] font-medium text-[#52627A] mt-2">
              <span>
                {t.common.consumption}: {formatCurrency(campaign.consumption, lang)}
              </span>
              <span>
                {t.common.budget}: {formatCurrency(campaign.budget, lang)}
              </span>
            </div>
          </Card>

          {/* Target Group */}
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-[#2563EB]" />
              <h2 className="crm-section-title">{t.common.targetGroup}</h2>
            </div>
            {targetGroup ? (
              <div className="space-y-1.5 text-[14px]">
                <div className="font-semibold text-[#17243B]">
                  {targetGroup.name}
                </div>
                <div className="text-[13px] text-[#52627A]">
                  {targetGroup.groupType} · {targetGroup.area} (
                  {targetGroup.radius} km)
                </div>
                <div className="text-[13px] text-[#52627A]">
                  Age: {targetGroup.minAge}–{targetGroup.maxAge} ·{" "}
                  <strong className="text-[#17243B]">
                    {formatNumber(targetGroup.usersCount, lang)}
                  </strong>{" "}
                  users
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-[#52627A]">{t.common.noData}</p>
            )}
          </Card>
        </div>

        {/* Platform-wise Budget Spending & Update */}
        <Card className="lg:col-span-7 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h2 className="crm-section-title">
              {t.campaigns.details.platformBudgets}
            </h2>
            <Button type="button" onClick={handleSavePlatformBudgets}>
              <Save className="w-4 h-4" />
              {t.campaigns.details.updatePlatformBudgets}
            </Button>
          </div>

          <div className="space-y-4">
            {campaign.platforms.map((p) => {
              const alloc = platformBudgetDrafts[p] ?? 0;
              const spent = campaign.platformBudgets?.[p]?.spent ?? 0;
              const pct =
                alloc > 0 ? Math.min(100, Math.round((spent / alloc) * 100)) : 0;

              return (
                <div
                  key={p}
                  className="p-4 rounded-xl border border-[#E2E8F1] bg-[#F8FAFD] space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <PlatformBadge platform={p} />
                      <span className="text-[13px] font-medium text-[#52627A]">
                        {t.campaigns.details.spent}:{" "}
                        <strong className="text-[#17243B]">
                          {formatCurrency(spent, lang)}
                        </strong>{" "}
                        ({pct}%)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-[13px] font-semibold text-[#26364D]">
                        {t.campaigns.details.allocated}:
                      </label>
                      <Input
                        type="number"
                        min={0}
                        value={alloc}
                        onChange={(e) =>
                          setPlatformBudgetDrafts((prev) => ({
                            ...prev,
                            [p]: Number(e.target.value),
                          }))
                        }
                        className="w-32 px-3 py-1.5 rounded-lg font-semibold"
                      />
                    </div>
                  </div>
                  <div className="h-2.5 bg-[#E2E8F1] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#3B82F6] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Associated Advertisements */}
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="crm-section-title">
            {t.campaigns.details.associatedAds} ({associatedAds.length})
          </h2>
          {associatedAds.length > 0 && (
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
              <SortPillButton
                label={t.common.consumption}
                sortKey="consumption"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
            </div>
          )}
        </div>

        {sortedAssociatedAds.length === 0 ? (
          <EmptyState message={t.common.noData} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sortedAssociatedAds.map((ad) => (
              <div
                key={ad.id}
                onClick={() => openAdDetails(ad.slug)}
                className="group cursor-pointer border border-[#E2E8F1] rounded-2xl overflow-hidden hover:border-[#2563EB] hover:shadow-md transition-all bg-white"
              >
                <div className="h-36 bg-[#F1F5F9] overflow-hidden relative">
                  <img
                    src={ad.mediaUrl}
                    alt={ad.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                  />
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md bg-[#101E36]/85 text-white text-[12px] font-semibold">
                    {ad.adType}
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-[#17243B] group-hover:text-[#2563EB]">
                      {ad.title}
                    </h3>
                    <StatusBadge status={ad.status} />
                  </div>
                  <p className="text-[13px] text-[#52627A] line-clamp-1">
                    {ad.heading}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {ad.platforms.map((p) => (
                      <PlatformBadge key={p} platform={p} />
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#E2E8F1] text-[13px]">
                    <div>
                      <span className="text-[12px] text-[#52627A] block">
                        {t.common.views}
                      </span>
                      <strong className="text-[#17243B]">
                        {formatNumber(ad.views, lang)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[12px] text-[#52627A] block">
                        {t.common.clicks}
                      </span>
                      <strong className="text-[#17243B]">
                        {formatNumber(ad.clicks, lang)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[12px] text-[#52627A] block">
                        {t.common.consumption}
                      </span>
                      <strong className="text-[#17243B]">
                        {formatCurrency(ad.consumption, lang)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <AddEditCampaignModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        editingCampaign={campaign}
      />

      <AdFormModal
        open={addAdModalOpen}
        onClose={() => setAddAdModalOpen(false)}
        presetCampaignId={campaign.id}
      />
    </div>
  );
}
