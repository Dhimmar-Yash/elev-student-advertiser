export interface AreaItem {
  areaId: number;
  areaName: string;
}

export const AREAS: readonly AreaItem[] = [
  { areaId: 2, areaName: "Viken - Romerike & Follo" },
  { areaId: 3, areaName: "Buskerud" },
  { areaId: 4, areaName: "Vestfold" },
  { areaId: 6, areaName: "Oslo & Akershus" },
  { areaId: 7, areaName: "Østfold" },
  { areaId: 8, areaName: "Telemark" },
  { areaId: 9, areaName: "Rogaland" },
  { areaId: 10, areaName: "Vestland - Bergen" },
  { areaId: 11, areaName: "Innlandet" },
  { areaId: 12, areaName: "Møre & Romsdal" },
  { areaId: 13, areaName: "Troms" },
  { areaId: 14, areaName: "Nordland" },
  { areaId: 15, areaName: "Vestland - Sogn og Fjordane" },
  { areaId: 19, areaName: "Finnmark" },
  { areaId: 21, areaName: "Agder" },
  { areaId: 22, areaName: "Trøndelag" },
  { areaId: 23, areaName: "Asker & Bærum" },
] as const;

export const DEFAULT_AREA_ID = 6; // Oslo & Akershus

const AREA_BY_ID = new Map<number, AreaItem>(
  AREAS.map((area) => [area.areaId, area])
);

export function getAreaById(areaId: number | string | null | undefined): AreaItem | undefined {
  if (areaId === null || areaId === undefined || areaId === "") return undefined;
  const parsed = typeof areaId === "number" ? areaId : Number(areaId);
  if (!Number.isInteger(parsed)) return undefined;
  return AREA_BY_ID.get(parsed);
}

export function getAreaName(areaId: number | string | null | undefined): string {
  return getAreaById(areaId)?.areaName ?? "";
}

export function isValidAreaId(areaId: unknown): areaId is number {
  return typeof areaId === "number" && Number.isInteger(areaId) && AREA_BY_ID.has(areaId);
}

const LEGACY_AREA_MAP: Record<string, number> = {
  oslo: 6,
  "oslo & akershus": 6,
  "whole norway": 6,
  "hele norge": 6,
  "hele norge / sentralt": 6,
  akershus: 2,
  "viken - romerike & follo": 2,
  viken: 2,
  buskerud: 3,
  vestfold: 4,
  ostfold: 7,
  "østfold": 7,
  telemark: 8,
  rogaland: 9,
  stavanger: 9,
  bergen: 10,
  "vestland - bergen": 10,
  innlandet: 11,
  "more & romsdal": 12,
  "møre & romsdal": 12,
  troms: 13,
  tromso: 13,
  "tromsø": 13,
  nordland: 14,
  "vestland - sogn og fjordane": 15,
  finnmark: 19,
  agder: 21,
  kristiansand: 21,
  trondelag: 22,
  "trøndelag": 22,
  trondheim: 22,
  "asker & bærum": 23,
  "asker & baerum": 23,
  asker: 23,
  baerum: 23,
  "bærum": 23,
};

/**
 * Resolves a stored/legacy area string or numeric areaId into a valid static AreaItem.
 */
export function resolveAreaFromLegacy(
  areaId?: number | null,
  legacyAreaName?: string | null
): AreaItem {
  if (areaId !== undefined && areaId !== null) {
    const found = getAreaById(areaId);
    if (found) return found;
  }
  if (legacyAreaName) {
    const normalized = legacyAreaName.trim().toLowerCase();
    const directMatch = AREAS.find((a) => a.areaName.toLowerCase() === normalized);
    if (directMatch) return directMatch;

    const mappedId = LEGACY_AREA_MAP[normalized];
    if (mappedId !== undefined) {
      const mapped = getAreaById(mappedId);
      if (mapped) return mapped;
    }

    const partialMatch = AREAS.find(
      (a) =>
        a.areaName.toLowerCase().includes(normalized) ||
        normalized.includes(a.areaName.toLowerCase())
    );
    if (partialMatch) return partialMatch;
  }
  return AREA_BY_ID.get(DEFAULT_AREA_ID)!;
}
