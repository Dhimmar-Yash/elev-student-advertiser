"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Download,
  Plus,
  Search,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import AreaSearchSelect from "@/components/ui/AreaSearchSelect";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { AppTarget, Campaign, CampaignStatus, Platform } from "@/types/crm";
import { downloadCSV, formatCurrency } from "@/lib/utils";
import {
  AddEditCampaignModal,
  ScheduleCampaignModal,
} from "./CampaignModals";

const PAGE_SIZE = 10;
const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];

type CampaignSortKey =
  | "name"
  | "application"
  | "platform"
  | "adCount"
  | "status"
  | "budget"
  | "consumption"
  | "remaining"
  | "used";

export function CampaignsView() {
  const {
    state,
    t,
    lang,
    openCampaignDetails,
  } = useCRM();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | CampaignStatus>(
    "All"
  );
  const [appFilter, setAppFilter] = useState<"All" | AppTarget>("All");
  const [platformFilter, setPlatformFilter] = useState<"All" | Platform>("All");
  const [areaFilter, setAreaFilter] = useState<number | "ALL">("ALL");
  const [page, setPage] = useState(1);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  const filtered = useMemo(() => {
    return state.campaigns.filter((c) => {
      if (
        search.trim() &&
        !c.name.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      if (statusFilter !== "All" && c.status !== statusFilter) {
        return false;
      }
      if (
        appFilter !== "All" &&
        c.application !== appFilter &&
        (appFilter === "Both Apps" || c.application !== "Both Apps")
      ) {
        return false;
      }
      if (platformFilter !== "All" && !c.platforms.includes(platformFilter)) {
        return false;
      }
      if (areaFilter !== "ALL" && c.areaId !== areaFilter) {
        return false;
      }
      return true;
    });
  }, [state.campaigns, search, statusFilter, appFilter, platformFilter, areaFilter]);

  const adCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const ad of state.ads) {
      map.set(ad.campaignId, (map.get(ad.campaignId) || 0) + 1);
    }
    return map;
  }, [state.ads]);

  const sortColumns = useMemo<Record<CampaignSortKey, SortColumnDef<Campaign>>>(
    () => ({
      name: { type: "text", getValue: (c) => c.name },
      application: { type: "text", getValue: (c) => c.application },
      platform: { type: "text", getValue: (c) => c.platforms.join(", ") },
      adCount: { type: "number", getValue: (c) => adCountMap.get(c.id) || 0 },
      status: { type: "status", getValue: (c) => c.status },
      budget: { type: "number", getValue: (c) => c.budget },
      consumption: { type: "number", getValue: (c) => c.consumption },
      remaining: {
        type: "number",
        getValue: (c) => Math.max(0, c.budget - c.consumption),
      },
      used: {
        type: "number",
        getValue: (c) => (c.budget > 0 ? (c.consumption / c.budget) * 100 : 0),
      },
    }),
    [adCountMap]
  );

  const {
    sortedItems: sortedCampaigns,
    sortConfig,
    toggleSort,
  } = useTableSort(filtered, sortColumns);

  const handleSort = (key: CampaignSortKey) => {
    toggleSort(key);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(sortedCampaigns.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = sortedCampaigns.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const getAdCount = (campaignId: string) => adCountMap.get(campaignId) || 0;

  const handleExportCSV = () => {
    const headers = [
      t.dashboard.campaignName,
      t.common.application,
      t.campaigns.adCount,
      t.common.platforms,
      t.common.budget,
      t.common.consumption,
      t.common.remainingBudget,
      t.campaigns.used,
      t.common.status,
    ];
    const rows = sortedCampaigns.map((c) => {
      const remaining = Math.max(0, c.budget - c.consumption);
      const usedPct = c.budget > 0 ? Math.round((c.consumption / c.budget) * 100) : 0;
      return [
        c.name,
        c.application,
        getAdCount(c.id),
        c.platforms.join(", "),
        c.budget,
        c.consumption,
        remaining,
        `${usedPct}%`,
        c.status,
      ];
    });
    downloadCSV("campaigns-budget.csv", headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="crm-page-title">{t.campaigns.title}</h1>
          <p className="crm-page-subtitle">{t.campaigns.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCSV}
          >
            <Download className="w-4 h-4" />
            {t.campaigns.exportCampaigns}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setScheduleModalOpen(true)}
            className="border-[#2563EB] text-[#2563EB] hover:bg-[#EFF6FF]"
          >
            <CalendarClock className="w-4 h-4" />
            {t.campaigns.scheduleCampaign}
          </Button>
          <Button
            type="button"
            onClick={() => {
              setEditingCampaign(null);
              setAddModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            {t.campaigns.addCampaign}
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.campaigns.searchPlaceholder}
              className="pl-10"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val as "All" | CampaignStatus);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">{t.common.allStatuses}</SelectItem>
              <SelectItem value="Active">{t.common.active}</SelectItem>
              <SelectItem value="Paused">{t.common.paused}</SelectItem>
              <SelectItem value="Draft">{t.common.draft}</SelectItem>
              <SelectItem value="Scheduled">{t.common.scheduled}</SelectItem>
              <SelectItem value="Completed">{t.common.completed}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={appFilter}
            onValueChange={(val) => {
              setAppFilter(val as "All" | AppTarget);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">{t.common.all} ({t.common.application})</SelectItem>
              <SelectItem value="Studentkalender">{t.common.studentkalender}</SelectItem>
              <SelectItem value="Elevkalender">{t.common.elevkalender}</SelectItem>
              <SelectItem value="Both Apps">{t.common.bothApps}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={platformFilter}
            onValueChange={(val) => {
              setPlatformFilter(val as "All" | Platform);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">{t.common.allPlatforms}</SelectItem>
              {PLATFORMS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <AreaSearchSelect
            allowAll
            value={areaFilter}
            onChange={(val) => {
              setAreaFilter(val);
              setPage(1);
            }}
          />
        </div>
      </Card>

      {/* Table */}
      <Card className="p-5">
        <Table>
          <TableHeader>
            <TableRow className="crm-thead-row">
              <SortableHeader
                label={t.dashboard.campaignName}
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
                label={t.common.platform}
                sortKey="platform"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.campaigns.adCount}
                sortKey="adCount"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.budget}
                sortKey="budget"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.consumption}
                sortKey="consumption"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.remainingBudget}
                sortKey="remaining"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.campaigns.used}
                sortKey="used"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.status}
                sortKey="status"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="p-0">
                  <EmptyState message={t.common.noData} />
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((c) => {
                const adCount = getAdCount(c.id);
                const remaining = Math.max(0, c.budget - c.consumption);
                const usedPct =
                  c.budget > 0
                    ? Math.min(100, Math.round((c.consumption / c.budget) * 100))
                    : 0;

                return (
                  <TableRow
                    key={c.id}
                    onClick={() => openCampaignDetails(c.slug)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <Link
                        href={`/campaigns/${c.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-[#17243B] hover:text-[#2563EB] text-left block"
                      >
                        {c.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <AppBadge app={c.application} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {c.platforms.map((p) => (
                          <PlatformBadge key={p} platform={p} />
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold">{adCount}</TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      {formatCurrency(c.budget, lang)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      {formatCurrency(c.consumption, lang)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      {formatCurrency(remaining, lang)}
                    </TableCell>
                    <TableCell className="min-w-[120px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-[#E2E8F1] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#2563EB] rounded-full"
                            style={{ width: `${usedPct}%` }}
                          />
                        </div>
                        <span className="text-[13px] font-semibold text-[#17243B] w-9 text-right">
                          {usedPct}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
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
          total={sortedCampaigns.length}
          onPageChange={setPage}
        />
      </Card>

      <AddEditCampaignModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        editingCampaign={editingCampaign}
      />

      <ScheduleCampaignModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
      />
    </div>
  );
}
