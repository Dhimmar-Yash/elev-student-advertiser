"use client";

import React, { useMemo, useState } from "react";
import { Edit3, Layers, Plus, Search, Trash2 } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { AppBadge } from "@/components/ui/Badge";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/Pagination";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { SortColumnDef, useTableSort } from "@/hooks/useTableSort";
import { AppTarget, TargetGroup } from "@/types/crm";
import { formatNumber } from "@/lib/utils";
import { resolveAreaFromLegacy } from "@/lib/areas";
import { TargetGroupModal } from "./TargetGroupModal";

const PAGE_SIZE = 10;

type TargetGroupSortKey =
  | "name"
  | "application"
  | "area"
  | "usersCount"
  | "radius"
  | "minAge"
  | "maxAge";

const TARGET_GROUP_SORT_COLUMNS: Record<
  TargetGroupSortKey,
  SortColumnDef<TargetGroup>
> = {
  name: { type: "text", getValue: (tg) => tg.name },
  application: { type: "text", getValue: (tg) => tg.application },
  area: { type: "text", getValue: (tg) => tg.area },
  usersCount: { type: "number", getValue: (tg) => tg.usersCount },
  radius: { type: "number", getValue: (tg) => tg.radius },
  minAge: { type: "number", getValue: (tg) => tg.minAge },
  maxAge: { type: "number", getValue: (tg) => tg.maxAge },
};

export function TargetGroupsView() {
  const {
    state,
    t,
    lang,
    openTargetGroupCampaigns,
    deleteTargetGroup,
    showToast,
  } = useCRM();

  const [search, setSearch] = useState("");
  const [appFilter, setAppFilter] = useState<AppTarget>("Both Apps");
  const [areaFilter, setAreaFilter] = useState<number | "ALL">("ALL");
  const [page, setPage] = useState(1);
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

  const {
    sortedItems: sortedGroups,
    sortConfig,
    toggleSort,
  } = useTableSort<TargetGroup, TargetGroupSortKey>(
    filtered,
    TARGET_GROUP_SORT_COLUMNS,
    {
      key: "name",
      direction: "asc",
    }
  );

  const handleSort = (key: TargetGroupSortKey) => {
    toggleSort(key);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(sortedGroups.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedGroups = sortedGroups.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const getLinkedCampaignCount = (tgId: string) =>
    state.campaigns.filter((c) => c.targetGroupId === tgId).length;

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="crm-page-title">{t.targetGroups.title}</h1>
          <p className="crm-page-subtitle">{t.targetGroups.subtitle}</p>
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

      {/* Search, Application & Area Filters */}
      <Card className="p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t.targetGroups.searchPlaceholder}
            className="pl-10"
          />
        </div>

        <div className="hidden sm:block h-7 w-px bg-[#E2E8F1]" />

        <Tabs
          value={appFilter}
          onValueChange={(val) => {
            setAppFilter(val as AppTarget);
            setPage(1);
          }}
          className="w-auto"
        >
          <TabsList className="bg-transparent border-0 p-0 gap-1.5">
            {(["Both Apps", "Studentkalender", "Elevkalender"] as AppTarget[]).map(
              (app) => {
                const label =
                  app === "Both Apps"
                    ? t.common.bothApps
                    : app === "Studentkalender"
                    ? t.common.studentkalender
                    : t.common.elevkalender;
                return (
                  <TabsTrigger key={app} value={app} className="px-4 py-2 rounded-xl">
                    {label}
                  </TabsTrigger>
                );
              }
            )}
          </TabsList>
        </Tabs>

        <div className="hidden sm:block h-7 w-px bg-[#E2E8F1]" />

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <span className="text-[13px] font-semibold text-[#52627A] whitespace-nowrap">
            {t.common.area}:
          </span>
          <div className="w-full sm:w-64">
            <AreaSearchSelect
              allowAll
              value={areaFilter}
              onChange={(val) => {
                setAreaFilter(val);
                setPage(1);
              }}
            />
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="p-5">
        <Table>
          <TableHeader>
            <TableRow className="crm-thead-row">
              <SortableHeader
                label={t.targetGroups.groupName}
                sortKey="name"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.application}
                sortKey="application"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.area}
                sortKey="area"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.targetGroups.usersCount}
                sortKey="usersCount"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.targetGroups.radius}
                sortKey="radius"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.targetGroups.minAge}
                sortKey="minAge"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.targetGroups.maxAge}
                sortKey="maxAge"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <th className="crm-th text-right">{t.common.actions}</th>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedGroups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="p-0">
                  <EmptyState message={t.common.noData} />
                </TableCell>
              </TableRow>
            ) : (
              paginatedGroups.map((tg) => {
                const linkedCount = getLinkedCampaignCount(tg.id);
                return (
                  <TableRow key={tg.id}>
                    <TableCell>
                      <div className="font-semibold text-[#17243B]">
                        {tg.name}
                      </div>
                      <div className="text-[12px] font-medium text-[#52627A] mt-0.5">
                        {tg.groupType}
                      </div>
                    </TableCell>
                    <TableCell>
                      <AppBadge app={tg.application} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{tg.area}</TableCell>
                    <TableCell className="font-semibold whitespace-nowrap">
                      {formatNumber(tg.usersCount, lang)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {tg.radius} km
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{tg.minAge}</TableCell>
                    <TableCell className="whitespace-nowrap">{tg.maxAge}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openTargetGroupCampaigns(tg.id)}
                          className="hover:border-[#2563EB] hover:text-[#2563EB]"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          {t.targetGroups.showCampaigns} ({linkedCount})
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingGroup(tg);
                            setModalOpen(true);
                          }}
                          className="px-2 hover:border-[#2563EB] hover:text-[#2563EB]"
                          title={t.common.edit}
                        >
                          <Edit3 className="w-4 h-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(tg)}
                          className={`px-2 ${
                            linkedCount > 0
                              ? "border-[#E2E8F1] bg-[#F1F5F9] text-[#71809A] cursor-not-allowed"
                              : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          }`}
                          title={
                            linkedCount > 0
                              ? t.targetGroups.deleteBlocked
                              : t.common.delete
                          }
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <Pagination
          page={safePage}
          pageSize={PAGE_SIZE}
          total={sortedGroups.length}
          onPageChange={setPage}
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
