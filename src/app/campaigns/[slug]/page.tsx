"use client";

import { useRouter } from "next/navigation";
import { CampaignDetailsView } from "@/components/campaigns/CampaignDetailsView";

export default function CampaignDetailsPage({
  params,
}: {
  params: { slug: string };
}) {
  const router = useRouter();
  return (
    <CampaignDetailsView
      campaignSlug={params.slug}
      onBack={() => router.push("/campaigns")}
    />
  );
}
