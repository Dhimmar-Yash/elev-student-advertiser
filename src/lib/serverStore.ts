import { INITIAL_SEED_DATA } from "./seedData";
import {
  generateMissingTrackingLinks,
  isValidDestinationUrl,
} from "./tracking";
import {
  Advertisement,
  Campaign,
  ClickRecord,
  CRMState,
  TrackingLink,
} from "@/types/crm";

interface ServerCRMStore {
  campaigns: Campaign[];
  ads: Advertisement[];
  targetGroups: CRMState["targetGroups"];
  clickRecords: ClickRecord[];
  trackingLinks: TrackingLink[];
  adminPassword: string;
}

const globalForStore = globalThis as unknown as {
  __skCrmServerStore?: ServerCRMStore;
};

function createInitialStore(): ServerCRMStore {
  const campaigns = INITIAL_SEED_DATA.campaigns.map((c) => ({ ...c }));
  const ads = INITIAL_SEED_DATA.ads.map((a) => ({ ...a }));
  const clickRecords = (INITIAL_SEED_DATA.clickRecords || []).map((r) => ({ ...r }));
  const { links } = generateMissingTrackingLinks({
    campaigns,
    ads,
    existingLinks: [],
    clickRecords,
  });

  return {
    campaigns,
    ads,
    targetGroups: INITIAL_SEED_DATA.targetGroups.map((tg) => ({ ...tg })),
    clickRecords,
    trackingLinks: links,
    adminPassword: "Admin123!",
  };
}

export function getServerStore(): ServerCRMStore {
  if (!globalForStore.__skCrmServerStore) {
    globalForStore.__skCrmServerStore = createInitialStore();
  }
  return globalForStore.__skCrmServerStore;
}

export function syncAdminStoreState(partial: {
  campaigns?: Campaign[];
  ads?: Advertisement[];
  targetGroups?: CRMState["targetGroups"];
  trackingLinks?: TrackingLink[];
}) {
  const store = getServerStore();
  if (Array.isArray(partial.campaigns)) {
    store.campaigns = partial.campaigns;
  }
  if (Array.isArray(partial.ads)) {
    store.ads = partial.ads;
  }
  if (Array.isArray(partial.targetGroups)) {
    store.targetGroups = partial.targetGroups;
  }
  if (Array.isArray(partial.trackingLinks)) {
    store.trackingLinks = partial.trackingLinks;
  } else {
    const synced = generateMissingTrackingLinks({
      campaigns: store.campaigns,
      ads: store.ads,
      existingLinks: store.trackingLinks,
      clickRecords: store.clickRecords,
    });
    store.trackingLinks = synced.links;
  }
}

export function syncAllServerTrackingLinks(): {
  links: TrackingLink[];
  createdCount: number;
} {
  const store = getServerStore();
  const result = generateMissingTrackingLinks({
    campaigns: store.campaigns,
    ads: store.ads,
    existingLinks: store.trackingLinks,
    clickRecords: store.clickRecords,
  });
  store.trackingLinks = result.links;
  return result;
}

export function testServerTrackingLink(linkId: string): TrackingLink | null {
  const store = getServerStore();
  const idx = store.trackingLinks.findIndex((l) => l.id === linkId);
  if (idx === -1) return null;
  const current = store.trackingLinks[idx];
  const valid = isValidDestinationUrl(current.destinationUrl);
  const updated: TrackingLink = {
    ...current,
    lastTestedAt: new Date().toISOString(),
    lastTestStatus: valid ? "ok" : "invalid_destination",
  };
  store.trackingLinks[idx] = updated;
  return updated;
}
