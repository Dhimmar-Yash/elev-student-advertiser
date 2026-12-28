"use client";

import React, { useMemo, useState } from "react";
import { Edit3, Layers, Plus, Search, Trash2 } from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Table, type TableColumn } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/empty-state";
import { AppTarget, TargetGroup } from "@/types/crm";
import { formatNumber } from "@/lib/utils";
import { resolveAreaFromLegacy } from "@/lib/areas";
import { TargetGroupModal } from "./TargetGroupModal";

const PAGE_SIZE = 10;

export function TargetGroupsView() {
  const {
    state,
    t,
    lang,
    openTargetGroupCampaigns,
    deleteTargetGroup,
    showToast,
  } = useCRMStore();

  const [search, setSearch] = useState("");
  const [appFilter, setAppFilter] = useState<"" | AppTarget>("");
  const [areaFilter, setAreaFilter] = useState<number | "ALL">("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<TargetGroup | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.targetGroups.filter((tg) => {
      if (
        q &&
        !tg.name.toLowerCase().includes(q) &&
        !tg.area.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (
        appFilter &&
        appFilter !== "Both Apps" &&
        tg.application !== appFilter &&
        tg.application !== "Both Apps"
      ) {
        return false;
      }
      if (areaFilter !== "ALL") {
        const tgAreaId =
          tg.areaId || resolveAreaFromLegacy(undefined, tg.area).areaId;
        if (tgAreaId !== areaFilter) {
          return false;
        }
      }
      return true;
    });
  }, [state.targetGroups, search, appFilter, areaFilter]);

  const linkedCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of state.campaigns) {
      if (c.targetGroupId) {
        map.set(c.targetGroupId, (map.get(c.targetGroupId) || 0) + 1);
      }
    }
    return map;
  }, [state.campaigns]);

  const getLinkedCampaignCount = (tgId: string) =>
    linkedCountMap.get(tgId) || 0;

  const columns = useMemo<TableColumn<TargetGroup>[]>(
    () => [
      {
        key: "name",
        header: t.targetGroups.groupName,
        sortable: true,
        sortValue: (tg) => tg.name,
        render: (tg) => (
          <>
            <div className="font-normal text-[#17243B]">{tg.name}</div>
            <div className="text-[12px] text-[#64748B] mt-0.5">
              {tg.groupType}
            </div>
          </>
        ),
      },
      {
        key: "application",
        header: t.common.application,
        sortable: true,
        sortValue: (tg) => tg.application,
        className: "whitespace-nowrap text-[#334155]",
        render: (tg) =>
          tg.application === "Both Apps"
            ? t.common.bothApps
            : tg.application === "Studentkalender"
            ? t.common.studentkalender
            : t.common.elevkalender,
      },
      {
        key: "area",
        header: t.common.area,
        sortable: true,
        sortValue: (tg) => tg.area,
        className: "whitespace-nowrap",
        render: (tg) => tg.area,
      },
      {
        key: "usersCount",
        header: t.targetGroups.usersCount,
        sortable: true,
        sortValue: (tg) => tg.usersCount,
        className: "whitespace-nowrap font-normal text-[#334155]",
        render: (tg) => formatNumber(tg.usersCount, lang),
      },
      {
        key: "radius",
        header: t.targetGroups.radius,
        sortable: true,
        sortValue: (tg) => tg.radius,
        className: "whitespace-nowrap",
        render: (tg) => `${tg.radius} km`,
      },
      {
        key: "minAge",
        header: t.targetGroups.minAge,
        sortable: true,
        sortValue: (tg) => tg.minAge,
        className: "whitespace-nowrap",
        render: (tg) => tg.minAge,
      },
      {
        key: "maxAge",
        header: t.targetGroups.maxAge,
        sortable: true,
        sortValue: (tg) => tg.maxAge,
        className: "whitespace-nowrap",
        render: (tg) => tg.maxAge,
      },
      {
        key: "campaigns",
        header: lang === "no" ? "Kampanjer" : "Campaigns",
        sortable: true,
        sortValue: (tg) => linkedCountMap.get(tg.id) || 0,
        className: "whitespace-nowrap",
        render: (tg) => {
          const linkedCount = linkedCountMap.get(tg.id) || 0;
          return (
            <button
              type="button"
              onClick={() => openTargetGroupCampaigns(tg.id)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-normal text-[#334155] hover:bg-[#EFF6FF] hover:text-[#2563EB] transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-[#64748B]" />
              {t.targetGroups.showCampaigns} ({linkedCount})
            </button>
          );
        },
      },
    ],
    [lang, linkedCountMap, openTargetGroupCampaigns, t]
  );

  const handleDelete = (tg: TargetGroup) => {
    const linked = getLinkedCampaignCount(tg.id);
    if (linked > 0) {
      showToast(t.targetGroups.deleteBlocked, "error");
      return;
    }
    if (window.confirm(t.common.confirmDelete)) {
      const ok = deleteTargetGroup(tg.id);
      if (!ok) {
        showToast(t.targetGroups.deleteBlocked, "error");
      } else {
        showToast(
          lang === "no" ? "Målgruppe slettet" : "Target group deleted",
          "info"
        );
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="crm-page-title">{t.targetGroups.title}</h1>
          <p className="crm-page-subtitle mt-0.5">{t.targetGroups.subtitle}</p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditingGroup(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          {t.targetGroups.createGroup}
        </Button>
      </div>

      {/* Unified Filters & Table Card */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="relative w-full md:max-w-[340px]">
            <Search className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              placeholder={t.targetGroups.searchPlaceholder}
              className="pl-10 h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)] focus:shadow-[0_3px_12px_rgba(37,99,235,0.12)]"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <div className="w-full sm:w-[190px]">
              <Select
                value={appFilter}
                onValueChange={(val) => setAppFilter(val as AppTarget)}
              >
                <SelectTrigger className="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]">
                  <SelectValue placeholder={t.common.application} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Both Apps">{t.common.bothApps}</SelectItem>
                  <SelectItem value="Studentkalender">
                    {t.common.studentkalender}
                  </SelectItem>
                  <SelectItem value="Elevkalender">
                    {t.common.elevkalender}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="w-full sm:w-[210px]">
              <AreaSearchSelect
                allowAll
                allLabel={t.common.area}
                value={areaFilter}
                onChange={(val) => {
                  setAreaFilter(val);
                }}
                buttonClassName="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]"
              />
            </div>
          </div>
        </div>

        <Table<TargetGroup>
          columns={columns}
          data={filtered}
          rowKey={(tg) => tg.id}
          pageSize={PAGE_SIZE}
          defaultSortKey="name"
          defaultSortDir="asc"
          actionsHeader={t.common.actions}
          emptyContent={<EmptyState message={t.common.noData} />}
          renderActions={(tg) => {
            const linkedCount = getLinkedCampaignCount(tg.id);
            return (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroup(tg);
                    setModalOpen(true);
                  }}
                  className="p-1.5 rounded-lg text-[#52627A] hover:bg-[#F1F5F9] hover:text-[#17243B] transition-colors"
                  title={t.common.edit}
                  aria-label={t.common.edit}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(tg)}
                  className={`p-1.5 rounded-lg transition-colors ${
                    linkedCount > 0
                      ? "text-[#94A3B8] cursor-not-allowed"
                      : "text-[#52627A] hover:bg-red-50 hover:text-red-600"
                  }`}
                  title={
                    linkedCount > 0
                      ? t.targetGroups.deleteBlocked
                      : t.common.delete
                  }
                  aria-label={
                    linkedCount > 0
                      ? t.targetGroups.deleteBlocked
                      : t.common.delete
                  }
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          }}
        />
      </Card>

      <TargetGroupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingGroup={editingGroup}
      />
    </div>
  );
}
