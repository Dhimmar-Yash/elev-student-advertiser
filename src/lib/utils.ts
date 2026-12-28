import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { AppTarget, Language } from "@/types/crm";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function slugifyCampaignName(name: string): string {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const slug = normalized
    .replace(/[\s_·/]+/g, "-")
    .replace(/[^a-z0-9-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return slug || "campaign";
}

export function generateUniqueCampaignSlug(
  name: string,
  existingItems: { id: string; slug?: string }[],
  excludeItemId?: string,
  reservedSlugs: string[] = []
): string {
  const base = slugifyCampaignName(name);
  const used = new Set([
    ...reservedSlugs,
    ...existingItems
      .filter((c) => c.id !== excludeItemId && Boolean(c.slug))
      .map((c) => c.slug as string),
  ]);

  if (!used.has(base)) {
    return base;
  }

  let counter = 2;
  while (used.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

export function formatNumber(value: number, lang: Language = "en"): string {
  const locale = lang === "no" ? "nb-NO" : "en-US";
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(
    Number(value) || 0
  );
}

export function formatCurrency(value: number, lang: Language = "en"): string {
  const formatted = formatNumber(Math.round(value), lang);
  return `${formatted} NOK`;
}

export function formatPercent(value: number): string {
  return `${(Number(value) || 0).toFixed(2)}%`;
}

export function calcCTR(clicks: number, views: number): number {
  if (!views || views <= 0) return 0;
  return (clicks / views) * 100;
}

export function calcCPC(consumption: number, clicks: number): number {
  if (!clicks || clicks <= 0) return 0;
  return consumption / clicks;
}

export function filterTargetGroupsByApp<T extends { application: AppTarget }>(
  targetGroups: T[],
  application: AppTarget
): T[] {
  if (application === "Both Apps") {
    return targetGroups;
  }
  return targetGroups.filter(
    (tg) => tg.application === application || tg.application === "Both Apps"
  );
}

export function calcCostPerConversation(
  consumption: number,
  conversations: number
): number {
  if (!conversations || conversations <= 0) return 0;
  return consumption / conversations;
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (cell: string | number) =>
    `"${String(cell ?? "").replace(/"/g, '""')}"`;
  const csvContent =
    "\ufeff" +
    [
      headers.map(escapeCell).join(";"),
      ...rows.map((r) => r.map(escapeCell).join(";")),
    ].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function isWithinDatePreset(
  dateStr: string,
  preset: string,
  customStart?: string,
  customEnd?: string,
  referenceDateStr = "2026-12-23"
): boolean {
  if (!dateStr || preset === "overall" || preset === "all" || preset === "lifetime") {
    return true;
  }
  const ref = new Date(referenceDateStr + "T23:59:59");
  const target = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(target.getTime())) return true;

  if (preset === "custom") {
    if (customStart && dateStr < customStart) return false;
    if (customEnd && dateStr > customEnd) return false;
    return true;
  }

  const diffDays = (ref.getTime() - target.getTime()) / (1000 * 60 * 60 * 24);
  switch (preset) {
    case "today":
      return dateStr === referenceDateStr || (diffDays >= 0 && diffDays <= 1);
    case "7d":
    case "week":
      return diffDays >= -30 && diffDays <= 7;
    case "month":
    case "30d":
      return diffDays >= -30 && diffDays <= 31;
    case "90d":
    case "3m":
      return diffDays >= -30 && diffDays <= 92;
    case "6m":
      return diffDays >= -30 && diffDays <= 183;
    case "1y":
    case "year":
      return diffDays >= -30 && diffDays <= 366;
    default:
      return true;
  }
}

export function createMockCreativeSvg(
  title: string,
  subtitle: string,
  accentHex = "#2563EB",
  badge = "OFFER"
): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#101E36"/>
        <stop offset="100%" stop-color="${accentHex}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="400" fill="url(#g)" rx="16"/>
    <circle cx="540" cy="70" r="110" fill="#ffffff" fill-opacity="0.08"/>
    <circle cx="100" cy="340" r="90" fill="#ffffff" fill-opacity="0.06"/>
    <rect x="44" y="48" width="130" height="32" rx="16" fill="#ffffff" fill-opacity="0.18"/>
    <text x="109" y="69" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="#ffffff" text-anchor="middle">${esc(badge)}</text>
    <text x="44" y="175" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="700" fill="#ffffff">${esc(title.slice(0, 28))}</text>
    <text x="44" y="218" font-family="Inter, Arial, sans-serif" font-size="18" fill="#dbeafe">${esc(subtitle.slice(0, 48))}</text>
    <rect x="44" y="280" width="180" height="44" rx="10" fill="#ffffff"/>
    <text x="134" y="308" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="700" fill="#101E36" text-anchor="middle">Studentkalender</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
