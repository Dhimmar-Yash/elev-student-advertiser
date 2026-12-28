"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Edit3,
  Eye,
  Link2,
  MapPin,
  MessageSquare,
  MousePointerClick,
  Phone,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { calcCPC, calcCTR, formatCurrency, formatNumber } from "@/lib/utils";
import { AdFormModal } from "./AdFormModal";

export function AdDetailsView({
  adSlug,
  onBack,
}: {
  adSlug: string;
  onBack: () => void;
}) {
  const {
    state,
    t,
    lang,
    deleteAd,
    showToast,
  } = useCRMStore();

  const [editOpen, setEditOpen] = useState(false);

  const ad = state.ads.find((a) => a.slug === adSlug);

  if (!ad) {
    return (
      <Card className="p-10 text-center max-w-lg mx-auto my-8">
        <div className="text-3xl font-bold text-[#2563EB] mb-2">404</div>
        <h1 className="text-lg font-bold text-[#17243B]">
          {lang === "no" ? "Annonse ikke funnet" : "Advertisement Not Found"}
        </h1>
        <p className="text-sm text-[#71809A] mt-1.5">
          {lang === "no"
            ? `Vi fant ingen annonse for "${adSlug}".`
            : `No advertisement matched the URL "${adSlug}".`}
        </p>
        <Button type="button" onClick={onBack} className="mt-5">
          {t.common.back}
        </Button>
      </Card>
    );
  }

  const campaign = state.campaigns.find((c) => c.id === ad.campaignId);
  const targetGroup = state.targetGroups.find(
    (tg) => tg.id === ad.targetGroupId
  );

  const handleDelete = () => {
    if (window.confirm(t.common.confirmDelete)) {
      deleteAd(ad.id);
      showToast(
        lang === "no" ? "Annonse slettet" : "Advertisement deleted",
        "info"
      );
      onBack();
    }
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
              <h1 className="crm-page-title">{ad.title}</h1>
              <StatusBadge status={ad.status} />
              <AppBadge app={ad.applicationAudience} />
            </div>
            {campaign && (
              <Link
                href={`/campaigns/${campaign.slug}`}
                className="inline-block text-[13px] font-semibold text-[#2563EB] hover:underline mt-1"
              >
                {t.liveAds.form.campaign}: {campaign.name}
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditOpen(true)}
          >
            <Edit3 className="w-4 h-4" />
            {t.common.edit}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleDelete}
            className="bg-red-50 hover:bg-red-100 text-red-700 border-red-300"
          >
            <Trash2 className="w-4 h-4" />
            {t.liveAds.details.deleteAd}
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={t.common.views}
          value={formatNumber(ad.views, lang)}
          icon={Eye}
          iconColorClass="bg-sky-50 text-sky-600"
        />
        <StatCard
          label={t.common.clicks}
          value={formatNumber(ad.clicks, lang)}
          subtext={`CTR: ${calcCTR(ad.clicks, ad.views).toFixed(2)}%`}
          icon={MousePointerClick}
        />
        <StatCard
          label={t.common.consumption}
          value={formatCurrency(ad.consumption, lang)}
          subtext={`CPC: ${calcCPC(ad.consumption, ad.clicks).toFixed(2)} ${t.common.nok}`}
          icon={Wallet}
          iconColorClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label={t.common.conversations}
          value={formatNumber(ad.conversations, lang)}
          icon={MessageSquare}
          iconColorClass="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Content + Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="crm-section-title">
              {t.liveAds.details.adType}: {ad.adType}
            </h2>
            <span className="text-[13px] font-medium text-[#52627A]">
              {ad.createdDate}
            </span>
          </div>
          <div className="rounded-2xl overflow-hidden border border-[#E2E8F1] bg-[#F1F5F9]">
            {ad.mediaUrl.startsWith("data:video/") ? (
              <video
                src={ad.mediaUrl}
                controls
                className="w-full max-h-72 object-cover"
              />
            ) : (
              <img
                src={ad.mediaUrl}
                alt={ad.title}
                className="w-full max-h-72 object-cover"
              />
            )}
          </div>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-5">
          <div>
            <span className="text-[12px] font-semibold text-[#52627A] uppercase tracking-wider">
              {t.liveAds.details.heading}
            </span>
            <h3 className="text-[18px] font-bold text-[#17243B] mt-1">
              {ad.heading}
            </h3>
          </div>

          <div>
            <span className="text-[12px] font-semibold text-[#52627A] uppercase tracking-wider">
              {t.liveAds.details.description}
            </span>
            <p className="text-[14px] text-[#17243B] mt-1 leading-relaxed">
              {ad.description || "—"}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F1]">
            <div>
              <span className="text-[13px] font-semibold text-[#52627A] block mb-1.5">
                {t.common.platforms}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ad.platforms.map((p) => (
                  <PlatformBadge key={p} platform={p} />
                ))}
              </div>
            </div>

            <div>
              <span className="text-[13px] font-semibold text-[#52627A] block mb-1.5">
                {t.liveAds.details.deepLink}
              </span>
              <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563EB] break-all">
                <Link2 className="w-4 h-4 shrink-0" />
                {ad.deepLink}
              </div>
            </div>

            <div>
              <span className="text-[13px] font-semibold text-[#52627A] block mb-1">
                {t.common.targetGroup}
              </span>
              <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#17243B]">
                <Users className="w-4 h-4 text-[#2563EB]" />
                {targetGroup ? targetGroup.name : "—"}
              </div>
            </div>

            <div>
              <span className="text-[13px] font-semibold text-[#52627A] block mb-1">
                {t.common.area}
              </span>
              <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#17243B]">
                <MapPin className="w-4 h-4 text-[#2563EB]" />
                {targetGroup ? `${targetGroup.area} (${targetGroup.radius} km)` : "—"}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8F1]">
            <span className="text-[13px] font-semibold text-[#52627A] block mb-2">
              {t.liveAds.details.phoneList} ({ad.phoneNumbers.length})
            </span>
            {ad.phoneNumbers.length === 0 ? (
              <span className="text-[13px] text-[#52627A]">—</span>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {ad.phoneNumbers.map((num) => (
                  <span
                    key={num}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F1F5F9] border border-[#CBD5E1] text-[13px] font-medium text-[#17243B]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                    {num}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <AdFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingAd={ad}
      />
    </div>
  );
}
