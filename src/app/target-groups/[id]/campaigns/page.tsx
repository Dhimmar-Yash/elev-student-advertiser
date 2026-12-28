"use client";

import { useRouter } from "next/navigation";
import { TargetGroupCampaignsView } from "@/components/targetGroups/TargetGroupCampaignsView";

export default function TargetGroupCampaignsPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  return (
    <TargetGroupCampaignsView
      targetGroupId={params.id}
      onBack={() => router.push("/target-groups")}
    />
  );
}
