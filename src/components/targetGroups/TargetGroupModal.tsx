"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, Upload, Users } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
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
import { AppTarget, TargetGroup, TargetGroupType } from "@/types/crm";
import { formatNumber, uid } from "@/lib/utils";
import { DEFAULT_AREA_ID, getAreaName } from "@/lib/areas";
import {
  parseAndValidatePhoneList,
  validateAreaId,
  validatePhoneArray,
} from "@/lib/validation";

interface TargetGroupModalProps {
  open: boolean;
  onClose: () => void;
  editingGroup?: TargetGroup | null;
}

export function TargetGroupModal({
  open,
  onClose,
  editingGroup,
}: TargetGroupModalProps) {
  const { state, t, lang, addTargetGroup, updateTargetGroup, showToast } =
    useCRMStore();

  const [name, setName] = useState("");
  const [application, setApplication] = useState<AppTarget>("Studentkalender");
  const [groupType, setGroupType] =
    useState<TargetGroupType>("Geography and Age");
  const [areaId, setAreaId] = useState<number>(DEFAULT_AREA_ID);
  const [radius, setRadius] = useState(25);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(26);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [csvRaw, setCsvRaw] = useState("");
  const [importedPhones, setImportedPhones] = useState<string[]>([]);
  const [csvInvalidEntries, setCsvInvalidEntries] = useState<string[]>([]);
  const [csvEmptyError, setCsvEmptyError] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    area?: string;
    radius?: string;
    minAge?: string;
    maxAge?: string;
    csv?: string;
  }>({});

  useEffect(() => {
    if (!open) return;
    setCsvInvalidEntries([]);
    setCsvEmptyError(false);
    setErrors({});
    if (editingGroup) {
      setName(editingGroup.name);
      setApplication(editingGroup.application);
      const resolvedGroupType: TargetGroupType =
        editingGroup.groupType === "Geography and Age" ||
        editingGroup.groupType === "Existing Users" ||
        editingGroup.groupType === "CSV Import"
          ? editingGroup.groupType
          : editingGroup.selectedUserIds?.length
          ? "Existing Users"
          : "Geography and Age";
      setGroupType(resolvedGroupType);
      setAreaId(editingGroup.areaId || DEFAULT_AREA_ID);
      setRadius(editingGroup.radius);
      setMinAge(editingGroup.minAge);
      setMaxAge(editingGroup.maxAge);
      setSelectedUserIds(editingGroup.selectedUserIds || []);
      setImportedPhones(editingGroup.importedPhones || []);
      setCsvRaw((editingGroup.importedPhones || []).join("\n"));
    } else {
      setName("");
      setApplication("Studentkalender");
      setGroupType("Geography and Age");
      setAreaId(DEFAULT_AREA_ID);
      setRadius(25);
      setMinAge(18);
      setMaxAge(26);
      setSelectedUserIds([]);
      setImportedPhones([]);
      setCsvRaw("");
    }
  }, [open, editingGroup]);

  const matchingUsers = useMemo(() => {
    return state.existingUsers.filter((u) => {
      if (application !== "Both Apps" && u.application !== application) {
        return false;
      }
      if (u.areaId !== areaId) {
        return false;
      }
      if (u.age < minAge || u.age > maxAge) {
        return false;
      }
      return true;
    });
  }, [state.existingUsers, application, areaId, minAge, maxAge]);

  const parsePhones = (text: string) => {
    const result = parseAndValidatePhoneList(text);
    setImportedPhones(result.validNumbers);
    setCsvInvalidEntries(result.invalidEntries.map((entry) => entry.value));
    if (result.validNumbers.length > 0) {
      setCsvEmptyError(false);
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvRaw(text);
    parsePhones(text);
  };

  const estimatedAudienceCount = useMemo(() => {
    const ageSpan = Math.max(1, maxAge - minAge + 1);
    const geoEstimate = Math.round(radius * 420 + ageSpan * 1850);
    if (groupType === "Geography and Age") {
      return geoEstimate;
    }
    if (groupType === "Existing Users") {
      return selectedUserIds.length * 1000;
    }
    return importedPhones.length;
  }, [
    groupType,
    radius,
    minAge,
    maxAge,
    selectedUserIds.length,
    importedPhones.length,
  ]);

  const toggleUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: {
      name?: string;
      area?: string;
      radius?: string;
      minAge?: string;
      maxAge?: string;
      csv?: string;
    } = {};

    if (!name.trim()) {
      nextErrors.name =
        lang === "no"
          ? `${t.targetGroups.groupName} er påkrevd.`
          : `${t.targetGroups.groupName} is required.`;
    }

    const areaCheck = validateAreaId(areaId);
    if (!areaCheck.valid || !areaCheck.areaId) {
      nextErrors.area = areaCheck.error || t.common.selectArea;
    }

    if (!radius || radius < 1 || radius > 500) {
      nextErrors.radius =
        lang === "no"
          ? "Radius må være mellom 1 og 500 km."
          : "Radius must be between 1 and 500 km.";
    }

    if (minAge < 13 || minAge > 65) {
      nextErrors.minAge =
        lang === "no"
          ? "Min alder må være mellom 13 og 65."
          : "Min Age must be between 13 and 65.";
    }

    if (maxAge < minAge || maxAge > 65) {
      nextErrors.maxAge =
        lang === "no"
          ? "Maks alder må være lik eller høyere enn min alder."
          : "Max Age must be greater than or equal to Min Age.";
    }

    if (groupType === "CSV Import") {
      if (csvInvalidEntries.length > 0) {
        nextErrors.csv = `${t.common.phoneValidationInvalidEntries} ${csvInvalidEntries.join(", ")}`;
      } else if (importedPhones.length === 0) {
        setCsvEmptyError(true);
        nextErrors.csv = t.targetGroups.form.csvEmptyError;
      } else {
        const phoneCheck = validatePhoneArray(importedPhones);
        if (!phoneCheck.valid) {
          nextErrors.csv = phoneCheck.error || t.common.phoneValidationNumeric;
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const resolvedAreaName = getAreaName(areaCheck.areaId!);
    const payload: TargetGroup = {
      id: editingGroup?.id || uid("tg"),
      name: name.trim(),
      application,
      groupType,
      areaId: areaCheck.areaId!,
      area: resolvedAreaName,
      radius: Number(radius),
      minAge: Number(minAge),
      maxAge: Number(maxAge),
      usersCount: estimatedAudienceCount,
      selectedUserIds:
        groupType === "Existing Users" ? selectedUserIds : undefined,
      importedPhones: groupType === "CSV Import" ? importedPhones : undefined,
      createdDate: editingGroup?.createdDate || "2026-12-23",
    };

    if (editingGroup) {
      updateTargetGroup(payload);
      showToast(
        lang === "no" ? "Målgruppe oppdatert" : "Target group updated",
        "success"
      );
    } else {
      addTargetGroup(payload);
      showToast(
        lang === "no" ? "Målgruppe opprettet" : "Target group created",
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
        editingGroup ? t.targetGroups.editGroup : t.targetGroups.createGroup
      }
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>{t.targetGroups.groupName} *</Label>
            <Input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder={
                lang === "no"
                  ? "Skriv inn målgruppenavn"
                  : "Enter target group name"
              }
              className={
                errors.name ? "border-red-400 focus:border-red-500" : ""
              }
            />
            {errors.name && (
              <p className="mt-1 text-[12px] text-red-500">{errors.name}</p>
            )}
          </div>

          <div>
            <Label>{t.common.application}</Label>
            <Select
              value={application}
              onValueChange={(val) => setApplication(val as AppTarget)}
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

          <div className="sm:col-span-2">
            <Label>{t.targetGroups.groupType}</Label>
            <div
              role="radiogroup"
              aria-label={t.targetGroups.groupType}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              {(
                [
                  ["Geography and Age", t.targetGroups.types.geoAge],
                  ["Existing Users", t.targetGroups.types.existingUsers],
                  ["CSV Import", t.targetGroups.types.csvImport],
                ] as [TargetGroupType, string][]
              ).map(([val, label]) => {
                const isSelected = groupType === val;
                return (
                  <label
                    key={val}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-[13px] font-semibold text-left cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]"
                        : "bg-white border-[#CBD5E1] text-[#26364D] hover:border-[#2563EB]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="targetGroupType"
                      value={val}
                      checked={isSelected}
                      onChange={() => setGroupType(val)}
                      className="w-4 h-4 accent-[#2563EB] cursor-pointer shrink-0"
                    />
                    <span className="leading-snug">{label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Existing Users Filter & Selection (shown before Area / City) */}
        {groupType === "Existing Users" && (
          <div className="p-4 rounded-2xl border border-[#E2E8F1] bg-[#F9FBFE] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold text-[#17243B]">
                  {t.targetGroups.form.matchingUsers} ({matchingUsers.length})
                </div>
                <div className="text-[12px] text-[#52627A]">
                  {t.targetGroups.form.filterExisting}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedUserIds(matchingUsers.map((u) => u.id))
                  }
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-[12px] font-semibold text-[#2563EB]"
                >
                  {t.targetGroups.form.selectAll}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedUserIds([])}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-[12px] font-semibold text-[#52627A]"
                >
                  {t.targetGroups.form.clearAll}
                </button>
              </div>
            </div>

            <div className="max-h-40 overflow-y-auto divide-y divide-[#E2E8F1] bg-white rounded-xl border border-[#E2E8F1]">
              {matchingUsers.length === 0 ? (
                <div className="p-3 text-[13px] text-[#52627A] text-center">
                  {t.common.noData}
                </div>
              ) : (
                matchingUsers.map((u) => (
                  <label
                    key={u.id}
                    className="flex items-center justify-between px-3 py-2 text-[13px] cursor-pointer hover:bg-[#F3F6FB]"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(u.id)}
                        onChange={() => toggleUser(u.id)}
                        className="rounded accent-[#2563EB]"
                      />
                      <span className="font-semibold text-[#17243B]">
                        {u.name}
                      </span>
                      <span className="text-[#52627A]">{u.phone}</span>
                    </div>
                    <span className="text-[#52627A]">
                      {u.area} · {u.age} yrs · {u.application}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>
        )}

        {/* CSV Import (shown before Area / City) */}
        {groupType === "CSV Import" && (
          <div className="p-4 rounded-2xl border border-[#E2E8F1] bg-[#F9FBFE] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#17243B]">
                {t.targetGroups.form.csvUpload}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const sample =
                      "4791122334\n4792233445\n4741122334\n4745566778\n4798877665";
                    setCsvRaw(sample);
                    parsePhones(sample);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white text-[12px] font-semibold text-[#2563EB]"
                >
                  {t.targetGroups.form.csvSample}
                </button>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[12px] font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  CSV
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleCsvUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <p className="text-[12px] text-[#52627A]">
              {t.targetGroups.form.csvHint}
            </p>
            <Textarea
              rows={3}
              value={csvRaw}
              onChange={(e) => {
                setCsvRaw(e.target.value);
                parsePhones(e.target.value);
              }}
              placeholder="4791234567, 4798765432"
              className="text-[13px]"
            />
            {csvInvalidEntries.length > 0 && (
              <Alert variant="destructive" className="p-2.5 text-[12px] font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {t.common.phoneValidationInvalidEntries}{" "}
                  <span className="font-semibold">
                    {csvInvalidEntries.join(", ")}
                  </span>
                </span>
              </Alert>
            )}
            {csvEmptyError && csvInvalidEntries.length === 0 && (
              <Alert variant="destructive" className="p-2.5 text-[12px] font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{t.targetGroups.form.csvEmptyError}</span>
              </Alert>
            )}
            <div className="text-[13px] font-semibold text-[#2563EB]">
              {t.targetGroups.form.importedCount}: {importedPhones.length}
            </div>
            {errors.csv && (
              <p className="mt-1 text-[12px] text-red-500">{errors.csv}</p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>{t.targetGroups.form.area}</Label>
            <AreaSearchSelect
              value={areaId}
              onChange={(selectedId) => {
                setAreaId(selectedId);
                if (errors.area) setErrors((prev) => ({ ...prev, area: undefined }));
              }}
              buttonClassName={
                errors.area ? "border-red-400 focus:border-red-500" : ""
              }
            />
            {errors.area && (
              <p className="mt-1 text-[12px] text-red-500">{errors.area}</p>
            )}
          </div>

          <div>
            <Label>{t.targetGroups.form.radiusKm}</Label>
            <Input
              type="number"
              min={1}
              max={500}
              value={radius}
              onChange={(e) => {
                setRadius(Number(e.target.value));
                if (errors.radius) setErrors((prev) => ({ ...prev, radius: undefined }));
              }}
              placeholder={lang === "no" ? "Skriv inn radius (km)" : "Enter radius (km)"}
              className={
                errors.radius ? "border-red-400 focus:border-red-500" : ""
              }
            />
            {errors.radius && (
              <p className="mt-1 text-[12px] text-red-500">{errors.radius}</p>
            )}
          </div>

          <div>
            <Label>{t.targetGroups.minAge}</Label>
            <Input
              type="number"
              min={13}
              max={65}
              value={minAge}
              onChange={(e) => {
                setMinAge(Number(e.target.value));
                if (errors.minAge) setErrors((prev) => ({ ...prev, minAge: undefined }));
              }}
              placeholder={lang === "no" ? "Skriv inn min alder" : "Enter min age"}
              className={
                errors.minAge ? "border-red-400 focus:border-red-500" : ""
              }
            />
            {errors.minAge && (
              <p className="mt-1 text-[12px] text-red-500">{errors.minAge}</p>
            )}
          </div>

          <div>
            <Label>{t.targetGroups.maxAge}</Label>
            <Input
              type="number"
              min={13}
              max={65}
              value={maxAge}
              onChange={(e) => {
                setMaxAge(Number(e.target.value));
                if (errors.maxAge) setErrors((prev) => ({ ...prev, maxAge: undefined }));
              }}
              placeholder={lang === "no" ? "Skriv inn maks alder" : "Enter max age"}
              className={
                errors.maxAge ? "border-red-400 focus:border-red-500" : ""
              }
            />
            {errors.maxAge && (
              <p className="mt-1 text-[12px] text-red-500">{errors.maxAge}</p>
            )}
          </div>
        </div>

        {/* Selected Audience Count Banner */}
        <Alert variant="info" className="items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E40AF]">
            <Users className="w-4 h-4" />
            <span>{t.targetGroups.form.estimatedAudience}</span>
          </div>
          <span className="text-base font-bold text-[#2563EB]">
            {formatNumber(estimatedAudienceCount, lang)}
          </span>
        </Alert>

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
