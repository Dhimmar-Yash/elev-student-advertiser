"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Advertisement,
  AuthState,
  Campaign,
  CouponCarousel,
  CRMState,
  Language,
  NavSection,
  TargetGroup,
} from "@/types/crm";
import { INITIAL_SEED_DATA } from "@/lib/seedData";
import { getTranslator } from "@/lib/i18n";
import { generateUniqueCampaignSlug } from "@/lib/utils";
import { resolveAreaFromLegacy } from "@/lib/areas";
import { validatePhoneNumber } from "@/lib/validation";
import { generateMissingTrackingLinks } from "@/lib/tracking";

export const ROUTE_MAP: Record<NavSection, string> = {
  dashboard: "/dashboard",
  campaigns: "/campaigns",
  liveAds: "/live-ads",
  carousels: "/coupon-carousels",
  reports: "/reports",
  targetGroups: "/target-groups",
  publishCalendar: "/publish-calendar",
  analysisInsights: "/analysis-insights",
  linksTracking: "/links-tracking",
};

const STORAGE_KEY_DATA = "sk_elev_ad_crm_data_v2";
const STORAGE_KEY_AUTH = "sk_elev_ad_crm_auth_v1";
const STORAGE_KEY_LANG = "sk_elev_ad_crm_lang_v1";

interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface CRMContextValue {
  state: CRMState;
  auth: AuthState;
  lang: Language;
  t: ReturnType<typeof getTranslator>;
  activeSection: NavSection;
  toasts: ToastMessage[];
  hydrated: boolean;
  setLang: (lang: Language) => void;
  navigateTo: (section: NavSection) => void;
  openCampaignDetails: (id: string) => void;
  openAdDetails: (id: string) => void;
  openCarouselDetails: (id: string) => void;
  openTargetGroupCampaigns: (id: string) => void;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateAdminPassword: (newPassword: string) => void;
  setTrackingLinks: (links: import("@/types/crm").TrackingLink[]) => void;
  addCampaign: (campaign: Campaign) => void;
  updateCampaign: (campaign: Campaign) => void;
  deleteCampaign: (id: string) => void;
  addAd: (ad: Advertisement) => void;
  updateAd: (ad: Advertisement) => void;
  deleteAd: (id: string) => void;
  addCarousel: (carousel: CouponCarousel) => void;
  updateCarousel: (carousel: CouponCarousel) => void;
  addTargetGroup: (tg: TargetGroup) => void;
  updateTargetGroup: (tg: TargetGroup) => void;
  deleteTargetGroup: (id: string) => boolean;
  resetDemoData: () => void;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_AUTH: AuthState = {
  isAuthenticated: false,
  adminEmail: "admin@studentkalender.no",
  password: "Admin123!",
};

const CRMContext = createContext<CRMContextValue | null>(null);

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [state, setState] = useState<CRMState>(INITIAL_SEED_DATA);
  const [auth, setAuth] = useState<AuthState>(DEFAULT_AUTH);
  const [lang, setLangState] = useState<Language>("en");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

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

  useEffect(() => {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY_DATA);
      if (savedData) {
        const parsed = JSON.parse(savedData) as CRMState;
        if (parsed && Array.isArray(parsed.campaigns) && Array.isArray(parsed.ads)) {
          const sanitizeLegacyPhones = (phones?: string[]) =>
            (phones || [])
              .map((p) => String(p).trim().replace(/^\+/, ""))
              .filter((p) => validatePhoneNumber(p).valid);

          const normalizedTargetGroups: TargetGroup[] = (parsed.targetGroups || []).map(
            (tg) => {
              const resolved = resolveAreaFromLegacy(tg.areaId, tg.area);
              return {
                ...tg,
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
            normalizedCampaigns.push({
              ...c,
              slug,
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
            normalizedAds.push({
              ...ad,
              slug,
              phoneNumbers: sanitizeLegacyPhones(ad.phoneNumbers),
            });
          }
          const normalizedCarousels: CouponCarousel[] = [];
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
            normalizedCarousels.push({
              ...car,
              slug,
              areaId: resolved.areaId,
              area: resolved.areaName,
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

          setState({
            ...parsed,
            targetGroups: normalizedTargetGroups,
            campaigns: normalizedCampaigns,
            ads: normalizedAds,
            carousels: normalizedCarousels,
            existingUsers: normalizedExistingUsers,
            clickRecords: backfilledClickRecords,
            trackingLinks: backfilledTrackingLinks,
          });
        }
      } else {
        const seededLinks = generateMissingTrackingLinks({
          campaigns: INITIAL_SEED_DATA.campaigns,
          ads: INITIAL_SEED_DATA.ads,
          existingLinks: [],
          clickRecords: INITIAL_SEED_DATA.clickRecords || [],
        }).links;
        setState((prev) => ({
          ...prev,
          trackingLinks:
            prev.trackingLinks && prev.trackingLinks.length > 0
              ? prev.trackingLinks
              : seededLinks,
        }));
      }
      const savedAuth = localStorage.getItem(STORAGE_KEY_AUTH);
      if (savedAuth) {
        const parsedAuth = JSON.parse(savedAuth) as AuthState;
        setAuth({
          ...DEFAULT_AUTH,
          ...parsedAuth,
        });
      }
      const savedLang = localStorage.getItem(STORAGE_KEY_LANG);
      if (savedLang === "en" || savedLang === "no") {
        setLangState(savedLang);
      }
    } catch {
      // Fallback to defaults if localStorage is unavailable or corrupt
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(auth));
    } catch {
      // ignore
    }
  }, [auth, hydrated]);

  // Ensure server session cookie stays aligned after refresh/re-hydration
  useEffect(() => {
    if (!hydrated || !auth.isAuthenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!data?.session) {
          await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: auth.adminEmail,
              password: auth.password,
            }),
          });
        }
        await fetch("/api/crm-sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaigns: state.campaigns,
            ads: state.ads,
            targetGroups: state.targetGroups,
            trackingLinks: state.trackingLinks,
            adminPassword: auth.password,
          }),
        });
      } catch {
        // ignore background sync failure
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    hydrated,
    auth.isAuthenticated,
    auth.adminEmail,
    auth.password,
    state.campaigns,
    state.ads,
    state.targetGroups,
    state.trackingLinks,
  ]);

  const setLang = (nextLang: Language) => {
    setLangState(nextLang);
    try {
      localStorage.setItem(STORAGE_KEY_LANG, nextLang);
    } catch {
      // ignore
    }
  };

  const showToast = (
    message: string,
    type: "success" | "error" | "info" = "success"
  ) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const navigateTo = (section: NavSection) => {
    router.push(ROUTE_MAP[section]);
  };

  const openCampaignDetails = (slugOrId: string) => {
    const target = state.campaigns.find(
      (c) => c.slug === slugOrId || c.id === slugOrId
    );
    if (target) {
      router.push(`/campaigns/${target.slug}`);
    } else {
      router.push(`/campaigns/${slugOrId}`);
    }
  };

  const openAdDetails = (slugOrId: string) => {
    const target = state.ads.find(
      (a) => a.slug === slugOrId || a.id === slugOrId
    );
    if (target) {
      router.push(`/live-ads/${target.slug}`);
    } else {
      router.push(`/live-ads/${slugOrId}`);
    }
  };

  const openCarouselDetails = (slugOrId: string) => {
    const target = state.carousels.find(
      (c) => c.slug === slugOrId || c.id === slugOrId
    );
    if (target) {
      router.push(`/coupon-carousels/${target.slug}`);
    } else {
      router.push(`/coupon-carousels/${slugOrId}`);
    }
  };

  const openTargetGroupCampaigns = (id: string) => {
    router.push(`/target-groups/${id}/campaigns`);
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    const isAdminMatch =
      cleanEmail === auth.adminEmail.toLowerCase() &&
      password === auth.password;

    if (!isAdminMatch) {
      return false;
    }

    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!res.ok) {
        return false;
      }
    } catch {
      return false;
    }

    setAuth((prev) => ({
      ...prev,
      isAuthenticated: true,
    }));
    if (pathname === "/") {
      router.push("/dashboard");
    }
    return true;
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {
      // ignore
    }
    setAuth((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
    router.push("/");
  };

  const updateAdminPassword = (newPassword: string) => {
    setAuth((prev) => ({ ...prev, password: newPassword }));
  };

  const addCampaign = (campaign: Campaign) => {
    setState((prev) => {
      const slug = generateUniqueCampaignSlug(campaign.name, prev.campaigns);
      return {
        ...prev,
        campaigns: [{ ...campaign, slug }, ...prev.campaigns],
      };
    });
  };

  const updateCampaign = (campaign: Campaign) => {
    const existing = state.campaigns.find((c) => c.id === campaign.id);
    const nextSlug =
      existing && existing.name === campaign.name && campaign.slug
        ? campaign.slug
        : generateUniqueCampaignSlug(
            campaign.name,
            state.campaigns,
            campaign.id
          );

    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === campaign.id ? { ...campaign, slug: nextSlug } : c
      ),
    }));

    if (existing && existing.slug !== nextSlug && pathname === `/campaigns/${existing.slug}`) {
      router.replace(`/campaigns/${nextSlug}`);
    }
  };

  const deleteCampaign = (id: string) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.filter((c) => c.id !== id),
      ads: prev.ads.filter((a) => a.campaignId !== id),
    }));
  };

  const addAd = (ad: Advertisement) => {
    setState((prev) => {
      const slug = generateUniqueCampaignSlug(ad.title, prev.ads);
      const nextAds = [{ ...ad, slug }, ...prev.ads];
      const nextLinks = generateMissingTrackingLinks({
        campaigns: prev.campaigns,
        ads: nextAds,
        existingLinks: prev.trackingLinks || [],
        clickRecords: prev.clickRecords || [],
      }).links;
      return { ...prev, ads: nextAds, trackingLinks: nextLinks };
    });
  };

  const updateAd = (ad: Advertisement) => {
    const existing = state.ads.find((a) => a.id === ad.id);
    const nextSlug =
      existing && existing.title === ad.title && ad.slug
        ? ad.slug
        : generateUniqueCampaignSlug(ad.title, state.ads, ad.id);

    setState((prev) => {
      const nextAds = prev.ads.map((a) =>
        a.id === ad.id ? { ...ad, slug: nextSlug } : a
      );
      const nextLinks = generateMissingTrackingLinks({
        campaigns: prev.campaigns,
        ads: nextAds,
        existingLinks: prev.trackingLinks || [],
        clickRecords: prev.clickRecords || [],
      }).links;
      return { ...prev, ads: nextAds, trackingLinks: nextLinks };
    });

    if (existing && existing.slug !== nextSlug && pathname === `/live-ads/${existing.slug}`) {
      router.replace(`/live-ads/${nextSlug}`);
    }
  };

  const deleteAd = (id: string) => {
    setState((prev) => ({
      ...prev,
      ads: prev.ads.filter((a) => a.id !== id),
      carousels: prev.carousels.map((car) => ({
        ...car,
        adIds: car.adIds.filter((adId) => adId !== id),
      })),
    }));
  };

  const addCarousel = (carousel: CouponCarousel) => {
    setState((prev) => {
      const slug = generateUniqueCampaignSlug(
        carousel.campaignName,
        prev.carousels,
        undefined,
        ["new"]
      );
      return {
        ...prev,
        carousels: [{ ...carousel, slug }, ...prev.carousels],
      };
    });
  };

  const updateCarousel = (carousel: CouponCarousel) => {
    const existing = state.carousels.find((c) => c.id === carousel.id);
    const nextSlug =
      existing && existing.campaignName === carousel.campaignName && carousel.slug
        ? carousel.slug
        : generateUniqueCampaignSlug(
            carousel.campaignName,
            state.carousels,
            carousel.id,
            ["new"]
          );

    setState((prev) => ({
      ...prev,
      carousels: prev.carousels.map((c) =>
        c.id === carousel.id ? { ...carousel, slug: nextSlug } : c
      ),
    }));

    if (
      existing &&
      existing.slug !== nextSlug &&
      pathname === `/coupon-carousels/${existing.slug}`
    ) {
      router.replace(`/coupon-carousels/${nextSlug}`);
    }
  };

  const addTargetGroup = (tg: TargetGroup) => {
    setState((prev) => ({ ...prev, targetGroups: [tg, ...prev.targetGroups] }));
  };

  const updateTargetGroup = (tg: TargetGroup) => {
    setState((prev) => ({
      ...prev,
      targetGroups: prev.targetGroups.map((t) => (t.id === tg.id ? tg : t)),
    }));
  };

  const deleteTargetGroup = (id: string): boolean => {
    const isLinked = state.campaigns.some((c) => c.targetGroupId === id);
    if (isLinked) {
      return false;
    }
    setState((prev) => ({
      ...prev,
      targetGroups: prev.targetGroups.filter((t) => t.id !== id),
    }));
    return true;
  };

  const setTrackingLinks = (links: import("@/types/crm").TrackingLink[]) => {
    setState((prev) => ({ ...prev, trackingLinks: links }));
  };

  const resetDemoData = () => {
    const seededLinks = generateMissingTrackingLinks({
      campaigns: INITIAL_SEED_DATA.campaigns,
      ads: INITIAL_SEED_DATA.ads,
      existingLinks: [],
      clickRecords: INITIAL_SEED_DATA.clickRecords || [],
    }).links;
    const nextSeed: CRMState = {
      ...INITIAL_SEED_DATA,
      trackingLinks: seededLinks,
    };
    setState(nextSeed);
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(nextSeed));
    } catch {
      // ignore
    }
  };

  const t = getTranslator(lang);

  return (
    <CRMContext.Provider
      value={{
        state,
        auth,
        lang,
        t,
        activeSection,
        toasts,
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
      }}
    >
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) {
    throw new Error("useCRM must be used within a CRMProvider");
  }
  return ctx;
}
