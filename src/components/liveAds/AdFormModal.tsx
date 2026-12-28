"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Upload, Trash2, Image as ImageIcon, Video, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import PhoneNumbersInput from "@/components/ui/PhoneNumbersInput";
import TargetGroupSearchSelect from "@/components/ui/TargetGroupSearchSelect";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { useCRMStore } from "@/hooks/useCRMStore";
import { validatePhoneArray } from "@/lib/validation";
import {
  AdMediaType,
  AdStatus,
  Advertisement,
  AppTarget,
  Platform,
} from "@/types/crm";
import {
  createMockCreativeSvg,
  filterTargetGroupsByApp,
  generateUniqueCampaignSlug,
  uid,
} from "@/lib/utils";

const ALL_PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];

interface AdFormModalProps {
  open: boolean;
  onClose: () => void;
  editingAd?: Advertisement | null;
  presetCampaignId?: string;
}

export function AdFormModal({
  open,
  onClose,
  editingAd,
  presetCampaignId,
}: AdFormModalProps) {
  const { state, t, lang, addAd, updateAd, deleteAd, showToast } = useCRMStore();

  const [title, setTitle] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [adType, setAdType] = useState<AdMediaType>("Image");
  const [heading, setHeading] = useState("");
  const [deepLink, setDeepLink] = useState("studentkalender://offers/");
  const [description, setDescription] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaName, setMediaName] = useState("");
  const [fileError, setFileError] = useState("");
  const [applicationAudience, setApplicationAudience] =
    useState<AppTarget>("Studentkalender");
  const [targetGroupId, setTargetGroupId] = useState("");
  const [phoneNumbers, setPhoneNumbers] = useState<string[]>([]);
  const [phoneInputError, setPhoneInputError] = useState<string | null>(null);
  const [platforms, setPlatforms] = useState<Platform[]>(["Instagram"]);
  const [status, setStatus] = useState<AdStatus>("Active");

  useEffect(() => {
    if (!open) return;
    setFileError("");
    if (editingAd) {
      setTitle(editingAd.title);
      setCampaignId(editingAd.campaignId);
      setAdType(editingAd.adType);
      setHeading(editingAd.heading);
      setDeepLink(editingAd.deepLink);
      setDescription(editingAd.description);
      setMediaUrl(editingAd.mediaUrl);
      setMediaName(editingAd.mediaName || "");
      setApplicationAudience(editingAd.applicationAudience);
      setTargetGroupId(editingAd.targetGroupId);
      setPhoneNumbers(editingAd.phoneNumbers || []);
      setPhoneInputError(null);
      setPlatforms(editingAd.platforms);
      setStatus(editingAd.status);
    } else {
      const defaultCamp =
        state.campaigns.find((c) => c.id === presetCampaignId) ||
        state.campaigns[0];
      setTitle("");
      setCampaignId(defaultCamp?.id || "");
      setAdType("Image");
      setHeading("");
      setDeepLink("studentkalender://offers/promo");
      setDescription("");
      setMediaUrl("");
      setMediaName("");
      setApplicationAudience(defaultCamp?.application || "Studentkalender");
      setTargetGroupId(
        defaultCamp?.targetGroupId || state.targetGroups[0]?.id || ""
      );
      setPhoneNumbers([]);
      setPhoneInputError(null);
      setPlatforms(
        defaultCamp?.platforms?.length ? defaultCamp.platforms : ["Instagram"]
      );
      setStatus("Active");
    }
  }, [open, editingAd, presetCampaignId, state.campaigns, state.targetGroups]);

  const campaignOptions = useMemo(
    () =>
      state.campaigns.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: c.application,
      })),
    [state.campaigns]
  );

  const matchingTargetGroups = useMemo(
    () => filterTargetGroupsByApp(state.targetGroups, applicationAudience),
    [state.targetGroups, applicationAudience]
  );

  const handleCampaignChange = (nextCampaignId: string) => {
    setCampaignId(nextCampaignId);
    const camp = state.campaigns.find((c) => c.id === nextCampaignId);
    if (camp && !editingAd) {
      setApplicationAudience(camp.application);
      const nextMatching = filterTargetGroupsByApp(
        state.targetGroups,
        camp.application
      );
      if (nextMatching.some((tg) => tg.id === camp.targetGroupId)) {
        setTargetGroupId(camp.targetGroupId);
      } else {
        setTargetGroupId(nextMatching[0]?.id || "");
      }
    }
  };

  const handleApplicationAudienceChange = (nextApp: AppTarget) => {
    setApplicationAudience(nextApp);
    const nextMatching = filterTargetGroupsByApp(state.targetGroups, nextApp);
    if (!nextMatching.some((tg) => tg.id === targetGroupId)) {
      setTargetGroupId(nextMatching[0]?.id || "");
    }
  };

  const handleTargetGroupChange = (nextTgId: string) => {
    setTargetGroupId(nextTgId);
    const tg = state.targetGroups.find((g) => g.id === nextTgId);
    if (
      tg &&
      tg.application !== "Both Apps" &&
      applicationAudience !== tg.application
    ) {
      setApplicationAudience(tg.application);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError("");
    const file = e.target.files?.[0];
    if (!file) return;
    const maxBytes = 3 * 1024 * 1024; // 3 MB limit per SOW
    if (file.size > maxBytes) {
      setFileError(t.liveAds.form.fileTooLarge);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setMediaUrl(reader.result);
        setMediaName(file.name);
        if (file.type.startsWith("video/")) {
          setAdType("Video");
        } else if (file.type.startsWith("image/")) {
          setAdType("Image");
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !campaignId || platforms.length === 0) return;

    if (phoneInputError) {
      showToast(phoneInputError, "error");
      return;
    }

    const phoneCheck = validatePhoneArray(phoneNumbers);
    if (!phoneCheck.valid) {
      const msg = phoneCheck.error || t.common.phoneValidationNumeric;
      setPhoneInputError(msg);
      showToast(msg, "error");
      return;
    }

    const finalMediaUrl =
      mediaUrl ||
      createMockCreativeSvg(
        heading || title,
        description || "Studentkalender & Elevkalender Offer",
        adType === "Video" ? "#0EA5E9" : "#2563EB",
        adType === "Video" ? "VIDEO" : "OFFER"
      );

    if (editingAd) {
      updateAd({
        ...editingAd,
        title: title.trim(),
        campaignId,
        adType,
        heading: heading.trim() || title.trim(),
        deepLink: deepLink.trim(),
        description: description.trim(),
        mediaUrl: finalMediaUrl,
        mediaName: mediaName || editingAd.mediaName,
        applicationAudience,
        targetGroupId,
        phoneNumbers: phoneCheck.sanitized,
        platforms,
        status,
      });
      showToast(
        lang === "no" ? "Annonse oppdatert" : "Advertisement updated",
        "success"
      );
    } else {
      const newAd: Advertisement = {
        id: uid("ad"),
        slug: generateUniqueCampaignSlug(title.trim(), state.ads),
        title: title.trim(),
        campaignId,
        adType,
        heading: heading.trim() || title.trim(),
        deepLink: deepLink.trim(),
        description: description.trim(),
        mediaUrl: finalMediaUrl,
        mediaName: mediaName || "creative_preview.png",
        applicationAudience,
        targetGroupId,
        phoneNumbers: phoneCheck.sanitized,
        platforms,
        status: "Active",
        views: 1250,
        clicks: 48,
        consumption: 190,
        conversations: 7,
        createdDate: "2026-12-23",
      };
      addAd(newAd);
      showToast(t.liveAds.form.publishedToast, "success");
    }
    onClose();
  };

  const handleDelete = () => {
    if (!editingAd) return;
    if (window.confirm(t.common.confirmDelete)) {
      deleteAd(editingAd.id);
      showToast(
        lang === "no" ? "Annonse slettet" : "Advertisement deleted",
        "info"
      );
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingAd ? t.liveAds.form.editTitle : t.liveAds.form.addTitle}
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>{t.liveAds.form.title} *</Label>
            <Input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Winter Coffee Coupon"
            />
          </div>

          <div>
            <Label>{t.liveAds.form.campaign} *</Label>
            <SearchableSelect
              value={campaignId}
              onChange={handleCampaignChange}
              options={campaignOptions}
              allowAll={false}
              searchPlaceholder={t.publishCalendar.searchCampaigns}
              emptyMessage={t.publishCalendar.noCampaignsFound}
              sortAsc
            />
          </div>

          <div>
            <Label>{t.liveAds.form.adType}</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["Image", "Video"] as AdMediaType[]).map((type) => (
                <Button
                  key={type}
                  type="button"
                  size="sm"
                  variant={adType === type ? "outline" : "outline"}
                  onClick={() => setAdType(type)}
                  className={
                    adType === type
                      ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB] hover:bg-[#EFF6FF]"
                      : "text-[#26364D]"
                  }
                >
                  {type === "Image" ? (
                    <ImageIcon className="w-4 h-4" />
                  ) : (
                    <Video className="w-4 h-4" />
                  )}
                  {type === "Image" ? t.common.image : t.common.video}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <Label>{t.liveAds.form.heading} *</Label>
            <Input
              type="text"
              required
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="e.g. Get 25% off textbooks"
            />
          </div>

          <div className="sm:col-span-2">
            <Label>{t.liveAds.form.deepLink}</Label>
            <Input
              type="text"
              value={deepLink}
              onChange={(e) => setDeepLink(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label>{t.liveAds.form.description}</Label>
          <Textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Application Audience & Target Group side-by-side with bidirectional sync */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>{t.liveAds.form.appAudience}</Label>
            <Select
              value={applicationAudience}
              onValueChange={(val) =>
                handleApplicationAudienceChange(val as AppTarget)
              }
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
            <Label>{t.liveAds.form.existingTerritory}</Label>
            <TargetGroupSearchSelect
              required
              showArea
              targetGroups={
                matchingTargetGroups.length > 0
                  ? matchingTargetGroups
                  : state.targetGroups
              }
              value={targetGroupId}
              onChange={handleTargetGroupChange}
            />
          </div>

          <div className="sm:col-span-2">
            <Label>{t.liveAds.form.platformSelection} *</Label>
            <div className="flex flex-wrap gap-2">
              {ALL_PLATFORMS.map((p) => {
                const selected = platforms.includes(p);
                return (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={selected ? "default" : "outline"}
                    onClick={() => togglePlatform(p)}
                  >
                    {p}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Multiple Phone Numbers */}
        <PhoneNumbersInput
          values={phoneNumbers}
          onChange={setPhoneNumbers}
          label={t.liveAds.form.phoneNumbers}
          placeholder={t.liveAds.form.phonePlaceholder}
          addButtonLabel={t.liveAds.form.addPhone}
          externalError={phoneInputError}
          onValidationStateChange={(_, message) => setPhoneInputError(message)}
        />

        {/* Image/Video Upload (Max 3 MB) */}
        <div>
          <Label>{t.liveAds.form.uploadMedia}</Label>
          {!mediaUrl ? (
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#CBD5E1] rounded-2xl p-5 cursor-pointer hover:border-[#2563EB] hover:bg-[#F8FAFD] transition-colors text-center">
              <Upload className="w-6 h-6 text-[#2563EB] mb-1.5" />
              <span className="text-xs font-medium text-[#17243B]">
                {t.liveAds.form.uploadHint}
              </span>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2.5">
              <div className="rounded-xl overflow-hidden bg-white border border-[#E2E8F1] flex items-center justify-center">
                {mediaUrl.startsWith("data:video/") ? (
                  <video
                    src={mediaUrl}
                    controls
                    className="max-h-44 w-full object-contain"
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt={mediaName || "Uploaded creative"}
                    className="max-h-44 w-full object-contain"
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#52627A] truncate max-w-[260px]">
                  {mediaName || "creative_preview"}
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#17243B] font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{lang === "no" ? "Bytt fil" : "Change file"}</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setMediaUrl("");
                      setMediaName("");
                    }}
                    className="h-7 px-2 text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{lang === "no" ? "Fjern" : "Remove"}</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
          {fileError && (
            <Alert variant="destructive" className="mt-2 py-2 text-xs font-semibold">
              {fileError}
            </Alert>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E2E8F1]">
          <div>
            {editingAd && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDelete}
                className="bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.common.delete}
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <Button type="button" variant="outline" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={platforms.length === 0}>
              {editingAd ? t.common.save : t.liveAds.form.publishButton}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
