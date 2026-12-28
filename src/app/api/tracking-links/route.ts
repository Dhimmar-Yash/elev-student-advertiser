import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/serverAuth";
import {
  getServerStore,
  syncAllServerTrackingLinks,
  testServerTrackingLink,
} from "@/lib/serverStore";
import {
  createTrackingLinkRecord,
  isBranchIntegrationConfigured,
  isValidDestinationUrl,
} from "@/lib/tracking";
import { Platform } from "@/types/crm";

export async function GET() {
  const session = getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Unauthorized: Sign in required." },
      { status: 401 }
    );
  }

  const store = getServerStore();
  const campaignMap = new Map(store.campaigns.map((c) => [c.id, c]));
  const adMap = new Map(store.ads.map((a) => [a.id, a]));

  const inAppClicksByPair = new Map<string, number>();
  for (const rec of store.clickRecords) {
    const cmp = campaignMap.get(rec.campaignId);
    const ad = adMap.get(rec.adId);
    if (!cmp || !ad || ad.campaignId !== cmp.id) continue;
    if (rec.source === "in_app") {
      const key = `${cmp.id}::${ad.id}`;
      inAppClicksByPair.set(key, (inAppClicksByPair.get(key) || 0) + rec.clicks);
    }
  }

  const enrichedLinks = store.trackingLinks.map((link) => {
    const cmp = campaignMap.get(link.campaignId);
    const ad = adMap.get(link.adId);
    return {
      ...link,
      campaignName: cmp?.name || link.campaignId,
      campaignSlug: cmp?.slug || link.campaignId,
      adTitle: ad?.title || link.adId,
      adSlug: ad?.slug || link.adId,
      inAppAdClicks:
        inAppClicksByPair.get(`${link.campaignId}::${link.adId}`) ??
        ad?.clicks ??
        0,
    };
  });

  return NextResponse.json({
    branchConfigured: isBranchIntegrationConfigured(),
    deduplicatedWithInApp: false,
    links: enrichedLinks,
    campaigns: store.campaigns.map((c) => ({
      id: c.id,
      name: c.name,
      application: c.application,
      platforms: c.platforms,
    })),
    ads: store.ads.map((a) => ({
      id: a.id,
      title: a.title,
      campaignId: a.campaignId,
      applicationAudience: a.applicationAudience,
      platforms: a.platforms,
      deepLink: a.deepLink,
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Unauthorized: Sign in required." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      action?: "auto_generate_all" | "generate" | "test";
      campaignId?: string;
      adId?: string;
      placement?: Platform;
      destinationUrl?: string;
      linkId?: string;
    };

    const store = getServerStore();

    if (body.action === "auto_generate_all") {
      const result = syncAllServerTrackingLinks();
      return NextResponse.json({
        ok: true,
        createdCount: result.createdCount,
        branchConfigured: isBranchIntegrationConfigured(),
        links: result.links,
      });
    }

    if (body.action === "test") {
      if (!body.linkId) {
        return NextResponse.json(
          { error: "linkId is required." },
          { status: 400 }
        );
      }
      const updated = testServerTrackingLink(body.linkId);
      if (!updated) {
        return NextResponse.json(
          { error: "Tracking link not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        ok: true,
        link: updated,
        links: store.trackingLinks,
      });
    }

    if (body.action === "generate") {
      const campaign = store.campaigns.find((c) => c.id === body.campaignId);
      const ad = store.ads.find((a) => a.id === body.adId);
      if (!campaign || !ad) {
        return NextResponse.json(
          { error: "Selected campaign or advertisement was not found." },
          { status: 404 }
        );
      }
      if (ad.campaignId !== campaign.id) {
        return NextResponse.json(
          { error: "Selected advertisement does not belong to this campaign." },
          { status: 400 }
        );
      }

      const placement = body.placement || ad.platforms[0] || "Instagram";
      const destinationUrl = (body.destinationUrl || ad.deepLink || "").trim();
      if (!isValidDestinationUrl(destinationUrl)) {
        return NextResponse.json(
          {
            error:
              "Invalid destination URL. Provide an http://, https://, studentkalender://, or elevkalender:// URI.",
          },
          { status: 400 }
        );
      }

      const existingIdx = store.trackingLinks.findIndex(
        (l) =>
          l.campaignId === campaign.id &&
          l.adId === ad.id &&
          l.placement === placement
      );

      const adForLink = { ...ad, deepLink: destinationUrl };
      const record = createTrackingLinkRecord({
        campaign,
        ad: adForLink,
        placement,
        branchClicks:
          existingIdx >= 0 ? store.trackingLinks[existingIdx].branchClicks : 0,
        existingId:
          existingIdx >= 0 ? store.trackingLinks[existingIdx].id : undefined,
        createdAt:
          existingIdx >= 0
            ? store.trackingLinks[existingIdx].createdAt
            : undefined,
      });

      if (existingIdx >= 0) {
        store.trackingLinks[existingIdx] = record;
      } else {
        store.trackingLinks.unshift(record);
      }

      return NextResponse.json({
        ok: true,
        link: record,
        links: store.trackingLinks,
      });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
