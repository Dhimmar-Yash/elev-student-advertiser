"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Download,
  Plus,
  Search,
} from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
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
import { AppTarget, Campaign, CampaignStatus, Platform } from "@/types/crm";
import { downloadCSV, formatCurrency } from "@/lib/utils";
import {
  AddEditCampaignModal,
  ScheduleCampaignModal,
} from "./CampaignModals";

const PAGE_SIZE = 10;
const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];

export function CampaignsView() {
  const {
    state,
    t,
    lang,
    openCampaignDetails,
  } = useCRMStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | CampaignStatus>(
    "All"
  );
  const [appFilter, setAppFilter] = useState<"All" | AppTarget>("All");
  const [platformFilter, setPlatformFilter] = useState<"All" | Platform>("All");
  const [areaFilter, setAreaFilter] = useState<number | "ALL">("ALL");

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

  const getAdCount = (campaignId: string) => adCountMap.get(campaignId) || 0;

  const columns = useMemo<TableColumn<Campaign>[]>(
    () => [
      {
        key: "name",
        header: t.dashboard.campaignName,
        sortable: true,
        sortValue: (c) => c.name,
        render: (c) => (
          <Link
            href={`/campaigns/${c.slug}`}
            onClick={(e) => e.stopPropagation()}
            className="font-normal text-[#17243B] hover:text-[#2563EB] text-left block"
          >
            {c.name}
          </Link>
        ),
      },
      {
        key: "application",
        header: t.common.application,
        sortable: true,
        sortValue: (c) => c.application,
        render: (c) => <AppBadge app={c.application} />,
      },
      {
        key: "platform",
        header: t.common.platform,
        sortable: true,
        sortValue: (c) => c.platforms.join(", "),
        render: (c) => (
          <span className="text-[13.5px] font-normal text-[#334155]">
            {c.platforms.join(", ")}
          </span>
        ),
      },
      {
        key: "adCount",
        header: t.campaigns.adCount,
        sortable: true,
        sortValue: (c) => adCountMap.get(c.id) || 0,
        className: "font-normal",
        render: (c) => adCountMap.get(c.id) || 0,
      },
      {
        key: "budget",
        header: t.common.budget,
        sortable: true,
        sortValue: (c) => c.budget,
        className: "whitespace-nowrap font-normal",
        render: (c) => formatCurrency(c.budget, lang),
      },
      {
        key: "consumption",
        header: t.common.consumption,
        sortable: true,
        sortValue: (c) => c.consumption,
        className: "whitespace-nowrap font-normal",
        render: (c) => formatCurrency(c.consumption, lang),
      },
      {
        key: "remaining",
        header: t.common.remainingBudget,
        sortable: true,
        sortValue: (c) => Math.max(0, c.budget - c.consumption),
        className: "whitespace-nowrap font-normal",
        render: (c) => formatCurrency(Math.max(0, c.budget - c.consumption), lang),
      },
      {
        key: "used",
        header: t.campaigns.used,
        sortable: true,
        sortValue: (c) => (c.budget > 0 ? (c.consumption / c.budget) * 100 : 0),
        className: "min-w-[120px]",
        render: (c) => {
          const usedPct =
            c.budget > 0
              ? Math.min(100, Math.round((c.consumption / c.budget) * 100))
              : 0;
          return (
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 bg-[#E2E8F1] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] rounded-full"
                  style={{ width: `${usedPct}%` }}
                />
              </div>
              <span className="text-[13px] font-normal text-[#334155] w-9 text-right">
                {usedPct}%
              </span>
            </div>
          );
        },
      },
      {
        key: "status",
        header: t.common.status,
        sortable: true,
        sortValue: (c) => c.status,
        render: (c) => <StatusBadge status={c.status} />,
      },
    ],
    [adCountMap, lang, t]
  );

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
    const rows = filtered.map((c) => {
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
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h1 className="crm-page-title">{t.campaigns.title}</h1>
          <p className="crm-page-subtitle mt-0.5">{t.campaigns.subtitle}</p>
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

      {/* Unified Filters & Table Card */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#52627A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              placeholder={t.campaigns.searchPlaceholder}
              className="pl-10 h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)] focus:shadow-[0_3px_12px_rgba(37,99,235,0.12)]"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val as "All" | CampaignStatus);
            }}
          >
            <SelectTrigger className="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]">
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
            }}
          >
            <SelectTrigger className="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]">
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
            }}
          >
            <SelectTrigger className="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]">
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
            }}
            buttonClassName="h-10 bg-white border-[#EEF2F7] rounded-xl shadow-[0_2px_10px_rgba(16,30,54,0.07)]"
          />
        </div>

        <Table<Campaign>
          columns={columns}
          data={filtered}
          rowKey={(c) => c.id}
          pageSize={PAGE_SIZE}
          onRowClick={(c) => openCampaignDetails(c.slug)}
          emptyContent={<EmptyState message={t.common.noData} />}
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
