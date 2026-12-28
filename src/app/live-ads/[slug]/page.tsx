"use client";

import { useRouter } from "next/navigation";
import { AdDetailsView } from "@/components/liveAds/AdDetailsView";

export default function AdDetailsPage({
  params,
}: {
  params: { slug: string };
}) {
  const router = useRouter();
  return (
    <AdDetailsView
      adSlug={params.slug}
      onBack={() => router.push("/live-ads")}
    />
  );
}
