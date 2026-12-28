import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/serverAuth";
import { getServerStore } from "@/lib/serverStore";
import { Platform } from "@/types/crm";

export async function GET(req: NextRequest) {
  const session = getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Unauthorized: Sign in required." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const applicationFilter = searchParams.get("application") || "all";
  const platformFilter = searchParams.get("platform") || "all";
  const campaignFilter = searchParams.get("campaignId") || "all";
  const monthFilter = searchParams.get("month") || "";

  const store = getServerStore();

  const events = store.campaigns
    .filter((c) => {
      if (applicationFilter !== "all" && c.application !== applicationFilter) {
        return false;
      }
      if (
        platformFilter !== "all" &&
        !c.platforms.includes(platformFilter as Platform)
      ) {
        return false;
      }
      if (campaignFilter !== "all" && c.id !== campaignFilter) {
        return false;
      }
      if (monthFilter && /^\d{4}-\d{2}$/.test(monthFilter)) {
        const [y, m] = monthFilter.split("-").map(Number);
        const lastDay = new Date(y, m, 0).getDate();
        const monthStart = `${monthFilter}-01`;
        const monthEnd = `${monthFilter}-${String(lastDay).padStart(2, "0")}`;
        if (c.endDate < monthStart || c.startDate > monthEnd) {
          return false;
        }
      }
      return true;
    })
    .map((c) => ({
      campaignId: c.id,
      slug: c.slug,
      campaignName: c.name,
      application: c.application,
      placements: c.platforms,
      status: c.status,
      startDate: c.startDate,
      endDate: c.endDate,
      area: c.area,
    }));

  const availableCampaigns = store.campaigns.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    application: c.application,
  }));

  return NextResponse.json({
    readOnly: true,
    campaigns: availableCampaigns,
    events,
  });
}

function readOnlyMethodResponse() {
  return NextResponse.json(
    {
      error:
        "Method Not Allowed: Publish Calendar is strictly read-only. Publishing, editing, dragging, or rescheduling is disabled.",
    },
    { status: 405 }
  );
}

export async function POST() {
  return readOnlyMethodResponse();
}

export async function PUT() {
  return readOnlyMethodResponse();
}

export async function PATCH() {
  return readOnlyMethodResponse();
}

export async function DELETE() {
  return readOnlyMethodResponse();
}
