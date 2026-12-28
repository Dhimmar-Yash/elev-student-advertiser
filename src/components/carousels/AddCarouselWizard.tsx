"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  Trash2,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
import TargetGroupSearchSelect from "@/components/ui/TargetGroupSearchSelect";
import { DEFAULT_AREA_ID, getAreaName } from "@/lib/areas";
import { validateAreaId } from "@/lib/validation";
import { Advertisement, AppTarget, CouponCarousel, Platform } from "@/types/crm";
import { StatusBadge } from "@/components/ui/Badge";
import { SortPillButton } from "@/components/ui/SortableHeader";
import { SortColumnDef, useTableSort } from "@/hooks/useTableSort";
import { Modal } from "@/components/ui/Modal";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  filterTargetGroupsByApp,
  generateUniqueCampaignSlug,
  uid,
} from "@/lib/utils";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];

export function AddCarouselWizard({ onBack }: { onBack: () => void }) {
  const { state, t, lang, addCarousel, showToast } = useCRM();

  const [application, setApplication] = useState<AppTarget>("Studentkalender");
  const [targetGroupId, setTargetGroupId] = useState<string>(
    state.targetGroups[0]?.id || ""
  );
  const [selectedAdIds, setSelectedAdIds] = useState<string[]>([]);

  // Carousel Campaign Form
  const initialTg = state.targetGroups[0];
  const [campaignName, setCampaignName] = useState("");
  const [areaId, setAreaId] = useState<number>(initialTg?.areaId || DEFAULT_AREA_ID);
  const [minAge, setMinAge] = useState(initialTg?.minAge || 18);
  const [maxAge, setMaxAge] = useState(initialTg?.maxAge || 26);
  const [goal, setGoal] = useState("Coupon Opening");
  const [couponLabel, setCouponLabel] = useState("");
  const [budget, setBudget] = useState(15000);
  const [startDate, setStartDate] = useState("2026-12-26");
  const [endDate, setEndDate] = useState("2027-01-26");
  const [platform, setPlatform] = useState<Platform>("Instagram");

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSlide, setPreviewSlide] = useState(0);

  const handleApplicationChange = (nextApp: AppTarget) => {
    setApplication(nextApp);
    const nextMatching = filterTargetGroupsByApp(state.targetGroups, nextApp);
    if (!nextMatching.some((g) => g.id === targetGroupId)) {
      const nextTg = nextMatching[0];
      setTargetGroupId(nextTg?.id || "");
      if (nextTg) {
        setAreaId(nextTg.areaId || DEFAULT_AREA_ID);
        setMinAge(nextTg.minAge);
        setMaxAge(nextTg.maxAge);
      }
    }
    setSelectedAdIds((prev) =>
      prev.filter((id) => {
        const ad = state.ads.find((a) => a.id === id);
        return (
          ad &&
          (nextApp === "Both Apps" ||
            ad.applicationAudience === "Both Apps" ||
            ad.applicationAudience === nextApp)
        );
      })
    );
  };

  const handleTargetGroupChange = (tgId: string) => {
    setTargetGroupId(tgId);
    const tg = state.targetGroups.find((g) => g.id === tgId);
    if (tg) {
      setAreaId(tg.areaId || DEFAULT_AREA_ID);
      setMinAge(tg.minAge);
      setMaxAge(tg.maxAge);
      if (tg.application !== "Both Apps" && application !== tg.application) {
        setApplication(tg.application);
        setSelectedAdIds((prev) =>
          prev.filter((id) => {
            const ad = state.ads.find((a) => a.id === id);
            return (
              ad &&
              (ad.applicationAudience === "Both Apps" ||
                ad.applicationAudience === tg.application)
            );
          })
        );
      }
    }
  };

  const matchingTargetGroups = useMemo(
    () => filterTargetGroupsByApp(state.targetGroups, application),
    [state.targetGroups, application]
  );

  const availableAds = useMemo(() => {
    return state.ads.filter(
      (ad) =>
        application === "Both Apps" ||
        ad.applicationAudience === "Both Apps" ||
        ad.applicationAudience === application
    );
  }, [state.ads, application]);

  const campaignMap = useMemo(
    () => new Map(state.campaigns.map((c) => [c.id, c])),
    [state.campaigns]
  );

  const adSortColumns = useMemo<
    Record<
      "title" | "campaignName" | "endDate" | "status",
      SortColumnDef<Advertisement>
    >
  >(
    () => ({
      title: { type: "text", getValue: (a) => a.title },
      campaignName: {
        type: "text",
        getValue: (a) => campaignMap.get(a.campaignId)?.name || "",
      },
      endDate: {
        type: "date",
        getValue: (a) => campaignMap.get(a.campaignId)?.endDate || "",
      },
      status: { type: "status", getValue: (a) => a.status },
    }),
    [campaignMap]
  );

  const {
    sortedItems: sortedAvailableAds,
    sortConfig: adSortConfig,
    toggleSort: toggleAdSort,
  } = useTableSort(availableAds, adSortColumns);

  const selectedAds = useMemo(
    () => state.ads.filter((ad) => selectedAdIds.includes(ad.id)),
    [state.ads, selectedAdIds]
  );

  const getCampaign = (id: string) =>
    state.campaigns.find((c) => c.id === id);

  const toggleAdInCarousel = (adId: string) => {
    setSelectedAdIds((prev) =>
      prev.includes(adId) ? prev.filter((id) => id !== adId) : [...prev, adId]
    );
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAdIds.length === 0) {
      showToast(t.carousels.wizard.selectAtLeastOne, "error");
      return;
    }
    const areaCheck = validateAreaId(areaId);
    if (!areaCheck.valid || !areaCheck.areaId) {
      showToast(areaCheck.error || t.common.selectArea, "error");
      return;
    }
    if (endDate < startDate) {
      showToast(
        lang === "no"
          ? "Sluttdato må være etter startdato"
          : "End date must be on or after start date",
        "error"
      );
      return;
    }

    const isImmediate = startDate <= "2026-12-23";
    const newCarousel: CouponCarousel = {
      id: uid("car"),
      slug: generateUniqueCampaignSlug(
        campaignName.trim(),
        state.carousels,
        undefined,
        ["new"]
      ),
      campaignName: campaignName.trim(),
      application,
      targetGroupId,
      areaId: areaCheck.areaId,
      area: getAreaName(areaCheck.areaId),
      minAge: Number(minAge),
      maxAge: Number(maxAge),
      goal,
      coupon: couponLabel.trim() || `${selectedAds.length} Coupon Offers`,
      platform,
      budget: Number(budget),
      clicks: 0,
      views: 0,
      createdDate: "2026-12-23",
      startDate,
      endDate,
      status: isImmediate ? "Active" : "Scheduled",
      adIds: selectedAdIds,
    };

    addCarousel(newCarousel);
    showToast(t.carousels.wizard.publishedToast, "success");
    onBack();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onBack}
          aria-label={t.common.back}
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="crm-page-title">{t.carousels.wizard.title}</h1>
          <p className="crm-page-subtitle">
            {t.carousels.wizard.scheduledNotice}
          </p>
        </div>
      </div>

      {/* Step 1: Select Application & Target Group */}
      <Card className="p-5">
        <h2 className="crm-section-title mb-4">{t.carousels.wizard.step1}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>{t.common.application}</Label>
            <Select
              value={application}
              onValueChange={(val) => handleApplicationChange(val as AppTarget)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Studentkalender">{t.common.studentkalender}</SelectItem>
                <SelectItem value="Elevkalender">{t.common.elevkalender}</SelectItem>
                <SelectItem value="Both Apps">{t.common.bothApps}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>{t.common.targetGroup}</Label>
            <TargetGroupSearchSelect
              required
              showArea
              targetGroups={
                matchingTargetGroups.length > 0
                  ? matchingTargetGroups
                  : state.targetGroups
              }
              value={targetGroupId}
              onChange={(val) => handleTargetGroupChange(val)}
            />
          </div>
        </div>
      </Card>

      {/* Step 2: Grid of Available Image/Video Ads */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="crm-section-title">
              {t.carousels.wizard.step2} ({availableAds.length})
            </h2>
            <span className="text-[13px] font-semibold text-[#2563EB]">
              {selectedAdIds.length} selected
            </span>
          </div>
          {availableAds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <SortPillButton
                label={t.liveAds.form.title}
                sortKey="title"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
              <SortPillButton
                label={t.liveAds.form.campaign}
                sortKey="campaignName"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
              <SortPillButton
                label={t.common.endDate}
                sortKey="endDate"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
              <SortPillButton
                label={t.common.status}
                sortKey="status"
                sortConfig={adSortConfig}
                onSort={toggleAdSort}
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sortedAvailableAds.map((ad) => {
            const camp = getCampaign(ad.campaignId);
            const isAdded = selectedAdIds.includes(ad.id);
            return (
              <div
                key={ad.id}
                className={`border rounded-2xl overflow-hidden transition-all flex flex-col justify-between ${
                  isAdded
                    ? "border-[#2563EB] ring-2 ring-[#2563EB]/20 bg-[#F8FAFF]"
                    : "border-[#E2E8F1] bg-white"
                }`}
              >
                <div>
                  <div className="h-36 bg-[#F3F6FB] relative">
                    <img
                      src={ad.mediaUrl}
                      alt={ad.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white text-[11px] font-semibold">
                      {ad.adType}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[15px] font-semibold text-[#17243B]">
                        {ad.title}
                      </h3>
                      <StatusBadge status={ad.status} />
                    </div>
                    <p className="text-[13px] text-[#52627A] line-clamp-2">
                      {ad.heading}
                    </p>
                    <div className="pt-1 text-[12px] text-[#52627A] space-y-0.5">
                      <div>
                        {t.liveAds.form.campaign}:{" "}
                        {camp ? (
                          <Link
                            href={`/campaigns/${camp.slug}`}
                            className="font-semibold text-[#2563EB] hover:underline"
                          >
                            {camp.name}
                          </Link>
                        ) : (
                          <strong className="text-[#17243B]">—</strong>
                        )}
                      </div>
                      <div>
                        {t.common.endDate}:{" "}
                        <strong className="text-[#17243B]">
                          {camp?.endDate || "—"}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => toggleAdInCarousel(ad.id)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-colors ${
                      isAdded
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE] border border-[#BFDBFE]"
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {t.carousels.wizard.added}
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        {t.carousels.wizard.addToCarousel}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Selected Ads Strip */}
      {selectedAds.length > 0 && (
        <Card className="border-[#2563EB]/30 p-5">
          <h3 className="text-sm font-semibold text-[#17243B] mb-3">
            {t.carousels.wizard.selectedAds} ({selectedAds.length})
          </h3>
          <div className="flex flex-wrap gap-3">
            {selectedAds.map((ad, index) => (
              <div
                key={ad.id}
                className="flex items-center gap-2.5 p-2 pr-3 rounded-xl border border-[#E2E8F1] bg-[#F9FBFE]"
              >
                <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <img
                  src={ad.mediaUrl}
                  alt={ad.title}
                  className="w-10 h-10 rounded-lg object-cover"
                />
                <div className="text-xs">
                  <div className="font-semibold text-[#17243B]">{ad.title}</div>
                  <div className="text-[#71809A]">{ad.adType}</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleAdInCarousel(ad.id)}
                  className="ml-1 p-1 text-red-500 hover:bg-red-50 rounded-lg"
                  title={t.carousels.wizard.remove}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Step 3: Create Carousel Campaign Form */}
      <Card className="p-5">
        <form onSubmit={handlePublish} className="space-y-5">
          <h2 className="crm-section-title">{t.carousels.wizard.step3}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <Label>{t.carousels.wizard.campaignName} *</Label>
              <Input
                type="text"
                required
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g. Oslo Spring Coupon Carousel"
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.savedLocation} *</Label>
              <AreaSearchSelect
                required
                value={areaId}
                onChange={(selectedId) => setAreaId(selectedId)}
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.couponOffer}</Label>
              <Input
                type="text"
                value={couponLabel}
                onChange={(e) => setCouponLabel(e.target.value)}
                placeholder="e.g. 25% Student Bundle"
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.minAge}</Label>
              <Input
                type="number"
                min={13}
                max={65}
                value={minAge}
                onChange={(e) => setMinAge(Number(e.target.value))}
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.maxAge}</Label>
              <Input
                type="number"
                min={13}
                max={65}
                value={maxAge}
                onChange={(e) => setMaxAge(Number(e.target.value))}
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.goal}</Label>
              <Select value={goal} onValueChange={(val) => setGoal(val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {t.campaigns.scheduleForm.goals.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t.carousels.wizard.budget} *</Label>
              <Input
                type="number"
                required
                min={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.startDate} *</Label>
              <DatePicker
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.endDate} *</Label>
              <DatePicker
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.platform}</Label>
              <Select
                value={platform}
                onValueChange={(val) => setPlatform(val as Platform)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#E2E8F1]">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (selectedAds.length === 0) {
                  showToast(t.carousels.wizard.selectAtLeastOne, "error");
                  return;
                }
                setPreviewSlide(0);
                setPreviewOpen(true);
              }}
              className="border-[#2563EB] text-[#2563EB] hover:bg-[#EFF6FF]"
            >
              <Eye className="w-4 h-4" />
              {t.carousels.wizard.previewBtn}
            </Button>
            <Button type="submit" size="lg">
              {t.carousels.wizard.publishBtn}
            </Button>
          </div>
        </form>
      </Card>

      {/* Carousel Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={t.carousels.wizard.previewTitle}
        subtitle={`${platform} · ${application} · ${getAreaName(areaId)}`}
        maxWidthClass="max-w-lg"
      >
        {selectedAds.length > 0 && (
          <div className="space-y-4">
            <div className="border border-[#E2E8F1] rounded-2xl overflow-hidden bg-white shadow-sm">
              <div className="px-4 py-3 border-b border-[#E8EDF5] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#101E36] text-white text-xs font-bold flex items-center justify-center">
                    SK
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#17243B]">
                      {campaignName || "Sponsored Carousel"}
                    </div>
                    <div className="text-[11px] text-[#71809A]">
                      {platform} · Sponsored
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#2563EB]">
                  {previewSlide + 1} / {selectedAds.length}
                </span>
              </div>

              <div className="relative bg-[#F3F6FB]">
                <img
                  src={selectedAds[previewSlide]?.mediaUrl}
                  alt={selectedAds[previewSlide]?.title}
                  className="w-full h-60 object-cover"
                />
                {selectedAds.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewSlide(
                          (prev) =>
                            (prev - 1 + selectedAds.length) % selectedAds.length
                        )
                      }
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 shadow text-[#17243B]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewSlide(
                          (prev) => (prev + 1) % selectedAds.length
                        )
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 shadow text-[#17243B]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#17243B] truncate">
                    {selectedAds[previewSlide]?.heading}
                  </div>
                  <div className="text-xs text-[#71809A] truncate">
                    {selectedAds[previewSlide]?.description}
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold shrink-0">
                  {couponLabel || "Open Coupon"}
                </span>
              </div>
            </div>

            <div className="flex justify-center gap-1.5">
              {selectedAds.map((ad, idx) => (
                <button
                  key={ad.id}
                  type="button"
                  onClick={() => setPreviewSlide(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === previewSlide
                      ? "w-6 bg-[#2563EB]"
                      : "w-2 bg-[#CBD5E1]"
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
