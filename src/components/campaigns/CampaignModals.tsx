"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import TargetGroupSearchSelect from "@/components/ui/TargetGroupSearchSelect";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import { Alert } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { useCRMStore } from "@/hooks/useCRMStore";
import {
  AppTarget,
  Campaign,
  CampaignStatus,
  Platform,
  PlatformBudgetAllocation,
} from "@/types/crm";
import {
  filterTargetGroupsByApp,
  generateUniqueCampaignSlug,
  uid,
} from "@/lib/utils";
import { DEFAULT_AREA_ID, getAreaName } from "@/lib/areas";
import { validateAreaId } from "@/lib/validation";

const ALL_PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];

interface AddEditCampaignModalProps {
  open: boolean;
  onClose: () => void;
  editingCampaign?: Campaign | null;
}

export function AddEditCampaignModal({
  open,
  onClose,
  editingCampaign,
}: AddEditCampaignModalProps) {
  const { state, t, lang, addCampaign, updateCampaign, showToast } = useCRMStore();

  const [name, setName] = useState("");
  const [application, setApplication] = useState<AppTarget>("Studentkalender");
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [status, setStatus] = useState<CampaignStatus>("Draft");
  const [startDate, setStartDate] = useState("2026-12-23");
  const [endDate, setEndDate] = useState("2027-01-23");
  const [budget, setBudget] = useState(15000);
  const [targetViews, setTargetViews] = useState(200000);
  const [targetClicks, setTargetClicks] = useState(6000);
  const [targetConversations, setTargetConversations] = useState(750);
  const [targetGroupId, setTargetGroupId] = useState("");
  const [offer, setOffer] = useState("");
  const [dateError, setDateError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDateError("");
    if (editingCampaign) {
      setName(editingCampaign.name);
      setApplication(editingCampaign.application);
      setPlatform(editingCampaign.platforms[0] || "Instagram");
      setStatus(editingCampaign.status);
      setStartDate(editingCampaign.startDate);
      setEndDate(editingCampaign.endDate);
      setBudget(editingCampaign.budget);
      setTargetViews(editingCampaign.targetViews);
      setTargetClicks(editingCampaign.targetClicks);
      setTargetConversations(editingCampaign.targetConversations);
      setTargetGroupId(editingCampaign.targetGroupId);
      setOffer(editingCampaign.offer);
    } else {
      setName("");
      setApplication("Studentkalender");
      setPlatform("Instagram");
      setStatus("Draft"); // Default Draft per SOW
      setStartDate("2026-12-23");
      setEndDate("2027-01-23");
      setBudget(15000);
      setTargetViews(200000);
      setTargetClicks(6000);
      setTargetConversations(750);
      const initialMatching = filterTargetGroupsByApp(
        state.targetGroups,
        "Studentkalender"
      );
      setTargetGroupId(
        initialMatching[0]?.id || state.targetGroups[0]?.id || ""
      );
      setOffer("");
    }
  }, [open, editingCampaign, state.targetGroups]);

  const matchingTargetGroups = useMemo(
    () => filterTargetGroupsByApp(state.targetGroups, application),
    [state.targetGroups, application]
  );

  const handleApplicationChange = (nextApp: AppTarget) => {
    setApplication(nextApp);
    const nextMatching = filterTargetGroupsByApp(state.targetGroups, nextApp);
    if (!nextMatching.some((tg) => tg.id === targetGroupId)) {
      setTargetGroupId(nextMatching[0]?.id || "");
    }
  };

  const handleTargetGroupChange = (nextTgId: string) => {
    setTargetGroupId(nextTgId);
    const tg = state.targetGroups.find((g) => g.id === nextTgId);
    if (tg && tg.application !== "Both Apps" && application !== tg.application) {
      setApplication(tg.application);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (endDate < startDate) {
      setDateError(
        lang === "no"
          ? "Sluttdato må være lik eller etter startdato."
          : "End date must be on or after start date."
      );
      return;
    }

    const tg = state.targetGroups.find((g) => g.id === targetGroupId);
    const resolvedAreaId = tg?.areaId || editingCampaign?.areaId || DEFAULT_AREA_ID;
    const areaCheck = validateAreaId(resolvedAreaId);
    if (!areaCheck.valid || !areaCheck.areaId) {
      showToast(areaCheck.error || t.common.selectArea, "error");
      return;
    }

    const selectedPlatforms: Platform[] = [platform];
    const existingSpent = editingCampaign?.platformBudgets?.[platform]?.spent ?? 0;
    const platformBudgets: Partial<Record<Platform, PlatformBudgetAllocation>> = {
      [platform]: {
        budget: Number(budget),
        spent: existingSpent,
      },
    };

    if (editingCampaign) {
      updateCampaign({
        ...editingCampaign,
        name: name.trim(),
        application,
        platforms: selectedPlatforms,
        platformBudgets,
        status,
        startDate,
        endDate,
        budget: Number(budget),
        targetViews: Number(targetViews),
        targetClicks: Number(targetClicks),
        targetConversations: Number(targetConversations),
        targetGroupId,
        offer: offer.trim(),
        areaId: areaCheck.areaId,
        area: getAreaName(areaCheck.areaId),
      });
      showToast(
        lang === "no" ? "Kampanje oppdatert" : "Campaign updated",
        "success"
      );
    } else {
      const newCampaign: Campaign = {
        id: uid("cmp"),
        slug: generateUniqueCampaignSlug(name.trim(), state.campaigns),
        name: name.trim(),
        application,
        platforms: selectedPlatforms,
        platformBudgets,
        status,
        startDate,
        endDate,
        createdDate: "2026-12-23",
        budget: Number(budget),
        consumption: 0,
        views: 0,
        clicks: 0,
        conversations: 0,
        targetViews: Number(targetViews),
        targetClicks: Number(targetClicks),
        targetConversations: Number(targetConversations),
        targetGroupId,
        offer: offer.trim(),
        areaId: areaCheck.areaId,
        area: getAreaName(areaCheck.areaId),
      };
      addCampaign(newCampaign);
      showToast(
        lang === "no"
          ? "Kampanje lagret som utkast"
          : "Campaign created successfully",
        "success"
      );
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingCampaign
          ? t.campaigns.form.editTitle
          : t.campaigns.form.addTitle
      }
      subtitle={!editingCampaign ? t.campaigns.form.draftNote : undefined}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>{t.campaigns.form.name} *</Label>
            <Input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Spring Campus Promo"
            />
          </div>

          <div>
            <Label>{t.campaigns.form.application}</Label>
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
            <Label>{t.campaigns.form.targetGroup}</Label>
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

          <div>
            <Label>{t.campaigns.form.platform} *</Label>
            <Select
              value={platform}
              onValueChange={(val) => setPlatform(val as Platform)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALL_PLATFORMS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>{t.campaigns.form.status}</Label>
            <Select
              value={status}
              onValueChange={(val) => setStatus(val as CampaignStatus)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Draft">{t.common.draft}</SelectItem>
                <SelectItem value="Active">{t.common.active}</SelectItem>
                <SelectItem value="Paused">{t.common.paused}</SelectItem>
                <SelectItem value="Scheduled">{t.common.scheduled}</SelectItem>
                <SelectItem value="Completed">{t.common.completed}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>{t.campaigns.form.budget} *</Label>
            <Input
              type="number"
              required
              min={500}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
            />
          </div>

          <div>
            <Label>{t.campaigns.form.offer}</Label>
            <Input
              type="text"
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
              placeholder="e.g. 20% Student Discount on Coffee & Pastries"
            />
          </div>

          <div>
            <Label>{t.campaigns.form.startDate} *</Label>
            <DatePicker
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div>
            <Label>{t.campaigns.form.endDate} *</Label>
            <DatePicker
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>{t.campaigns.form.targetViews}</Label>
              <Input
                type="number"
                min={0}
                value={targetViews}
                onChange={(e) => setTargetViews(Number(e.target.value))}
              />
            </div>

            <div>
              <Label>{t.campaigns.form.targetClicks}</Label>
              <Input
                type="number"
                min={0}
                value={targetClicks}
                onChange={(e) => setTargetClicks(Number(e.target.value))}
              />
            </div>

            <div>
              <Label>{t.campaigns.form.targetConversations}</Label>
              <Input
                type="number"
                min={0}
                value={targetConversations}
                onChange={(e) => setTargetConversations(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {dateError && (
          <Alert variant="destructive" className="py-2 text-xs font-semibold">
            {dateError}
          </Alert>
        )}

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
            {t.common.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
