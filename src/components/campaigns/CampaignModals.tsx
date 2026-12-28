"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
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
  const [platforms, setPlatforms] = useState<Platform[]>(["Instagram"]);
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
      setPlatforms(editingCampaign.platforms);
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
      setPlatforms(["Instagram"]);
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

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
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
    if (platforms.length === 0) return;

    const tg = state.targetGroups.find((g) => g.id === targetGroupId);
    const resolvedAreaId = tg?.areaId || editingCampaign?.areaId || DEFAULT_AREA_ID;
    const areaCheck = validateAreaId(resolvedAreaId);
    if (!areaCheck.valid || !areaCheck.areaId) {
      showToast(areaCheck.error || t.common.selectArea, "error");
      return;
    }

    const splitBudget = Math.round(budget / platforms.length);
    const platformBudgets: Partial<Record<Platform, PlatformBudgetAllocation>> =
      {};
    platforms.forEach((p, idx) => {
      const existing = editingCampaign?.platformBudgets?.[p];
      platformBudgets[p] = {
        budget:
          idx === platforms.length - 1
            ? Math.max(0, budget - splitBudget * (platforms.length - 1))
            : splitBudget,
        spent: existing?.spent ?? 0,
      };
    });

    if (editingCampaign) {
      updateCampaign({
        ...editingCampaign,
        name: name.trim(),
        application,
        platforms,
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
        platforms,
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

          <div className="sm:col-span-2">
            <Label>{t.campaigns.form.platform} *</Label>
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

          <div>
            <Label>{t.campaigns.form.offer}</Label>
            <Input
              type="text"
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
              placeholder="e.g. 20% Student Discount on Coffee & Pastries"
            />
          </div>
        </div>

        {dateError && (
          <Alert variant="destructive" className="py-2 text-xs font-semibold">
            {dateError}
          </Alert>
        )}

        <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2E8F1]">
          <Button type="button" variant="outline" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={platforms.length === 0}>
            {t.common.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface ScheduleCampaignModalProps {
  open: boolean;
  onClose: () => void;
}

export function ScheduleCampaignModal({
  open,
  onClose,
}: ScheduleCampaignModalProps) {
  const { state, t, lang, addCampaign, showToast } = useCRMStore();

  const [campaignName, setCampaignName] = useState("");
  const [areaId, setAreaId] = useState<number>(DEFAULT_AREA_ID);
  const [radius, setRadius] = useState(20);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(26);
  const [totalBudget, setTotalBudget] = useState(20000);
  const [numDays, setNumDays] = useState(14);
  const [goal, setGoal] = useState("Coupon Opening");
  const [platforms, setPlatforms] = useState<Platform[]>([
    "Instagram",
    "Snapchat",
  ]);

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignName.trim() || platforms.length === 0) return;

    const areaCheck = validateAreaId(areaId);
    if (!areaCheck.valid || !areaCheck.areaId) {
      showToast(areaCheck.error || t.common.selectArea, "error");
      return;
    }

    const start = new Date("2026-12-26T00:00:00");
    const end = new Date(start);
    end.setDate(end.getDate() + Math.max(1, numDays));
    const startStr = start.toISOString().slice(0, 10);
    const endStr = end.toISOString().slice(0, 10);

    const split = Math.round(totalBudget / platforms.length);
    const platformBudgets: Partial<Record<Platform, PlatformBudgetAllocation>> =
      {};
    platforms.forEach((p, idx) => {
      platformBudgets[p] = {
        budget:
          idx === platforms.length - 1
            ? Math.max(0, totalBudget - split * (platforms.length - 1))
            : split,
        spent: 0,
      };
    });

    const newCampaign: Campaign = {
      id: uid("cmp"),
      slug: generateUniqueCampaignSlug(campaignName.trim(), state.campaigns),
      name: campaignName.trim(),
      application: "Both Apps",
      platforms,
      platformBudgets,
      status: "Scheduled",
      startDate: startStr,
      endDate: endStr,
      createdDate: "2026-12-23",
      budget: Number(totalBudget),
      consumption: 0,
      views: 0,
      clicks: 0,
      conversations: 0,
      targetViews: totalBudget * 12,
      targetClicks: Math.round(totalBudget * 0.35),
      targetConversations: Math.round(totalBudget * 0.04),
      targetGroupId: state.targetGroups[0]?.id || "",
      offer: goal,
      areaId: areaCheck.areaId,
      area: getAreaName(areaCheck.areaId),
      radius: Number(radius),
      minAge: Number(minAge),
      maxAge: Number(maxAge),
      goal,
      isScheduled: true,
    };

    addCampaign(newCampaign);
    showToast(
      lang === "no"
        ? "Kampanje planlagt og lagt i kø"
        : "Campaign scheduled successfully",
      "success"
    );
    setCampaignName("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.campaigns.scheduleForm.title}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label>{t.campaigns.scheduleForm.campaignName} *</Label>
            <Input
              type="text"
              required
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g. Winter Break Launch · Bergen"
            />
          </div>

          <div>
            <Label>{t.campaigns.scheduleForm.city} *</Label>
            <AreaSearchSelect
              required
              value={areaId}
              onChange={(selectedId) => setAreaId(selectedId)}
            />
          </div>

          <div>
            <Label>{t.campaigns.scheduleForm.radius}</Label>
            <Input
              type="number"
              min={1}
              max={250}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
            />
          </div>

          <div>
            <Label>{t.campaigns.scheduleForm.minAge}</Label>
            <Input
              type="number"
              min={13}
              max={65}
              value={minAge}
              onChange={(e) => setMinAge(Number(e.target.value))}
            />
          </div>

          <div>
            <Label>{t.campaigns.scheduleForm.maxAge}</Label>
            <Input
              type="number"
              min={13}
              max={65}
              value={maxAge}
              onChange={(e) => setMaxAge(Number(e.target.value))}
            />
          </div>

          <div>
            <Label>{t.campaigns.scheduleForm.totalBudget}</Label>
            <Input
              type="number"
              min={500}
              value={totalBudget}
              onChange={(e) => setTotalBudget(Number(e.target.value))}
            />
          </div>

          <div>
            <Label>{t.campaigns.scheduleForm.numDays}</Label>
            <Input
              type="number"
              min={1}
              max={365}
              value={numDays}
              onChange={(e) => setNumDays(Number(e.target.value))}
            />
          </div>

          <div className="sm:col-span-2">
            <Label>{t.campaigns.scheduleForm.goal}</Label>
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

          <div className="sm:col-span-2">
            <Label>{t.campaigns.scheduleForm.platforms} *</Label>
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

        <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E2E8F1]">
          <Button type="button" variant="outline" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={platforms.length === 0}>
            {t.campaigns.scheduleCampaign}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
