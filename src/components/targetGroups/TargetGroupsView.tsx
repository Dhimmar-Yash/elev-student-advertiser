"use client";

import React, { useMemo, useState } from "react";
import { Edit3, Layers, Plus, Search, Trash2 } from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { AppBadge } from "@/components/ui/Badge";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  const [appFilter, setAppFilter] = useState<AppTarget>("Both Apps");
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

  const getLinkedCampaignCount = (tgId: string) =>
    state.campaigns.filter((c) => c.targetGroupId === tgId).length;

  const columns = useMemo<TableColumn<TargetGroup>[]>(
    () => [
      {
        key: "name",
        header: t.targetGroups.groupName,
        sortable: true,
        sortValue: (tg) => tg.name,
        render: (tg) => (
          <>
            <div className="font-semibold text-[#17243B]">{tg.name}</div>
            <div className="text-[12px] font-medium text-[#52627A] mt-0.5">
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
        render: (tg) => <AppBadge app={tg.application} />,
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
        className: "font-semibold whitespace-nowrap",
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
    ],
    [lang, t]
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
              }}
            />
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="p-5">
        <Table<TargetGroup>
          columns={columns}
          data={filtered}
          rowKey={(tg) => tg.id}
          pageSize={PAGE_SIZE}
          defaultSortKey="name"
          defaultSortDir="asc"
          actionsHeader={t.common.actions}
          actionsHeaderClassName="text-right"
          emptyContent={<EmptyState message={t.common.noData} />}
          renderActions={(tg) => {
            const linkedCount = getLinkedCampaignCount(tg.id);
            return (
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openTargetGroupCampaigns(tg.id)}
                  className="h-8 hover:border-[#2563EB] hover:text-[#2563EB]"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {t.targetGroups.showCampaigns} ({linkedCount})
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    setEditingGroup(tg);
                    setModalOpen(true);
                  }}
                  className="h-8 w-8 rounded-lg text-[#52627A] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                  title={t.common.edit}
                  aria-label={t.common.edit}
                >
                  <Edit3 className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleDelete(tg)}
                  className={`h-8 w-8 rounded-lg ${
                    linkedCount > 0
                      ? "border-[#E2E8F1] bg-[#F1F5F9] text-[#94A3B8] hover:bg-[#F1F5F9] cursor-not-allowed"
                      : "border-red-200 bg-red-50 text-red-600 hover:border-red-300 hover:bg-red-100 hover:text-red-700"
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
                </Button>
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
