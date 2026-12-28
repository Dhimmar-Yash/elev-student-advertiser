export type Language = "en" | "no";

export type NavSection =
  | "dashboard"
  | "campaigns"
  | "liveAds"
  | "carousels"
  | "reports"
  | "targetGroups"
  | "publishCalendar"
  | "analysisInsights"
  | "linksTracking";

export type AppTarget = "Both Apps" | "Studentkalender" | "Elevkalender";

export type Platform = "Instagram" | "Facebook" | "Snapchat" | "TikTok";

export type CampaignStatus =
  | "Active"
  | "Paused"
  | "Draft"
  | "Scheduled"
  | "Completed";

export type AdStatus = "Active" | "Paused" | "Draft" | "Scheduled";

export type AdMediaType = "Image" | "Video";

export type CarouselStatus = "Active" | "Paused" | "Scheduled";

export type TargetGroupType =
  | "Geography and Age"
  | "Existing Users"
  | "CSV Import";

export interface PlatformBudgetAllocation {
  budget: number;
  spent: number;
}

export interface ClickRecord {
  id: string;
  campaignId: string;
  adId: string;
  application: "Studentkalender" | "Elevkalender";
  platform: Platform;
  source: "in_app" | "branch";
  clicks: number;
  clickedDate: string;
  deduplicatedId?: string;
}

export interface TrackingLink {
  id: string;
  campaignId: string;
  adId: string;
  placement: Platform;
  application: AppTarget;
  destinationUrl: string;
  branchLink: string;
  linkMode: "branch_live" | "preview_unconnected";
  branchClicks: number;
  createdAt: string;
  lastTestedAt?: string;
  lastTestStatus?: "ok" | "invalid_destination";
}

export interface Campaign {
  id: string;
  slug: string;
  name: string;
  application: AppTarget;
  platforms: Platform[];
  platformBudgets: Partial<Record<Platform, PlatformBudgetAllocation>>;
  status: CampaignStatus;
  startDate: string;
  endDate: string;
  createdDate: string;
  budget: number;
  consumption: number;
  views: number;
  clicks: number;
  conversations: number;
  targetViews: number;
  targetClicks: number;
  targetConversations: number;
  targetGroupId: string;
  offer: string;
  areaId: number;
  area: string;
  radius?: number;
  minAge?: number;
  maxAge?: number;
  goal?: string;
  isScheduled?: boolean;
}

export interface Advertisement {
  id: string;
  slug: string;
  title: string;
  campaignId: string;
  adType: AdMediaType;
  heading: string;
  deepLink: string;
  description: string;
  mediaUrl: string;
  mediaName?: string;
  applicationAudience: AppTarget;
  targetGroupId: string;
  phoneNumbers: string[];
  platforms: Platform[];
  status: AdStatus;
  views: number;
  clicks: number;
  consumption: number;
  conversations: number;
  createdDate: string;
}

export interface Coupon {
  id: string;
  title: string;
  vendor: string;
  category: string;
  description: string;
  imageUrl: string;
  logoUrl?: string;
  couponUrl: string;
  application: AppTarget;
  areaIds: number[];
}

export interface CouponCarousel {
  id: string;
  slug: string;
  campaignName: string;
  application: AppTarget;
  targetGroupId: string;
  areaId: number;
  area: string;
  minAge: number;
  maxAge: number;
  goal: string;
  coupon: string;
  couponUrl?: string;
  couponIds?: string[];
  platform: Platform;
  budget: number;
  clicks: number;
  views: number;
  createdDate: string;
  startDate: string;
  endDate: string;
  status: CarouselStatus;
  adIds: string[];
}

export interface ExistingAppUser {
  id: string;
  name: string;
  phone: string;
  application: "Studentkalender" | "Elevkalender";
  areaId: number;
  area: string;
  age: number;
}

export interface TargetGroup {
  id: string;
  name: string;
  application: AppTarget;
  groupType: TargetGroupType;
  areaId: number;
  area: string;
  radius: number;
  minAge: number;
  maxAge: number;
  usersCount: number;
  selectedUserIds?: string[];
  importedPhones?: string[];
  createdDate: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  adminEmail: string;
  password: string;
}

export interface CRMState {
  campaigns: Campaign[];
  ads: Advertisement[];
  carousels: CouponCarousel[];
  coupons?: Coupon[];
  targetGroups: TargetGroup[];
  existingUsers: ExistingAppUser[];
  clickRecords?: ClickRecord[];
  trackingLinks?: TrackingLink[];
}
