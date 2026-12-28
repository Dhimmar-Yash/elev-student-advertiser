"use client";

import { useCallback, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import type {
  Advertisement,
  AuthState,
  Campaign,
  CouponCarousel,
  CRMState,
  Language,
  NavSection,
  Platform,
  PlatformBudgetAllocation,
  TargetGroup,
  TrackingLink,
} from "@/types/crm";
import { INITIAL_SEED_DATA } from "@/lib/seedData";
import { getTranslator } from "@/lib/i18n";
import { generateUniqueCampaignSlug } from "@/lib/utils";
import { resolveAreaFromLegacy } from "@/lib/areas";
import { validatePhoneNumber } from "@/lib/validation";
import { generateMissingTrackingLinks } from "@/lib/tracking";
import { dismissToast, showToast } from "@/components/ui/Toast";
import ROUTES from "@/utils/routes";

export const ROUTE_MAP: Record<NavSection, string> = {
  dashboard: ROUTES.DASHBOARD,
  campaigns: ROUTES.CAMPAIGNS,
  liveAds: ROUTES.LIVE_ADS,
  carousels: ROUTES.CAROUSELS,
  reports: ROUTES.REPORTS,
  targetGroups: ROUTES.TARGET_GROUPS,
  publishCalendar: ROUTES.CALENDAR,
  analysisInsights: ROUTES.ANALYTICS,
  linksTracking: ROUTES.TRACKING,
};

const STORAGE_KEY_DATA = "sk_elev_ad_crm_data_v2";
const STORAGE_KEY_AUTH = "sk_elev_ad_crm_auth_v1";
const STORAGE_KEY_LANG = "sk_elev_ad_crm_lang_v1";

const DEFAULT_AUTH: AuthState = {
  isAuthenticated: false,
  adminEmail: "admin@studentkalender.no",
  password: "Admin123!",
};

interface StoreSnapshot {
  state: CRMState;
  auth: AuthState;
  lang: Language;
  hydrated: boolean;
}

const SERVER_SNAPSHOT: StoreSnapshot = {
  state: INITIAL_SEED_DATA,
  auth: DEFAULT_AUTH,
  lang: "en",
  hydrated: false,
};

let initialized = false;
let clientSnapshot: StoreSnapshot = { ...SERVER_SNAPSHOT, hydrated: true };
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function normalizeState(parsed: CRMState): CRMState {
  const sanitizeLegacyPhones = (phones?: string[]) =>
    (phones || [])
      .map((p) => String(p).trim().replace(/^\+/, ""))
      .filter((p) => validatePhoneNumber(p).valid);

  const normalizedTargetGroups: TargetGroup[] = (parsed.targetGroups || []).map(
    (tg) => {
      const resolved = resolveAreaFromLegacy(tg.areaId, tg.area);
      const groupType =
        tg.groupType === "Geography and Age" ||
        tg.groupType === "Existing Users" ||
        tg.groupType === "CSV Import"
          ? tg.groupType
          : tg.selectedUserIds?.length
          ? "Existing Users"
          : "Geography and Age";
      return {
        ...tg,
        groupType,
        areaId: resolved.areaId,
        area: resolved.areaName,
        importedPhones: tg.importedPhones
          ? sanitizeLegacyPhones(tg.importedPhones)
          : tg.importedPhones,
      };
    }
  );

  const normalizedCampaigns: Campaign[] = [];
  for (const c of parsed.campaigns) {
    const slug =
      c.slug && !normalizedCampaigns.some((x) => x.slug === c.slug)
        ? c.slug
        : generateUniqueCampaignSlug(c.name, normalizedCampaigns, c.id);
    const resolved = resolveAreaFromLegacy(c.areaId, c.area);
    const singlePlatform: Platform = c.platforms?.[0] || "Instagram";
    const singlePlatformBudgets: Partial<Record<Platform, PlatformBudgetAllocation>> = {
      [singlePlatform]: {
        budget: c.budget,
        spent: c.consumption,
      },
    };
    normalizedCampaigns.push({
      ...c,
      slug,
      platforms: [singlePlatform],
      platformBudgets: singlePlatformBudgets,
      areaId: resolved.areaId,
      area: resolved.areaName,
    });
  }

  const normalizedAds: Advertisement[] = [];
  for (const ad of parsed.ads) {
    const slug =
      ad.slug && !normalizedAds.some((x) => x.slug === ad.slug)
        ? ad.slug
        : generateUniqueCampaignSlug(ad.title, normalizedAds, ad.id);
    const singlePlatform: Platform = ad.platforms?.[0] || "Instagram";
    normalizedAds.push({
      ...ad,
      slug,
      platforms: [singlePlatform],
      phoneNumbers: sanitizeLegacyPhones(ad.phoneNumbers),
    });
  }

  const normalizedCarousels: CouponCarousel[] = [];
  const seedCarouselMap = new Map(
    INITIAL_SEED_DATA.carousels.map((car) => [car.id, car])
  );
  for (const car of parsed.carousels || []) {
    const slug =
      car.slug &&
      car.slug !== "new" &&
      !normalizedCarousels.some((x) => x.slug === car.slug)
        ? car.slug
        : generateUniqueCampaignSlug(
            car.campaignName,
            normalizedCarousels,
            car.id,
            ["new"]
          );
    const resolved = resolveAreaFromLegacy(car.areaId, car.area);
    const seededCar = seedCarouselMap.get(car.id);
    normalizedCarousels.push({
      ...car,
      slug,
      areaId: resolved.areaId,
      area: resolved.areaName,
      couponUrl: car.couponUrl || seededCar?.couponUrl,
      couponIds:
        car.couponIds && car.couponIds.length > 0
          ? car.couponIds
          : seededCar?.couponIds,
    });
  }

  const normalizedExistingUsers = (
    parsed.existingUsers || INITIAL_SEED_DATA.existingUsers
  ).map((u) => {
    const resolved = resolveAreaFromLegacy(u.areaId, u.area);
    const cleanPhone = String(u.phone).trim().replace(/^\+/, "");
    return {
      ...u,
      areaId: resolved.areaId,
      area: resolved.areaName,
      phone: validatePhoneNumber(cleanPhone).valid ? cleanPhone : u.phone,
    };
  });

  const backfilledClickRecords =
    parsed.clickRecords && parsed.clickRecords.length > 0
      ? parsed.clickRecords
      : INITIAL_SEED_DATA.clickRecords || [];

  const backfilledTrackingLinks =
    parsed.trackingLinks && parsed.trackingLinks.length > 0
      ? parsed.trackingLinks
      : generateMissingTrackingLinks({
          campaigns: normalizedCampaigns,
          ads: normalizedAds,
          existingLinks: [],
          clickRecords: backfilledClickRecords,
        }).links;

  const normalizedCoupons =
    parsed.coupons && parsed.coupons.length > 0
      ? parsed.coupons
      : INITIAL_SEED_DATA.coupons || [];

  return {
    ...parsed,
    targetGroups: normalizedTargetGroups,
    campaigns: normalizedCampaigns,
    ads: normalizedAds,
    carousels: normalizedCarousels,
    coupons: normalizedCoupons,
    existingUsers: normalizedExistingUsers,
    clickRecords: backfilledClickRecords,
    trackingLinks: backfilledTrackingLinks,
  };
}

function hydrateClientStore() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  let nextState: CRMState = INITIAL_SEED_DATA;
  let nextAuth: AuthState = DEFAULT_AUTH;
  let nextLang: Language = "en";

  try {
    const savedData = window.localStorage.getItem(STORAGE_KEY_DATA);
    if (savedData) {
      const parsed = JSON.parse(savedData) as CRMState;
      if (parsed && Array.isArray(parsed.campaigns) && Array.isArray(parsed.ads)) {
        nextState = normalizeState(parsed);
      }
    } else {
      const seededLinks = generateMissingTrackingLinks({
        campaigns: INITIAL_SEED_DATA.campaigns,
        ads: INITIAL_SEED_DATA.ads,
        existingLinks: [],
        clickRecords: INITIAL_SEED_DATA.clickRecords || [],
      }).links;
      nextState = {
        ...INITIAL_SEED_DATA,
        trackingLinks:
          INITIAL_SEED_DATA.trackingLinks && INITIAL_SEED_DATA.trackingLinks.length > 0
            ? INITIAL_SEED_DATA.trackingLinks
            : seededLinks,
      };
    }

    const savedAuth = window.localStorage.getItem(STORAGE_KEY_AUTH);
    if (savedAuth) {
      nextAuth = { ...DEFAULT_AUTH, ...(JSON.parse(savedAuth) as AuthState) };
    }

    const savedLang = window.localStorage.getItem(STORAGE_KEY_LANG);
    if (savedLang === "en" || savedLang === "no") {
      nextLang = savedLang;
    }
  } catch {
    // fallback to defaults
  }

  clientSnapshot = {
    state: nextState,
    auth: nextAuth,
    lang: nextLang,
    hydrated: true,
  };
}

