import type { CampaignStatus, Platform } from "@/types/crm";

export const STORAGE_KEY = "studentkalender_social_ads_v1";

export const PLATFORMS: Platform[] = [
  "Instagram",
  "Facebook",
  "Snapchat",
  "TikTok",
];

export const CAMPAIGN_OBJECTIVES = [
  "Appinstallasjoner",
  "Reaktivering",
  "Kupongåpninger",
  "Trafikk",
  "Rekkevidde",
  "Konverteringer",
] as const;

export const CAMPAIGN_STATUSES: CampaignStatus[] = [
  "Draft",
  "Scheduled",
  "Active",
  "Paused",
  "Completed",
];

export const CUSTOMER_TYPES = ["Egen", "Kunde"] as const;

export const OWNERSHIP_FILTERS = ["all", "own", "customers"] as const;
export type OwnershipFilter = (typeof OWNERSHIP_FILTERS)[number];
