import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/serverAuth";
import { syncAdminStoreState } from "@/lib/serverStore";
import { Advertisement, Campaign, TargetGroup, TrackingLink } from "@/types/crm";

export async function POST(req: NextRequest) {
  const session = getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      campaigns?: Campaign[];
      ads?: Advertisement[];
      targetGroups?: TargetGroup[];
      trackingLinks?: TrackingLink[];
      adminPassword?: string;
    };
    syncAdminStoreState(body);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid sync payload." },
      { status: 400 }
    );
  }
}
