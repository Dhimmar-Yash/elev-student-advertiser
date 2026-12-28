"use client";

import { useRouter } from "next/navigation";
import { CarouselDetailsView } from "@/components/carousels/CarouselDetailsView";

export default function CouponCarouselDetailsPage({
  params,
}: {
  params: { slug: string };
}) {
  const router = useRouter();
  return (
    <CarouselDetailsView
      carouselSlug={params.slug}
      onBack={() => router.push("/coupon-carousels")}
    />
  );
}
