"use client";

import { useRouter } from "next/navigation";
import { AddCarouselWizard } from "@/components/carousels/AddCarouselWizard";

export default function NewCouponCarouselPage() {
  const router = useRouter();
  return (
    <AddCarouselWizard onBack={() => router.push("/coupon-carousels")} />
  );
}
