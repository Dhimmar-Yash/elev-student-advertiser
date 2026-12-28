"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import TargetGroupSearchSelect from "@/components/ui/TargetGroupSearchSelect";
import {
  DEFAULT_AREA_ID,
  getAreaName,
  resolveAreaFromLegacy,
} from "@/lib/areas";
import { COUPON_SOURCE_URL, INITIAL_SEED_DATA } from "@/lib/seedData";
import { validateAreaId } from "@/lib/validation";
import { AppTarget, Coupon, CouponCarousel, Platform } from "@/types/crm";
import { Modal } from "@/components/ui/Modal";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import {
  filterTargetGroupsByApp,
  generateUniqueCampaignSlug,
  uid,
} from "@/lib/utils";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];

export function AddCarouselWizard({ onBack }: { onBack: () => void }) {
  const { state, t, lang, addCarousel, showToast } = useCRMStore();

  const initialTg = state.targetGroups[0];
  const initialAreaId = initialTg?.areaId || DEFAULT_AREA_ID;

  const [application, setApplication] = useState<AppTarget>("Studentkalender");
  const [targetGroupId, setTargetGroupId] = useState<string>(
    initialTg?.id || ""
  );
  const [selectedCouponIds, setSelectedCouponIds] = useState<string[]>([]);

  const seedCoupons = useMemo(
    () => state.coupons || INITIAL_SEED_DATA.coupons || [],
    [state.coupons]
  );
  const [liveCoupons, setLiveCoupons] = useState<Coupon[]>(seedCoupons);

  // Carousel Campaign Form
  const [campaignName, setCampaignName] = useState("");
  const [areaId, setAreaId] = useState<number>(initialAreaId);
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

  const selectedTargetGroup = useMemo(
    () => state.targetGroups.find((g) => g.id === targetGroupId),
    [state.targetGroups, targetGroupId]
  );

  const selectedTargetAreaId = useMemo(() => {
    if (!selectedTargetGroup) return areaId;
    return (
      selectedTargetGroup.areaId ||
      resolveAreaFromLegacy(undefined, selectedTargetGroup.area).areaId ||
      areaId
    );
  }, [selectedTargetGroup, areaId]);

  const fetchCouponsFromSource = useCallback(
    async (nextApp: AppTarget, nextArea: number) => {
      try {
        const params = new URLSearchParams({
          application: nextApp,
          areaId: String(nextArea),
        });
        const res = await fetch(`/api/coupons?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as { coupons?: Coupon[] };
          if (Array.isArray(data.coupons) && data.coupons.length > 0) {
            setLiveCoupons((prev) => {
              const map = new Map<string, Coupon>();
              prev.forEach((c) => map.set(c.id, c));
              data.coupons!.forEach((c) => map.set(c.id, c));
              return Array.from(map.values());
            });
          }
        }
      } catch {
        // Keep seeded coupons on offline/network error
      }
    },
    []
  );

  useEffect(() => {
    void fetchCouponsFromSource(application, selectedTargetAreaId);
  }, [application, selectedTargetAreaId, fetchCouponsFromSource]);

  const handleApplicationChange = (nextApp: AppTarget) => {
    setApplication(nextApp);
    const nextMatching = filterTargetGroupsByApp(state.targetGroups, nextApp);
    if (!nextMatching.some((g) => g.id === targetGroupId)) {
      const nextTg = nextMatching[0];
      setTargetGroupId(nextTg?.id || "");
      if (nextTg) {
        const nextArea = nextTg.areaId || DEFAULT_AREA_ID;
        setAreaId(nextArea);
        setMinAge(nextTg.minAge);
        setMaxAge(nextTg.maxAge);
      }
    }
    setSelectedCouponIds((prev) =>
      prev.filter((id) => {
        const c = liveCoupons.find((item) => item.id === id);
        return (
          c &&
          (nextApp === "Both Apps" ||
            c.application === "Both Apps" ||
            c.application === nextApp)
        );
      })
    );
  };

  const handleTargetGroupChange = (tgId: string) => {
    setTargetGroupId(tgId);
    const tg = state.targetGroups.find((g) => g.id === tgId);
    if (tg) {
      const nextArea = tg.areaId || DEFAULT_AREA_ID;
      setAreaId(nextArea);
      setMinAge(tg.minAge);
      setMaxAge(tg.maxAge);
      if (tg.application !== "Both Apps" && application !== tg.application) {
        setApplication(tg.application);
        setSelectedCouponIds((prev) =>
          prev.filter((id) => {
            const c = liveCoupons.find((item) => item.id === id);
            return (
              c &&
              (c.application === "Both Apps" ||
                c.application === tg.application)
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

  const availableCoupons = useMemo(() => {
    return liveCoupons.filter((coupon) => {
      if (
        application !== "Both Apps" &&
        coupon.application !== "Both Apps" &&
        coupon.application !== application
      ) {
        return false;
      }
      if (!coupon.areaIds.includes(selectedTargetAreaId)) {
        return false;
      }
      return true;
    });
  }, [liveCoupons, application, selectedTargetAreaId]);

  const selectedCoupons = useMemo(
    () =>
      selectedCouponIds
        .map((id) => liveCoupons.find((c) => c.id === id))
        .filter((c): c is Coupon => Boolean(c)),
    [liveCoupons, selectedCouponIds]
  );

  const toggleCouponInCarousel = (couponId: string) => {
    setSelectedCouponIds((prev) =>
      prev.includes(couponId)
        ? prev.filter((id) => id !== couponId)
        : [...prev, couponId]
    );
  };

  const activeCouponUrl = `${COUPON_SOURCE_URL}?areaId=${selectedTargetAreaId}`;

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCouponIds.length === 0) {
      showToast(t.carousels.wizard.selectAtLeastOne, "error");
      return;
    }
    const areaCheck = validateAreaId(selectedTargetAreaId);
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

    const defaultCouponSummary =
      selectedCoupons.length === 1
        ? selectedCoupons[0].title
        : `${selectedCoupons[0]?.vendor || "Student"} + ${
            selectedCoupons.length - 1
          } more`;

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
      minAge: Number(selectedTargetGroup?.minAge ?? minAge),
      maxAge: Number(selectedTargetGroup?.maxAge ?? maxAge),
      goal: goal.trim() || "Coupon Opening",
      coupon: couponLabel.trim() || defaultCouponSummary,
      couponUrl: activeCouponUrl,
      couponIds: selectedCouponIds,
      platform,
      budget: Number(budget),
      clicks: 0,
      views: 0,
      createdDate: "2026-12-23",
      startDate,
      endDate,
      status: isImmediate ? "Active" : "Scheduled",
      adIds: [],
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

      {/* Step 2: Grid of Coupons filtered by Step 1 Application & Selected Target Group Area */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="crm-section-title">
              {t.carousels.wizard.step2} ({availableCoupons.length})
            </h2>
            <span className="text-[13px] font-semibold text-[#2563EB]">
              {selectedCouponIds.length} selected
            </span>
          </div>
          <span className="text-[13px] font-medium text-[#52627A]">
            {application} · {getAreaName(selectedTargetAreaId)}
          </span>
        </div>

        {availableCoupons.length === 0 ? (
          <EmptyState message={t.carousels.wizard.noCoupons} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {availableCoupons.map((coupon) => {
              const isAdded = selectedCouponIds.includes(coupon.id);

              return (
                <div
                  key={coupon.id}
                  onClick={() => toggleCouponInCarousel(coupon.id)}
                  className="group cursor-pointer flex flex-col"
                >
                  {/* Portrait Coupon Poster Card */}
                  <div
                    className={`aspect-[3/4] rounded-2xl overflow-hidden bg-[#F8FAFC] border transition-all relative ${
                      isAdded
                        ? "border-[#2563EB] ring-2 ring-[#2563EB]/25 shadow-md"
                        : "border-[#E2E8F1] group-hover:border-[#94A3B8] group-hover:shadow-sm"
                    }`}
                  >
                    <img
                      src={coupon.imageUrl}
                      alt={coupon.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>

                  {/* Separated Info Card Below Poster */}
                  <div
                    className={`mt-2 rounded-2xl p-3.5 border transition-colors flex-1 flex flex-col justify-between ${
                      isAdded
                        ? "bg-[#EFF6FF] border-[#2563EB]/50"
                        : "bg-[#F4F6F9] border-transparent group-hover:border-[#E2E8F1]"
                    }`}
                  >
                    <div>
                      <div className="text-[15px] font-bold text-[#17243B] truncate">
                        {coupon.vendor}
                      </div>
                      <div className="text-[13px] font-medium text-[#52627A] line-clamp-2 mt-0.5 min-h-[36px]">
                        {coupon.title}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCouponInCarousel(coupon.id);
                      }}
                      className={`mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold transition-colors ${
                        isAdded
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : "bg-white text-[#2563EB] hover:bg-[#DBEAFE] border border-[#BFDBFE]"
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
        )}
      </Card>

      {/* Selected Coupons Strip */}
      {selectedCoupons.length > 0 && (
        <Card className="border-[#2563EB]/30 p-5">
          <h3 className="text-sm font-semibold text-[#17243B] mb-3">
            {t.carousels.wizard.selectedAds} ({selectedCoupons.length})
          </h3>
          <div className="flex flex-wrap gap-3">
            {selectedCoupons.map((coupon, index) => (
              <div
                key={coupon.id}
                className="flex items-center gap-2.5 p-2 pr-3 rounded-xl border border-[#E2E8F1] bg-[#F9FBFE]"
              >
                <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <img
                  src={coupon.imageUrl}
                  alt={coupon.title}
                  className="w-10 h-10 rounded-lg object-cover"
                />
                <div className="text-xs">
                  <div className="font-semibold text-[#17243B]">
                    {coupon.title}
                  </div>
                  <div className="text-[#71809A]">
                    {coupon.vendor} · {coupon.category}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCouponInCarousel(coupon.id)}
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
              <Label>{t.carousels.wizard.savedLocation}</Label>
              <div
                className="crm-input flex items-center gap-2 bg-[#F8FAFC] border-[#E2E8F1] text-[#17243B] select-none cursor-default"
                aria-readonly="true"
              >
                <MapPin className="w-4 h-4 text-[#71809A] shrink-0" />
                <span className="truncate font-medium">
                  {getAreaName(selectedTargetAreaId) || t.common.noData}
                </span>
              </div>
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
                readOnly
                value={selectedTargetGroup?.minAge ?? minAge}
                className="bg-[#F8FAFC] border-[#E2E8F1] text-[#17243B] cursor-default focus:ring-0 focus:border-[#E2E8F1]"
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.maxAge}</Label>
              <Input
                type="number"
                readOnly
                value={selectedTargetGroup?.maxAge ?? maxAge}
                className="bg-[#F8FAFC] border-[#E2E8F1] text-[#17243B] cursor-default focus:ring-0 focus:border-[#E2E8F1]"
              />
            </div>

            <div>
              <Label>{t.carousels.wizard.goal}</Label>
              <Input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g. Coupon Opening"
              />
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
                if (selectedCoupons.length === 0) {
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
        subtitle={`${platform} · ${application} · ${getAreaName(selectedTargetAreaId)}`}
        maxWidthClass="max-w-lg"
      >
        {selectedCoupons.length > 0 && (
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
                  {previewSlide + 1} / {selectedCoupons.length}
                </span>
              </div>

              <div className="relative bg-[#F8FAFC] py-3">
                <img
                  src={selectedCoupons[previewSlide]?.imageUrl}
                  alt={selectedCoupons[previewSlide]?.title}
                  className="w-full h-[360px] object-contain"
                />
                {selectedCoupons.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewSlide(
                          (prev) =>
                            (prev - 1 + selectedCoupons.length) %
                            selectedCoupons.length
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
                          (prev) => (prev + 1) % selectedCoupons.length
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
                    {selectedCoupons[previewSlide]?.title}
                  </div>
                  <div className="text-xs text-[#71809A] truncate">
                    {selectedCoupons[previewSlide]?.description}
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold shrink-0">
                  {couponLabel || "Få rabatten"}
                </span>
              </div>
            </div>

            <div className="flex justify-center gap-1.5">
              {selectedCoupons.map((coupon, idx) => (
                <button
                  key={coupon.id}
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
