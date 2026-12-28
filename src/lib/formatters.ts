export function formatMoney(value: number): string {
  const formatted = new Intl.NumberFormat("nb-NO", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
  return `${formatted} kr`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("nb-NO").format(Number(value) || 0);
}

export function generateId(): string {
  return `id${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
