"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCRMStore } from "@/hooks/useCRMStore";
import { AppBadge, PlatformBadge, StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Table, type TableColumn } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/empty-state";
import type { Campaign } from "@/types/crm";
import { formatCurrency, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 10;

export function TargetGroupCampaignsView({
  targetGroupId,
  onBack,
}: {
  targetGroupId: string;
  onBack: () => void;
}) {
  const { state, t, lang, openCampaignDetails } = useCRMStore();

  const group = state.targetGroups.find((tg) => tg.id === targetGroupId);
  const campaigns = useMemo(
    () => state.campaigns.filter((c) => c.targetGroupId === targetGroupId),
    [state.campaigns, targetGroupId]
  );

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
            className="font-semibold text-[#17243B] hover:text-[#2563EB]"
          >
            {c.name}
          </Link>
        ),
      },
      {
        key: "area",
        header: t.common.area,
        sortable: true,
        sortValue: (c) => c.area,
        className: "whitespace-nowrap",
        render: (c) => c.area,
      },
      {
        key: "platform",
        header: t.common.platform,
        sortable: true,
        sortValue: (c) => c.platforms.join(", "),
        render: (c) => (
          <div className="flex flex-wrap gap-1">
            {c.platforms.map((p) => (
              <PlatformBadge key={p} platform={p} />
            ))}
          </div>
        ),
      },
      {
        key: "offer",
        header: t.carousels.coupon,
        sortable: true,
        sortValue: (c) => c.offer,
        className: "text-[13px] text-[#2563EB] font-semibold",
        render: (c) => c.offer || "—",
      },
      {
        key: "createdDate",
        header: t.common.createdDate,
        sortable: true,
        sortValue: (c) => c.createdDate,
        className: "whitespace-nowrap text-[13px] text-[#52627A]",
        render: (c) => c.createdDate,
      },
      {
        key: "startDate",
        header: t.common.startDate,
        sortable: true,
        sortValue: (c) => c.startDate,
        className: "whitespace-nowrap text-[13px]",
        render: (c) => c.startDate,
      },
      {
        key: "endDate",
        header: t.common.endDate,
        sortable: true,
        sortValue: (c) => c.endDate,
        className: "whitespace-nowrap text-[13px]",
        render: (c) => c.endDate,
      },
      {
        key: "budget",
        header: t.common.budget,
        sortable: true,
        sortValue: (c) => c.budget,
        className: "whitespace-nowrap font-medium",
        render: (c) => formatCurrency(c.budget, lang),
      },
      {
        key: "clicks",
        header: t.common.clicks,
        sortable: true,
        sortValue: (c) => c.clicks,
        className: "whitespace-nowrap",
        render: (c) => formatNumber(c.clicks, lang),
      },
      {
        key: "views",
        header: t.common.views,
        sortable: true,
        sortValue: (c) => c.views,
        className: "whitespace-nowrap",
        render: (c) => formatNumber(c.views, lang),
      },
      {
        key: "status",
        header: t.common.status,
        sortable: true,
        sortValue: (c) => c.status,
        render: (c) => <StatusBadge status={c.status} />,
      },
    ],
    [lang, t]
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
        <Table<Campaign>
          columns={columns}
          data={campaigns}
          rowKey={(c) => c.id}
          pageSize={PAGE_SIZE}
          onRowClick={(c) => openCampaignDetails(c.slug)}
          emptyContent={
            <EmptyState message={t.targetGroups.campaignsByGroup.noCampaigns} />
          }
        />
      </Card>
    </div>
  );
}