function persistState(nextState: CRMState) {
  clientSnapshot = { ...clientSnapshot, state: nextState };
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(nextState));
    }
  } catch {
    // ignore quota errors
  }
  notify();
}

function persistAuth(nextAuth: AuthState) {
  clientSnapshot = { ...clientSnapshot, auth: nextAuth };
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(nextAuth));
    }
  } catch {
    // ignore
  }
  notify();
}

function persistLang(nextLang: Language) {
  clientSnapshot = { ...clientSnapshot, lang: nextLang };
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY_LANG, nextLang);
    }
  } catch {
    // ignore
  }
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === STORAGE_KEY_DATA ||
      event.key === STORAGE_KEY_AUTH ||
      event.key === STORAGE_KEY_LANG
    ) {
      initialized = false;
      hydrateClientStore();
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getSnapshot(): StoreSnapshot {
  hydrateClientStore();
  return clientSnapshot;
}

function getServerSnapshot(): StoreSnapshot {
  return SERVER_SNAPSHOT;
}

export function useCRMStore() {
  const router = useRouter();
  const pathname = usePathname();
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const { state, auth, lang, hydrated } = snapshot;

  const activeSection: NavSection = pathname?.startsWith("/campaigns")
    ? "campaigns"
    : pathname?.startsWith("/live-ads")
    ? "liveAds"
    : pathname?.startsWith("/coupon-carousels")
    ? "carousels"
    : pathname?.startsWith("/reports")
    ? "reports"
    : pathname?.startsWith("/target-groups")
    ? "targetGroups"
    : pathname?.startsWith("/publish-calendar")
    ? "publishCalendar"
    : pathname?.startsWith("/analysis-insights")
    ? "analysisInsights"
    : pathname?.startsWith("/links-tracking")
    ? "linksTracking"
    : "dashboard";

  const setLang = useCallback((nextLang: Language) => {
    persistLang(nextLang);
  }, []);

  const navigateTo = useCallback(
    (section: NavSection) => {
      router.push(ROUTE_MAP[section]);
    },
    [router]
  );

  const openCampaignDetails = useCallback(
    (slugOrId: string) => {
      const target = clientSnapshot.state.campaigns.find(
        (c) => c.slug === slugOrId || c.id === slugOrId
      );
      router.push(`/campaigns/${target ? target.slug : slugOrId}`);
    },
    [router]
  );

  const openAdDetails = useCallback(
    (slugOrId: string) => {
      const target = clientSnapshot.state.ads.find(
        (a) => a.slug === slugOrId || a.id === slugOrId
      );
      router.push(`/live-ads/${target ? target.slug : slugOrId}`);
    },
    [router]
  );

  const openCarouselDetails = useCallback(
    (slugOrId: string) => {
      const target = clientSnapshot.state.carousels.find(
        (c) => c.slug === slugOrId || c.id === slugOrId
      );
      router.push(`/coupon-carousels/${target ? target.slug : slugOrId}`);
    },
    [router]
  );

  const openTargetGroupCampaigns = useCallback(
    (id: string) => {
      router.push(`/target-groups/${id}/campaigns`);
    },
    [router]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const currentAuth = clientSnapshot.auth;
      const cleanEmail = email.trim().toLowerCase();
      if (
        cleanEmail !== currentAuth.adminEmail.toLowerCase() ||
        password !== currentAuth.password
      ) {
        return false;
      }

      try {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        if (!res.ok) return false;
      } catch {
        return false;
      }

      persistAuth({ ...currentAuth, isAuthenticated: true });
      if (pathname === "/") {
        router.push("/dashboard");
      }
      return true;
    },
    [pathname, router]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {
      // ignore
    }
    persistAuth({ ...clientSnapshot.auth, isAuthenticated: false });
    router.push("/");
  }, [router]);

  const updateAdminPassword = useCallback((newPassword: string) => {
    persistAuth({ ...clientSnapshot.auth, password: newPassword });
  }, []);

  const addCampaign = useCallback((campaign: Campaign) => {
    const prev = clientSnapshot.state;
    const slug = generateUniqueCampaignSlug(campaign.name, prev.campaigns);
    persistState({
      ...prev,
      campaigns: [{ ...campaign, slug }, ...prev.campaigns],
    });
  }, []);

  const updateCampaign = useCallback(
    (campaign: Campaign) => {
      const prev = clientSnapshot.state;
      const existing = prev.campaigns.find((c) => c.id === campaign.id);
      const nextSlug =
        existing && existing.name === campaign.name && campaign.slug
          ? campaign.slug
          : generateUniqueCampaignSlug(campaign.name, prev.campaigns, campaign.id);

      persistState({
        ...prev,
        campaigns: prev.campaigns.map((c) =>
          c.id === campaign.id ? { ...campaign, slug: nextSlug } : c
        ),
      });

      if (
        existing &&
        existing.slug !== nextSlug &&
        pathname === `/campaigns/${existing.slug}`
      ) {
        router.replace(`/campaigns/${nextSlug}`);
      }
    },
    [pathname, router]
  );

  const deleteCampaign = useCallback((id: string) => {
    const prev = clientSnapshot.state;
    persistState({
      ...prev,
      campaigns: prev.campaigns.filter((c) => c.id !== id),
      ads: prev.ads.filter((a) => a.campaignId !== id),
    });
  }, []);

  const addAd = useCallback((ad: Advertisement) => {
    const prev = clientSnapshot.state;
    const slug = generateUniqueCampaignSlug(ad.title, prev.ads);
    const nextAds = [{ ...ad, slug }, ...prev.ads];
    const nextLinks = generateMissingTrackingLinks({
      campaigns: prev.campaigns,
      ads: nextAds,
      existingLinks: prev.trackingLinks || [],
      clickRecords: prev.clickRecords || [],
    }).links;
    persistState({ ...prev, ads: nextAds, trackingLinks: nextLinks });
  }, []);

  const updateAd = useCallback(
    (ad: Advertisement) => {
      const prev = clientSnapshot.state;
      const existing = prev.ads.find((a) => a.id === ad.id);
      const nextSlug =
        existing && existing.title === ad.title && ad.slug
          ? ad.slug
          : generateUniqueCampaignSlug(ad.title, prev.ads, ad.id);

      const nextAds = prev.ads.map((a) =>
        a.id === ad.id ? { ...ad, slug: nextSlug } : a
      );
      const nextLinks = generateMissingTrackingLinks({
        campaigns: prev.campaigns,
        ads: nextAds,
        existingLinks: prev.trackingLinks || [],
        clickRecords: prev.clickRecords || [],
      }).links;
      persistState({ ...prev, ads: nextAds, trackingLinks: nextLinks });

      if (
        existing &&
        existing.slug !== nextSlug &&
        pathname === `/live-ads/${existing.slug}`
      ) {
        router.replace(`/live-ads/${nextSlug}`);
      }
    },
    [pathname, router]
  );

  const deleteAd = useCallback((id: string) => {
    const prev = clientSnapshot.state;
    persistState({
      ...prev,
      ads: prev.ads.filter((a) => a.id !== id),
      carousels: prev.carousels.map((car) => ({
        ...car,
        adIds: car.adIds.filter((adId) => adId !== id),
      })),
    });
  }, []);

  const addCarousel = useCallback((carousel: CouponCarousel) => {
    const prev = clientSnapshot.state;
    const slug = generateUniqueCampaignSlug(
      carousel.campaignName,
      prev.carousels,
      undefined,
      ["new"]
    );
    persistState({
      ...prev,
      carousels: [{ ...carousel, slug }, ...prev.carousels],
    });
  }, []);

  const updateCarousel = useCallback(
    (carousel: CouponCarousel) => {
      const prev = clientSnapshot.state;
      const existing = prev.carousels.find((c) => c.id === carousel.id);
      const nextSlug =
        existing &&
        existing.campaignName === carousel.campaignName &&
        carousel.slug
          ? carousel.slug
          : generateUniqueCampaignSlug(
              carousel.campaignName,
              prev.carousels,
              carousel.id,
              ["new"]
            );

      persistState({
        ...prev,
        carousels: prev.carousels.map((c) =>
          c.id === carousel.id ? { ...carousel, slug: nextSlug } : c
        ),
      });

      if (
        existing &&
        existing.slug !== nextSlug &&
        pathname === `/coupon-carousels/${existing.slug}`
      ) {
        router.replace(`/coupon-carousels/${nextSlug}`);
      }
    },
    [pathname, router]
  );

  const addTargetGroup = useCallback((tg: TargetGroup) => {
    const prev = clientSnapshot.state;
    persistState({ ...prev, targetGroups: [tg, ...prev.targetGroups] });
  }, []);

  const updateTargetGroup = useCallback((tg: TargetGroup) => {
    const prev = clientSnapshot.state;
    persistState({
      ...prev,
      targetGroups: prev.targetGroups.map((t) => (t.id === tg.id ? tg : t)),
    });
  }, []);

  const deleteTargetGroup = useCallback((id: string): boolean => {
    const prev = clientSnapshot.state;
    if (prev.campaigns.some((c) => c.targetGroupId === id)) {
      return false;
    }
    persistState({
      ...prev,
      targetGroups: prev.targetGroups.filter((t) => t.id !== id),
    });
    return true;
  }, []);

  const setTrackingLinks = useCallback((links: TrackingLink[]) => {
    const prev = clientSnapshot.state;
    persistState({ ...prev, trackingLinks: links });
  }, []);

  const resetDemoData = useCallback(() => {
    const seededLinks = generateMissingTrackingLinks({
      campaigns: INITIAL_SEED_DATA.campaigns,
      ads: INITIAL_SEED_DATA.ads,
      existingLinks: [],
      clickRecords: INITIAL_SEED_DATA.clickRecords || [],
    }).links;
    persistState({
      ...INITIAL_SEED_DATA,
      trackingLinks: seededLinks,
    });
  }, []);

  const t = getTranslator(lang);

  return {
    state,
    auth,
    lang,
    t,
    activeSection,
    hydrated,
    setLang,
    navigateTo,
    openCampaignDetails,
    openAdDetails,
    openCarouselDetails,
    openTargetGroupCampaigns,
    login,
    logout,
    updateAdminPassword,
    setTrackingLinks,
    addCampaign,
    updateCampaign,
    deleteCampaign,
    addAd,
    updateAd,
    deleteAd,
    addCarousel,
    updateCarousel,
    addTargetGroup,
    updateTargetGroup,
    deleteTargetGroup,
    resetDemoData,
    showToast,
    dismissToast,
  };
}
