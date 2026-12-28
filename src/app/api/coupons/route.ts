import { NextRequest, NextResponse } from "next/server";
import { AREAS, isValidAreaId } from "@/lib/areas";
import { COUPON_SOURCE_URL, INITIAL_SEED_DATA } from "@/lib/seedData";
import type { AppTarget, Coupon } from "@/types/crm";

const SEED_COUPON_MAP = new Map<string, Coupon>(
  (INITIAL_SEED_DATA.coupons || []).map((c) => [c.id, c])
);

function parseCouponsFromHtml(html: string, areaId: number | null): Coupon[] {
  const pushMatches = Array.from(
    html.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)/g)
  );
  const byId = new Map<string, Coupon>();
  const sourceUrl = areaId
    ? `${COUPON_SOURCE_URL}?areaId=${areaId}`
    : COUPON_SOURCE_URL;

  for (const match of pushMatches) {
    let decoded = "";
    try {
      decoded = JSON.parse(`"${match[1]}"`);
    } catch {
      continue;
    }
    if (!decoded.includes("websights") && !decoded.includes("sliderDeals")) {
      continue;
    }

    const itemRegex =
      /\{"id":"([^"]+)","title":"([^"]+)","vendor":"([^"]+)","category":"([^"]+)","description":"([^"]*)","imageUrl":"([^"]*)","logoUrl":"([^"]*)"/g;
    let itemMatch: RegExpExecArray | null;
    while ((itemMatch = itemRegex.exec(decoded)) !== null) {
      const [, id, title, vendor, category, description, imageUrl, logoUrl] =
        itemMatch;
      if (byId.has(id)) continue;
      const seeded = SEED_COUPON_MAP.get(id);
      const areaIds = seeded?.areaIds
        ? Array.from(
            new Set(areaId ? [...seeded.areaIds, areaId] : seeded.areaIds)
          )
        : areaId
        ? [areaId]
        : AREAS.map((a) => a.areaId);

      byId.set(id, {
        id,
        title,
        vendor,
        category,
        description,
        imageUrl: imageUrl || seeded?.imageUrl || "",
        logoUrl: logoUrl || seeded?.logoUrl,
        couponUrl: sourceUrl,
        application: seeded?.application || "Both Apps",
        areaIds,
      });
    }
  }

  return Array.from(byId.values());
}

function filterCoupons(
  coupons: Coupon[],
  application: AppTarget | "All",
  areaId: number | null
): Coupon[] {
  return coupons.filter((coupon) => {
    if (
      application !== "All" &&
      application !== "Both Apps" &&
      coupon.application !== "Both Apps" &&
      coupon.application !== application
    ) {
      return false;
    }
    if (areaId !== null && !coupon.areaIds.includes(areaId)) {
      return false;
    }
    return true;
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const rawArea = searchParams.get("areaId");
  const rawApp = (searchParams.get("application") || "Both Apps") as
    | AppTarget
    | "All";

  const parsedArea =
    rawArea && rawArea !== "ALL" && isValidAreaId(Number(rawArea))
      ? Number(rawArea)
      : null;

  const targetUrl = parsedArea
    ? `${COUPON_SOURCE_URL}?areaId=${parsedArea}`
    : COUPON_SOURCE_URL;

  const seedCoupons = INITIAL_SEED_DATA.coupons || [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Studentkalender-Ad-CRM/1.0",
        Accept: "text/html",
      },
      cache: "no-store",
    });
    clearTimeout(timer);

    if (res.ok) {
      const html = await res.text();
      const liveCoupons = parseCouponsFromHtml(html, parsedArea);
      if (liveCoupons.length > 0) {
        const merged = new Map<string, Coupon>();
        liveCoupons.forEach((c) => merged.set(c.id, c));
        seedCoupons.forEach((c) => {
          if (!merged.has(c.id)) {
            merged.set(c.id, { ...c, couponUrl: targetUrl });
          }
        });
        const filtered = filterCoupons(
          Array.from(merged.values()),
          rawApp,
          parsedArea
        );
        return NextResponse.json({
          coupons: filtered,
          sourceUrl: targetUrl,
          fetchedLive: true,
        });
      }
    }
  } catch {
    // Fall back cleanly to seeded coupons fetched from studentkalenderapp.no
  }

  const fallbackCoupons = filterCoupons(seedCoupons, rawApp, parsedArea).map(
    (c) => ({
      ...c,
      couponUrl: targetUrl,
    })
  );

  return NextResponse.json({
    coupons: fallbackCoupons,
    sourceUrl: targetUrl,
    fetchedLive: false,
  });
}
