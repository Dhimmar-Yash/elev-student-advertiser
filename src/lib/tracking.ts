import {
  Advertisement,
  Campaign,
  ClickRecord,
  Platform,
  TrackingLink,
} from "@/types/crm";

export function isBranchIntegrationConfigured(): boolean {
  return typeof process !== "undefined" && Boolean(process.env?.BRANCH_KEY?.trim());
}

export function isValidDestinationUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return (
    /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/.+/.test(trimmed) ||
    /^https?:\/\/.+/.test(trimmed)
  );
}

export function buildDeterministicBranchPreviewUrl(params: {
  campaignId: string;
  adId: string;
  placement: Platform;
  application: string;
  destinationUrl: string;
}): string {
  const baseHost =
    params.application === "Elevkalender"
      ? "https://elevkalender.app.link"
      : "https://studentkalender.app.link";
  const slugSegment = `${params.campaignId}-${params.adId}-${params.placement.toLowerCase()}`;
  const query = new URLSearchParams({
    campaign_id: params.campaignId,
    ad_id: params.adId,
    placement: params.placement,
    app: params.application,
    "$canonical_url": params.destinationUrl,
    preview: "1",
  });
  return `${baseHost}/${slugSegment}?${query.toString()}`;
}

export function createTrackingLinkRecord(params: {
  campaign: Campaign;
  ad: Advertisement;
  placement: Platform;
  branchClicks?: number;
  existingId?: string;
  createdAt?: string;
}): TrackingLink {
  const { campaign, ad, placement, branchClicks = 0, existingId, createdAt } = params;
  const destinationUrl =
    ad.deepLink?.trim() || `studentkalender://campaigns/${campaign.slug}`;
  const branchLink = buildDeterministicBranchPreviewUrl({
    campaignId: campaign.id,
    adId: ad.id,
    placement,
    application: ad.applicationAudience,
    destinationUrl,
  });

  return {
    id: existingId || `lnk_${ad.id}_${placement.toLowerCase()}`,
    campaignId: campaign.id,
    adId: ad.id,
    placement,
    application: ad.applicationAudience,
    destinationUrl,
    branchLink,
    linkMode: isBranchIntegrationConfigured() ? "branch_live" : "preview_unconnected",
    branchClicks,
    createdAt: createdAt || ad.createdDate || "2026-12-23",
  };
}

export function generateMissingTrackingLinks(params: {
  campaigns: Campaign[];
  ads: Advertisement[];
  existingLinks: TrackingLink[];
  clickRecords: ClickRecord[];
}): { links: TrackingLink[]; createdCount: number } {
  const { campaigns, ads, existingLinks, clickRecords } = params;
  const campaignMap = new Map(campaigns.map((c) => [c.id, c]));
  const existingKeySet = new Set(
    existingLinks.map((l) => `${l.campaignId}::${l.adId}::${l.placement}`)
  );

  const branchClicksByKey = new Map<string, number>();
  for (const rec of clickRecords) {
    if (rec.source !== "branch") continue;
    const key = `${rec.campaignId}::${rec.adId}::${rec.platform}`;
    branchClicksByKey.set(key, (branchClicksByKey.get(key) || 0) + rec.clicks);
  }

  const nextLinks = [...existingLinks];
  let createdCount = 0;

  for (const ad of ads) {
    const campaign = campaignMap.get(ad.campaignId);
    if (!campaign) continue;
    for (const placement of ad.platforms) {
      const key = `${campaign.id}::${ad.id}::${placement}`;
      if (existingKeySet.has(key)) continue;
      existingKeySet.add(key);
      nextLinks.push(
        createTrackingLinkRecord({
          campaign,
          ad,
          placement,
          branchClicks: branchClicksByKey.get(key) || 0,
        })
      );
      createdCount += 1;
    }
  }

  return { links: nextLinks, createdCount };
}
