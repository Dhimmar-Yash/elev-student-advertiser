"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Link2,
  Copy,
  FlaskConical,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/Pagination";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { AppBadge, Badge, PlatformBadge } from "@/components/ui/Badge";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTableSort } from "@/hooks/useTableSort";
import { AppTarget, Platform, TrackingLink } from "@/types/crm";

interface EnrichedTrackingLink extends TrackingLink {
  campaignName?: string;
  campaignSlug?: string;
  adTitle?: string;
  adSlug?: string;
  inAppAdClicks?: number;
}

interface TrackingLinksResponse {
  branchConfigured: boolean;
  deduplicatedWithInApp: boolean;
  links: EnrichedTrackingLink[];
  campaigns: {
    id: string;
    name: string;
    application: AppTarget;
    platforms: Platform[];
  }[];
  ads: {
    id: string;
    title: string;
    campaignId: string;
    applicationAudience: AppTarget;
    platforms: Platform[];
    deepLink: string;
  }[];
}

type SortKey =
  | "campaignId"
  | "adId"
  | "application"
  | "placement"
  | "inAppAdClicks"
  | "branchClicks";

const PAGE_SIZE = 10;

export function LinksTrackingView() {
  const { t, lang, showToast, setTrackingLinks } = useCRM();

  const [data, setData] = useState<TrackingLinksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");
  const [appFilter, setAppFilter] = useState("all");
  const [placementFilter, setPlacementFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [selectedAdId, setSelectedAdId] = useState("");
  const [selectedPlacement, setSelectedPlacement] =
    useState<Platform>("Instagram");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Test result modal state
  const [testedLink, setTestedLink] = useState<EnrichedTrackingLink | null>(
    null
  );

  const loadLinks = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/tracking-links", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error || "Failed to load tracking links.");
        setData(null);
      } else {
        setData(json as TrackingLinksResponse);
      }
    } catch {
      setErrorMsg("Unable to reach Links & Tracking API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLinks();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, appFilter, placementFilter]);

  const filteredLinks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.links || []).filter((link) => {
      if (appFilter !== "all" && link.application !== appFilter) return false;
      if (placementFilter !== "all" && link.placement !== placementFilter) {
        return false;
      }
      if (q) {
        const hay = [
          link.campaignId,
          link.campaignName || "",
          link.adId,
          link.adTitle || "",
          link.branchLink,
          link.destinationUrl,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data?.links, search, appFilter, placementFilter]);

  const { sortConfig, toggleSort, sortedItems } = useTableSort<
    EnrichedTrackingLink,
    SortKey
  >(filteredLinks, {
    campaignId: { type: "text", getValue: (l) => l.campaignName || l.campaignId },
    adId: { type: "text", getValue: (l) => l.adTitle || l.adId },
    application: { type: "text", getValue: (l) => l.application },
    placement: { type: "text", getValue: (l) => l.placement },
    inAppAdClicks: { type: "number", getValue: (l) => l.inAppAdClicks ?? 0 },
    branchClicks: { type: "number", getValue: (l) => l.branchClicks },
  });

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / PAGE_SIZE));
  const paginatedLinks = sortedItems.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast(t.linksTracking.copiedToast, "success");
    } catch {
      showToast(url, "info");
    }
  };

  const handleAutoGenerateAll = async () => {
    try {
      const res = await fetch("/api/tracking-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "auto_generate_all" }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json?.error || "Failed to generate links", "error");
        return;
      }
      if (json.links) {
        setTrackingLinks(json.links);
      }
      showToast(
        lang === "no"
          ? `${json.createdCount} nye sporingslenker generert`
          : `Auto-generated ${json.createdCount} new tracking link(s)`,
        "success"
      );
      await loadLinks();
    } catch {
      showToast("Network error while generating tracking links.", "error");
    }
  };

  const handleTestLink = async (link: EnrichedTrackingLink) => {
    try {
      const res = await fetch("/api/tracking-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test", linkId: link.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json?.error || "Failed to test tracking link", "error");
        return;
      }
      if (json.links) {
        setTrackingLinks(json.links);
      }
      await loadLinks();
      setTestedLink({ ...link, ...(json.link || {}) });
    } catch {
      showToast("Failed to test tracking link.", "error");
    }
  };

  const openCreateModal = () => {
    const firstCamp = data?.campaigns[0];
    const campId = firstCamp?.id || "";
    const matchingAds = (data?.ads || []).filter((a) => a.campaignId === campId);
    const firstAd = matchingAds[0];
    setSelectedCampaignId(campId);
    setSelectedAdId(firstAd?.id || "");
    setSelectedPlacement(firstAd?.platforms[0] || "Instagram");
    setDestinationUrl(firstAd?.deepLink || "");
    setFormError("");
    setCreateOpen(true);
  };

  const adsForSelectedCampaign = useMemo(
    () => (data?.ads || []).filter((a) => a.campaignId === selectedCampaignId),
    [data?.ads, selectedCampaignId]
  );

  const campaignSelectOptions = useMemo(
    () =>
      (data?.campaigns || []).map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: c.application,
      })),
    [data?.campaigns]
  );

  const adSelectOptions = useMemo(
    () =>
      adsForSelectedCampaign.map((a) => ({
        value: a.id,
        label: a.title,
        sublabel: a.platforms.join(", "),
      })),
    [adsForSelectedCampaign]
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/tracking-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          campaignId: selectedCampaignId,
          adId: selectedAdId,
          placement: selectedPlacement,
          destinationUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json?.error || "Failed to generate link.");
        return;
      }
      if (json.links) {
        setTrackingLinks(json.links);
      }
      setCreateOpen(false);
      showToast(
        lang === "no" ? "Sporingslenke lagret" : "Tracking link saved",
        "success"
      );
      await loadLinks();
    } catch {
      setFormError("Unable to save tracking link.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="crm-page-title flex items-center gap-2.5">
            <Link2 className="w-6 h-6 text-[#2563EB]" />
            <span>{t.linksTracking.title}</span>
          </h1>
          <p className="crm-page-subtitle">{t.linksTracking.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleAutoGenerateAll}
          >
            <RefreshCw className="w-4 h-4" />
            {t.linksTracking.autoGenerateAll}
          </Button>
          <Button type="button" onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            {t.linksTracking.generateNew}
          </Button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-[260px]">
            <Search className="w-4 h-4 text-[#71809A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === "no"
                  ? "Søk kampanje, annonse, URL..."
                  : "Search campaign, ad, URL..."
              }
              className="pl-10"
            />
          </div>

          <div className="w-full sm:w-[190px]">
            <Select value={appFilter} onValueChange={setAppFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.common.all}</SelectItem>
                <SelectItem value="Studentkalender">
                  {t.common.studentkalender}
                </SelectItem>
                <SelectItem value="Elevkalender">
                  {t.common.elevkalender}
                </SelectItem>
                <SelectItem value="Both Apps">{t.common.bothApps}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="w-full sm:w-[190px]">
            <Select value={placementFilter} onValueChange={setPlacementFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.common.allPlatforms}</SelectItem>
                <SelectItem value="Instagram">Instagram</SelectItem>
                <SelectItem value="Facebook">Facebook</SelectItem>
                <SelectItem value="Snapchat">Snapchat</SelectItem>
                <SelectItem value="TikTok">TikTok</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <Alert variant="destructive">
          <span className="font-medium">{errorMsg}</span>
        </Alert>
      )}

      {/* Tracking Links Table */}
      <Card className="p-4">
        <div className="crm-table-wrap">
          <table className="crm-table">
            <thead>
              <tr className="crm-thead-row">
                <SortableHeader
                  label={t.publishCalendar.campaign}
                  sortKey="campaignId"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableHeader
                  label={t.linksTracking.adLabel}
                  sortKey="adId"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableHeader
                  label={t.common.application}
                  sortKey="application"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableHeader
                  label={t.linksTracking.placement}
                  sortKey="placement"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <th className="crm-th">{t.linksTracking.destinationUrl}</th>
                <th className="crm-th">{t.linksTracking.branchLink}</th>
                <SortableHeader
                  label={t.linksTracking.inAppClicks}
                  sortKey="inAppAdClicks"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <SortableHeader
                  label={t.linksTracking.branchClicks}
                  sortKey="branchClicks"
                  sortConfig={sortConfig}
                  onSort={toggleSort}
                />
                <th className="crm-th" />
              </tr>
            </thead>
            <tbody>
              {!loading && paginatedLinks.length === 0 ? (
                <tr>
                  <td colSpan={9} className="crm-td text-center">
                    <EmptyState message={t.common.noData} />
                  </td>
                </tr>
              ) : (
                paginatedLinks.map((link) => (
                  <tr key={link.id}>
                    <td className="crm-td">
                      {link.campaignSlug ? (
                        <Link
                          href={`/campaigns/${link.campaignSlug}`}
                          className="font-semibold text-[#2563EB] hover:underline block"
                        >
                          {link.campaignName || link.campaignId}
                        </Link>
                      ) : (
                        <div className="font-semibold text-[#17243B]">
                          {link.campaignName || link.campaignId}
                        </div>
                      )}
                      <div className="text-[11px] font-mono text-[#71809A]">
                        ID: {link.campaignId}
                      </div>
                    </td>
                    <td className="crm-td">
                      {link.adSlug ? (
                        <Link
                          href={`/live-ads/${link.adSlug}`}
                          className="font-semibold text-[#17243B] hover:text-[#2563EB] block"
                        >
                          {link.adTitle || link.adId}
                        </Link>
                      ) : (
                        <div className="font-semibold text-[#17243B]">
                          {link.adTitle || link.adId}
                        </div>
                      )}
                      <div className="text-[11px] font-mono text-[#71809A]">
                        ID: {link.adId}
                      </div>
                    </td>
                    <td className="crm-td">
                      <AppBadge app={link.application} />
                    </td>
                    <td className="crm-td">
                      <PlatformBadge platform={link.placement} />
                    </td>
                    <td className="crm-td max-w-[190px]">
                      <span
                        title={link.destinationUrl}
                        className="block truncate font-mono text-[12px] text-[#52627A]"
                      >
                        {link.destinationUrl}
                      </span>
                    </td>
                    <td className="crm-td max-w-[230px]">
                      <span
                        title={link.branchLink}
                        className="block truncate font-mono text-[12px] font-semibold text-[#2563EB]"
                      >
                        {link.branchLink}
                      </span>
                      <div className="mt-1">
                        <Badge
                          variant={
                            link.linkMode === "branch_live"
                              ? "default"
                              : "secondary"
                          }
                          className="text-[10px] py-0 px-2"
                        >
                          {link.linkMode === "branch_live"
                            ? t.linksTracking.linkModeLive
                            : t.linksTracking.linkModePreview}
                        </Badge>
                      </div>
                    </td>
                    <td className="crm-td font-semibold text-[#17243B]">
                      {(link.inAppAdClicks ?? 0).toLocaleString()}
                    </td>
                    <td className="crm-td font-semibold text-purple-700">
                      {link.branchClicks.toLocaleString()}
                    </td>
                    <td className="crm-td whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopy(link.branchLink)}
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {t.linksTracking.copyLink}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleTestLink(link)}
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          {t.linksTracking.testLink}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={Math.min(page, totalPages)}
          pageSize={PAGE_SIZE}
          total={sortedItems.length}
          onPageChange={setPage}
        />
      </Card>

      {/* Create / Generate Link Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t.linksTracking.generateNew}
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <Alert variant="destructive" className="text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </Alert>
          )}

          <div>
            <Label>{t.publishCalendar.campaign}</Label>
            <SearchableSelect
              value={selectedCampaignId}
              onChange={(val) => {
                setSelectedCampaignId(val);
                const firstAd = (data?.ads || []).find(
                  (a) => a.campaignId === val
                );
                setSelectedAdId(firstAd?.id || "");
                setSelectedPlacement(firstAd?.platforms[0] || "Instagram");
                setDestinationUrl(firstAd?.deepLink || "");
              }}
              options={campaignSelectOptions}
              allowAll={false}
              searchPlaceholder={t.publishCalendar.searchCampaigns}
              emptyMessage={t.publishCalendar.noCampaignsFound}
              sortAsc
            />
          </div>

          <div>
            <Label>{t.linksTracking.adLabel}</Label>
            <SearchableSelect
              value={selectedAdId}
              onChange={(val) => {
                setSelectedAdId(val);
                const adObj = (data?.ads || []).find((a) => a.id === val);
                if (adObj) {
                  setSelectedPlacement(adObj.platforms[0] || "Instagram");
                  setDestinationUrl(adObj.deepLink);
                }
              }}
              options={adSelectOptions}
              allowAll={false}
              placeholder={t.linksTracking.selectAd}
              searchPlaceholder={
                lang === "no" ? "Søk etter annonse..." : "Search advertisements..."
              }
              emptyMessage={t.common.noData}
              sortAsc
            />
          </div>

          <div>
            <Label>{t.linksTracking.placement}</Label>
            <Select
              value={selectedPlacement}
              onValueChange={(val) => setSelectedPlacement(val as Platform)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Instagram">Instagram</SelectItem>
                <SelectItem value="Facebook">Facebook</SelectItem>
                <SelectItem value="Snapchat">Snapchat</SelectItem>
                <SelectItem value="TikTok">TikTok</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>{t.linksTracking.destinationUrl}</Label>
            <Input
              type="text"
              required
              value={destinationUrl}
              onChange={(e) => setDestinationUrl(e.target.value)}
              placeholder="studentkalender://offer/... or https://..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F1]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              disabled={submitting || !selectedCampaignId || !selectedAdId}
            >
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Test Link Result Modal */}
      <Modal
        open={Boolean(testedLink)}
        onClose={() => setTestedLink(null)}
        title={t.linksTracking.testTitle}
      >
        {testedLink && (
          <div className="space-y-4 text-[13px]">
            <Alert
              variant={
                testedLink.lastTestStatus === "ok" ? "info" : "destructive"
              }
            >
              {testedLink.lastTestStatus === "ok" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold">
                  {t.linksTracking.testSuccess}
                </div>
                <div className="text-[12px] opacity-90 mt-0.5">
                  {t.linksTracking.testLastChecked}:{" "}
                  {testedLink.lastTestedAt || "Just now"}
                </div>
              </div>
            </Alert>

            <div className="space-y-2.5 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F1]">
              <div>
                <span className="text-[11px] font-semibold text-[#71809A] uppercase block">
                  {t.linksTracking.branchLink}
                </span>
                <span className="font-mono text-[12px] text-[#2563EB] break-all">
                  {testedLink.branchLink}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-semibold text-[#71809A] uppercase block">
                  {t.linksTracking.destinationUrl}
                </span>
                <span className="font-mono text-[12px] text-[#17243B] break-all">
                  {testedLink.destinationUrl}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-[11px] text-[#71809A]">Campaign ID</span>
                  <div className="font-mono font-semibold text-[#17243B]">
                    {testedLink.campaignId}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-[#71809A]">Ad ID</span>
                  <div className="font-mono font-semibold text-[#17243B]">
                    {testedLink.adId}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopy(testedLink.branchLink)}
              >
                <Copy className="w-3.5 h-3.5" />
                {t.linksTracking.copyLink}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setTestedLink(null)}
              >
                {t.common.close}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
