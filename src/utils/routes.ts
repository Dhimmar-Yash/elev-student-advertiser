/**
 * Centralized frontend route paths for Studentkalender & Elevkalender Advertiser CRM.
 * Do not confuse with Next.js App Router API route handlers (route.ts).
 */
export const ROUTES = {
  ROOT: "/",
  DASHBOARD: "/dashboard",
  CAMPAIGNS: "/campaigns",
  LIVE_ADS: "/live-ads",
  CAROUSELS: "/coupon-carousels",
  REPORTS: "/reports",
  TARGET_GROUPS: "/target-groups",
  CALENDAR: "/publish-calendar",
  ANALYTICS: "/analysis-insights",
  TRACKING: "/links-tracking",
} as const;

export type AppRouteKey = keyof typeof ROUTES;
export type AppRoutePath = (typeof ROUTES)[AppRouteKey];

export default ROUTES;
