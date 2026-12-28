"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { Campaign } from "@/types/crm";
import { formatCurrency, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 10;

type TargetGroupCampaignSortKey =
  | "name"
  | "area"
  | "platform"
  | "offer"
  | "createdDate"
  | "startDate"
  | "endDate"
  | "budget"
  | "clicks"
  | "views"
  | "status";

const TG_CAMPAIGN_SORT_COLUMNS: Record<
  TargetGroupCampaignSortKey,
  SortColumnDef<Campaign>
> = {
  name: { type: "text", getValue: (c) => c.name },
  area: { type: "text", getValue: (c) => c.area },
  platform: { type: "text", getValue: (c) => c.platforms.join(", ") },
  offer: { type: "text", getValue: (c) => c.offer },
  createdDate: { type: "date", getValue: (c) => c.createdDate },
  startDate: { type: "date", getValue: (c) => c.startDate },
  endDate: { type: "date", getValue: (c) => c.endDate },
  budget: { type: "number", getValue: (c) => c.budget },
  clicks: { type: "number", getValue: (c) => c.clicks },
  views: { type: "number", getValue: (c) => c.views },
  status: { type: "status", getValue: (c) => c.status },
};

export function TargetGroupCampaignsView({
  targetGroupId,
  onBack,
}: {
  targetGroupId: string;
  onBack: () => void;
}) {
  const { state, t, lang, openCampaignDetails } = useCRM();
  const [page, setPage] = useState(1);

  const group = state.targetGroups.find((tg) => tg.id === targetGroupId);
  const campaigns = useMemo(
    () => state.campaigns.filter((c) => c.targetGroupId === targetGroupId),
    [state.campaigns, targetGroupId]
  );

  const {
    sortedItems: sortedCampaigns,
    sortConfig,
    toggleSort,
  } = useTableSort(campaigns, TG_CAMPAIGN_SORT_COLUMNS);

  const handleSort = (key: TargetGroupCampaignSortKey) => {
    toggleSort(key);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(sortedCampaigns.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCampaigns = sortedCampaigns.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onBack}
          className="mt-0.5 shrink-0"
          aria-label={t.common.back}
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="crm-page-title">
              {t.targetGroups.campaignsByGroup.title}:{" "}
              {group?.name || "—"}
            </h1>
            {group && <AppBadge app={group.application} />}
          </div>
          {group && (
            <p className="text-[13px] font-medium text-[#52627A] mt-1">
              {group.groupType} · {group.area} ({group.radius} km) ·{" "}
              {group.minAge}–{group.maxAge} yrs ·{" "}
              {formatNumber(group.usersCount, lang)} users
            </p>
          )}
        </div>
      </div>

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
                label={t.common.area}
                sortKey="area"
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
                label={t.carousels.coupon}
                sortKey="offer"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.createdDate}
                sortKey="createdDate"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.startDate}
                sortKey="startDate"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.endDate}
                sortKey="endDate"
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
                label={t.common.clicks}
                sortKey="clicks"
                sortConfig={sortConfig}
                onSort={handleSort}
              />
              <SortableHeader
                label={t.common.views}
                sortKey="views"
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
            {paginatedCampaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="p-0">
                  <EmptyState message={t.targetGroups.campaignsByGroup.noCampaigns} />
                </TableCell>
              </TableRow>
            ) : (
              paginatedCampaigns.map((c) => (
                <TableRow
                  key={c.id}
                  onClick={() => openCampaignDetails(c.slug)}
                  className="cursor-pointer"
                >
                  <TableCell className="font-semibold">
                    <Link
                      href={`/campaigns/${c.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-[#17243B] hover:text-[#2563EB]"
                    >
                      {c.name}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{c.area}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {c.platforms.map((p) => (
                        <PlatformBadge key={p} platform={p} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-[13px] text-[#2563EB] font-semibold">
                    {c.offer || "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[13px] text-[#52627A]">
                    {c.createdDate}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[13px]">
                    {c.startDate}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[13px]">
                    {c.endDate}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium">
                    {formatCurrency(c.budget, lang)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatNumber(c.clicks, lang)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatNumber(c.views, lang)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} />
                  </TableCell>
                </TableRow>
              ))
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
    </div>
  );
}
