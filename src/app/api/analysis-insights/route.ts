import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/serverAuth";
import { getServerStore } from "@/lib/serverStore";
import { Platform } from "@/types/crm";

const PLATFORMS: Platform[] = ["Instagram", "Facebook", "Snapchat", "TikTok"];

export async function GET(req: NextRequest) {
  const session = getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Unauthorized: Sign in required." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const platformFilter = searchParams.get("platform") || "all";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";

  const store = getServerStore();
  const allCampaignMap = new Map(store.campaigns.map((c) => [c.id, c]));
  const adMap = new Map(store.ads.map((a) => [a.id, a]));

  const scopedCampaigns = store.campaigns.filter((c) => {
    if (
      platformFilter !== "all" &&
      !c.platforms.includes(platformFilter as Platform)
    ) {
      return false;
    }
    return true;
  });

  const scopedCampaignIds = new Set(scopedCampaigns.map((c) => c.id));

  let unlinkedExcludedCount = 0;
  const excludedReasons: { recordId: string; reason: string }[] = [];

  const verifiedRecords = store.clickRecords.filter((rec) => {
    if (startDate && rec.clickedDate < startDate) return false;
    if (endDate && rec.clickedDate > endDate) return false;
    if (platformFilter !== "all" && rec.platform !== platformFilter) {
      return false;
    }

    const cmp = allCampaignMap.get(rec.campaignId);
    const ad = adMap.get(rec.adId);

    const isProperlyLinked = Boolean(cmp && ad && ad.campaignId === cmp.id);
    if (!isProperlyLinked) {
      unlinkedExcludedCount += 1;
      excludedReasons.push({
        recordId: rec.id,
        reason: !cmp
          ? "Missing campaignId reference"
          : !ad
          ? "Missing adId reference"
          : "Ad does not belong to referenced campaign",
      });
      return false;
    }

    return scopedCampaignIds.has(rec.campaignId);
  });

  const campaignAgg = new Map<
    string,
    { inAppClicks: number; branchClicks: number; verifiedRecordCount: number }
  >();
  for (const c of scopedCampaigns) {
    campaignAgg.set(c.id, {
      inAppClicks: 0,
      branchClicks: 0,
      verifiedRecordCount: 0,
    });
  }

  let totalInAppClicks = 0;
  let totalBranchClicks = 0;

  const appComparison = {
    Elevkalender: {
      application: "Elevkalender" as const,
      inAppClicks: 0,
      branchClicks: 0,
      campaignsCount: scopedCampaigns.filter(
        (c) => c.application === "Elevkalender" || c.application === "Both Apps"
      ).length,
    },
    Studentkalender: {
      application: "Studentkalender" as const,
      inAppClicks: 0,
      branchClicks: 0,
      campaignsCount: scopedCampaigns.filter(
        (c) =>
          c.application === "Studentkalender" || c.application === "Both Apps"
      ).length,
    },
  };

  const platformOverviewMap = new Map<
    Platform,
    {
      platform: Platform;
      campaignsCount: number;
      inAppClicks: number;
      branchClicks: number;
    }
  >();

  for (const p of PLATFORMS) {
    platformOverviewMap.set(p, {
      platform: p,
      campaignsCount: scopedCampaigns.filter((c) => c.platforms.includes(p))
        .length,
      inAppClicks: 0,
      branchClicks: 0,
    });
  }

  for (const rec of verifiedRecords) {
    const bucket = campaignAgg.get(rec.campaignId);
    if (bucket) {
      bucket.verifiedRecordCount += 1;
      if (rec.source === "in_app") {
        bucket.inAppClicks += rec.clicks;
      } else {
        bucket.branchClicks += rec.clicks;
      }
    }

    const pEntry = platformOverviewMap.get(rec.platform);
    if (pEntry) {
      if (rec.source === "in_app") {
        pEntry.inAppClicks += rec.clicks;
      } else {
        pEntry.branchClicks += rec.clicks;
      }
    }

    if (rec.source === "in_app") {
      totalInAppClicks += rec.clicks;
      appComparison[rec.application].inAppClicks += rec.clicks;
    } else {
      totalBranchClicks += rec.clicks;
      appComparison[rec.application].branchClicks += rec.clicks;
    }
  }

  const campaignReports = scopedCampaigns.map((c) => {
    const stats = campaignAgg.get(c.id)!;
    return {
      campaignId: c.id,
      slug: c.slug,
      campaignName: c.name,
      platforms: c.platforms,
      application: c.application,
      status: c.status,
      startDate: c.startDate,
      endDate: c.endDate,
      inAppClicks: stats.inAppClicks,
      branchClicks: stats.branchClicks,
      verifiedRecordCount: stats.verifiedRecordCount,
      impressions: null,
      ctr: null,
    };
  });

  const reliableImpressionsAvailable =
    process.env.VERIFIED_IMPRESSIONS_ENABLED === "true";

  const platformOverview =
    platformFilter !== "all"
      ? Array.from(platformOverviewMap.values()).filter(
          (row) => row.platform === platformFilter
        )
      : Array.from(platformOverviewMap.values());

  return NextResponse.json({
    reliableImpressionsAvailable,
    impressionsUnavailableReason: reliableImpressionsAvailable
      ? null
      : "No verified social platform impression feed is connected. Impressions and CTR are withheld.",
    deduplicatedClickSources: false,
    totals: {
      campaignsCount: scopedCampaigns.length,
      inAppClicks: totalInAppClicks,
      branchClicks: totalBranchClicks,
      verifiedClickRecords: verifiedRecords.length,
      unlinkedExcludedCount,
    },
    excludedRecords: excludedReasons,
    appComparison: [appComparison.Elevkalender, appComparison.Studentkalender],
    platformOverview,
    campaignReports,
  });
}
