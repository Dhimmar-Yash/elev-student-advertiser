"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Upload, Trash2, Image as ImageIcon, Video, X, Users } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { useCRMStore } from "@/hooks/useCRMStore";
import { AdMediaType, AdStatus, Advertisement } from "@/types/crm";
import {
  createMockCreativeSvg,
  generateUniqueCampaignSlug,
  uid,
} from "@/lib/utils";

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
  const [errors, setErrors] = useState<{
    title?: string;
    campaignId?: string;
    heading?: string;
  }>({});
  const [targetGroupId, setTargetGroupId] = useState("");
  const [status, setStatus] = useState<AdStatus>("Active");

  useEffect(() => {
    if (!open) return;
    setFileError("");
    setErrors({});
    if (editingAd) {
      setTitle(editingAd.title);
      setCampaignId(editingAd.campaignId);
      setAdType(editingAd.adType);
      setHeading(editingAd.heading);
      setDeepLink(editingAd.deepLink);
      setDescription(editingAd.description);
      setMediaUrl(editingAd.mediaUrl);
      setMediaName(editingAd.mediaName || "");
      setTargetGroupId(editingAd.targetGroupId);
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
      setTargetGroupId(
        defaultCamp?.targetGroupId || state.targetGroups[0]?.id || ""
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

  const selectedCampaign = useMemo(
    () => state.campaigns.find((c) => c.id === campaignId),
    [state.campaigns, campaignId]
  );

  const selectedTargetGroup = useMemo(
    () => state.targetGroups.find((tg) => tg.id === targetGroupId),
    [state.targetGroups, targetGroupId]
  );

  const handleCampaignChange = (nextCampaignId: string) => {
    setCampaignId(nextCampaignId);
    const camp = state.campaigns.find((c) => c.id === nextCampaignId);
    if (camp) {
      setTargetGroupId(camp.targetGroupId || "");
    }
  };

  const handleAdTypeChange = (nextType: AdMediaType) => {
    setAdType(nextType);
    setFileError("");
    if (
      (nextType === "Video" && mediaUrl.startsWith("data:image/")) ||
      (nextType === "Image" && mediaUrl.startsWith("data:video/"))
    ) {
      setMediaUrl("");
      setMediaName("");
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: {
      title?: string;
      campaignId?: string;
      heading?: string;
    } = {};

    if (!title.trim()) {
      nextErrors.title =
        lang === "no"
          ? `${t.liveAds.form.title} er påkrevd.`
          : `${t.liveAds.form.title} is required.`;
    }
    if (!campaignId) {
      nextErrors.campaignId =
        lang === "no"
          ? `${t.liveAds.form.campaign} er påkrevd.`
          : `${t.liveAds.form.campaign} is required.`;
    }
    if (!heading.trim()) {
      nextErrors.heading =
        lang === "no"
          ? `${t.liveAds.form.heading} er påkrevd.`
          : `${t.liveAds.form.heading} is required.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    const selectedTg = state.targetGroups.find((g) => g.id === targetGroupId);
    const derivedAudience =
      selectedCampaign?.application ||
      selectedTg?.application ||
      editingAd?.applicationAudience ||
      "Studentkalender";
    const derivedPlatform =
      selectedCampaign?.platforms?.[0] ||
      editingAd?.platforms?.[0] ||
      "Instagram";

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
        applicationAudience: derivedAudience,
        targetGroupId,
        platforms: [derivedPlatform],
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
        applicationAudience: derivedAudience,
        targetGroupId,
        phoneNumbers: [],
        platforms: [derivedPlatform],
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
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>{t.liveAds.form.title} *</Label>
            <Input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder={
                lang === "no" ? "Skriv inn annonsetittel" : "Enter ad title"
              }
              className={
                errors.title ? "border-red-400 focus:border-red-500" : ""
              }
            />
            {errors.title && (
              <p className="mt-1 text-[12px] text-red-500">{errors.title}</p>
            )}
          </div>

          <div>
            <Label>{t.liveAds.form.campaign} *</Label>
            <SearchableSelect
              value={campaignId}
              onChange={(val) => {
                handleCampaignChange(val);
                if (errors.campaignId)
                  setErrors((prev) => ({ ...prev, campaignId: undefined }));
              }}
              options={campaignOptions}
              allowAll={false}
              searchPlaceholder={t.publishCalendar.searchCampaigns}
              emptyMessage={t.publishCalendar.noCampaignsFound}
              sortAsc
            />
            {errors.campaignId && (
              <p className="mt-1 text-[12px] text-red-500">{errors.campaignId}</p>
            )}
          </div>

          <div>
            <Label>{t.liveAds.form.existingTerritory}</Label>
            <div
              className="crm-input flex items-center gap-2 bg-[#F8FAFC] border-[#E2E8F1] text-[#17243B] select-none cursor-default"
              aria-readonly="true"
            >
              <Users className="w-4 h-4 text-[#71809A] shrink-0" />
              <span className="truncate font-medium">
                {selectedTargetGroup
                  ? `${selectedTargetGroup.name} (${selectedTargetGroup.area})`
                  : t.common.noData}
              </span>
            </div>
          </div>

          <div>
            <Label>{t.liveAds.form.heading} *</Label>
            <Input
              type="text"
              value={heading}
              onChange={(e) => {
                setHeading(e.target.value);
                if (errors.heading)
                  setErrors((prev) => ({ ...prev, heading: undefined }));
              }}
              placeholder={
                lang === "no" ? "Skriv inn overskrift" : "Enter heading"
              }
              className={
                errors.heading ? "border-red-400 focus:border-red-500" : ""
              }
            />
            {errors.heading && (
              <p className="mt-1 text-[12px] text-red-500">{errors.heading}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <Label>{t.liveAds.form.adType}</Label>
            <div className="grid grid-cols-2 gap-3">
              {(["Image", "Video"] as AdMediaType[]).map((type) => (
                <Button
                  key={type}
                  type="button"
                  variant="outline"
                  onClick={() => handleAdTypeChange(type)}
                  className={`h-11 rounded-xl text-[14px] ${
                    adType === type
                      ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB] hover:bg-[#EFF6FF]"
                      : "bg-[#F8FAFC] border-[#E2E8F1] text-[#26364D] hover:bg-white hover:border-[#CBD5E1]"
                  }`}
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

          {/* Image / Video Upload opened directly below Ad Type */}
          <div className="sm:col-span-2">
            <Label>
              {adType === "Image"
                ? t.liveAds.form.uploadImage
                : t.liveAds.form.uploadVideo}
            </Label>
            {!mediaUrl ? (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] rounded-xl p-5 cursor-pointer hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 transition-colors text-center">
                <Upload className="w-6 h-6 text-[#2563EB] mb-1.5" />
                <span className="text-xs font-medium text-[#17243B]">
                  {adType === "Image"
                    ? t.liveAds.form.uploadImageHint
                    : t.liveAds.form.uploadVideoHint}
                </span>
                <input
                  type="file"
                  accept={adType === "Image" ? "image/*" : "video/*"}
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
                        accept={adType === "Image" ? "image/*" : "video/*"}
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

          <div className="sm:col-span-2">
            <Label>{t.liveAds.form.deepLink}</Label>
            <Input
              type="text"
              value={deepLink}
              onChange={(e) => setDeepLink(e.target.value)}
              placeholder={
                lang === "no" ? "Skriv inn dyplenke" : "Enter deep link"
              }
            />
          </div>
        </div>

        <div>
          <Label>{t.liveAds.form.description}</Label>
          <Textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              lang === "no"
                ? "Skriv inn annonsebeskrivelse"
                : "Enter ad description"
            }
          />
        </div>

        {/* Actions */}
        {editingAd ? (
          <div className="flex items-center gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleDelete}
              className="h-11 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border-red-200 shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              {t.common.delete}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 h-11 rounded-xl text-[14px]"
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" className="flex-1 h-11 rounded-xl text-[14px]">
              {t.common.save}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-11 rounded-xl text-[14px]"
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" className="h-11 rounded-xl text-[14px]">
              {t.liveAds.form.publishButton}
            </Button>
          </div>
        )}
      </form>
    </Modal>
  );
}
