"use client";

import { useMemo, useState } from "react";

export type SortDirection = "asc" | "desc" | null;
export type SortDataType = "text" | "number" | "date" | "status";

export interface SortConfig<K extends string = string> {
  key: K | null;
  direction: SortDirection;
}

export interface SortColumnDef<T> {
  type: SortDataType;
  getValue: (item: T) => string | number | Date | null | undefined;
}

const STATUS_ORDER: Record<string, number> = {
  Active: 1,
  Scheduled: 2,
  Draft: 3,
  Paused: 4,
  Completed: 5,
};

function compareValues(
  rawA: string | number | Date | null | undefined,
  rawB: string | number | Date | null | undefined,
  type: SortDataType
): number {
  const emptyA = rawA === null || rawA === undefined || rawA === "";
  const emptyB = rawB === null || rawB === undefined || rawB === "";
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;

  if (type === "number") {
    const numA = Number(rawA);
    const numB = Number(rawB);
    if (Number.isNaN(numA) && Number.isNaN(numB)) return 0;
    if (Number.isNaN(numA)) return 1;
    if (Number.isNaN(numB)) return -1;
    return numA - numB;
  }

  if (type === "date") {
    const timeA =
      rawA instanceof Date ? rawA.getTime() : new Date(String(rawA)).getTime();
    const timeB =
      rawB instanceof Date ? rawB.getTime() : new Date(String(rawB)).getTime();
    if (!Number.isNaN(timeA) && !Number.isNaN(timeB)) {
      return timeA - timeB;
    }
    return String(rawA).localeCompare(String(rawB));
  }

  if (type === "status") {
    const strA = String(rawA);
    const strB = String(rawB);
    const rankA = STATUS_ORDER[strA] ?? 99;
    const rankB = STATUS_ORDER[strB] ?? 99;
    if (rankA !== rankB) return rankA - rankB;
    return strA.localeCompare(strB, undefined, { sensitivity: "base" });
  }

  return String(rawA).localeCompare(String(rawB), undefined, {
    sensitivity: "base",
    numeric: true,
  });
}

export function useTableSort<T, K extends string>(
  items: T[],
  columns: Record<K, SortColumnDef<T>>,
  initialSort: SortConfig<K> = { key: null, direction: null }
) {
  const [sortConfig, setSortConfig] = useState<SortConfig<K>>(initialSort);

  const toggleSort = (key: K) => {
    setSortConfig((prev) => {
      if (prev.key !== key) {
        return { key, direction: "asc" };
      }
      if (prev.direction === "asc") {
        return { key, direction: "desc" };
      }
      return { key: null, direction: null };
    });
  };

  const resetSort = () => {
    setSortConfig({ key: null, direction: null });
  };

  const sortedItems = useMemo(() => {
    if (!sortConfig.key || !sortConfig.direction) {
      return items;
    }
    const col = columns[sortConfig.key];
    if (!col) return items;

    const factor = sortConfig.direction === "asc" ? 1 : -1;
    return [...items].sort((a, b) => {
      const result = compareValues(col.getValue(a), col.getValue(b), col.type);
      return result * factor;
    });
  }, [items, columns, sortConfig]);

  return {
    sortedItems,
    sortConfig,
    toggleSort,
    resetSort,
    setSortConfig,
  };
}
