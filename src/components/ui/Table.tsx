"use client";

import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagination } from "./Pagination";
import { SearchField } from "./SearchField";
import { Spinner } from "./Spinner";

export interface TableColumn<T> {
  key: string;
  header: React.ReactNode;
  render?: (row: T, index: number) => React.ReactNode;
  sortValue?: (row: T) => string | number | Date | null | undefined;
  className?: string;
  headerClassName?: string;
  sortable?: boolean;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string;
  loading?: boolean;
  loadingText?: string;
  emptyText?: string;
  emptyContent?: React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchKeys?: Array<(row: T) => string>;
  pageSize?: number;
  defaultSortKey?: string;
  defaultSortDir?: "asc" | "desc";
  onRowClick?: (row: T) => void;
  renderActions?: (row: T) => React.ReactNode;
  actionsHeader?: React.ReactNode;
  actionsHeaderClassName?: string;
  showingLabel?: string;
  ofLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
}

function compareSortValues(
  rawA: string | number | Date | null | undefined,
  rawB: string | number | Date | null | undefined
): number {
  const emptyA = rawA === null || rawA === undefined || rawA === "";
  const emptyB = rawB === null || rawB === undefined || rawB === "";
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;

  if (typeof rawA === "number" && typeof rawB === "number") {
    return rawA - rawB;
  }
  if (rawA instanceof Date && rawB instanceof Date) {
    return rawA.getTime() - rawB.getTime();
  }
  return String(rawA).localeCompare(String(rawB), undefined, {
    sensitivity: "base",
    numeric: true,
  });
}

function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  loadingText = "Loading...",
  emptyText = "No data",
  emptyContent,
  searchable = false,
  searchPlaceholder = "Search...",
  searchKeys,
  pageSize,
  defaultSortKey = null as unknown as string,
  defaultSortDir = "asc",
  onRowClick,
  renderActions,
  actionsHeader = "",
  actionsHeaderClassName = "",
  showingLabel = "Showing",
  ofLabel = "of",
  previousLabel = "Previous",
  nextLabel = "Next",
  className = "",
}: TableProps<T>) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey || null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(defaultSortDir);
  const [page, setPage] = useState(1);
  const [currentPageSize, setCurrentPageSize] = useState(pageSize ?? 10);

  const effectivePageSize = pageSize && pageSize > 0 ? currentPageSize : 0;

  const filteredData = useMemo(() => {
    if (!searchable || !query.trim() || !searchKeys?.length) return data;
    const lower = query.trim().toLowerCase();
    return data.filter((row) =>
      searchKeys.some((getter) => getter(row).toLowerCase().includes(lower))
    );
  }, [data, query, searchKeys, searchable]);

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return filteredData;
    const copy = [...filteredData];
    copy.sort((a, b) => {
      const result = compareSortValues(col.sortValue!(a), col.sortValue!(b));
      return sortDir === "asc" ? result : -result;
    });
    return copy;
  }, [columns, filteredData, sortDir, sortKey]);

  const totalPages =
    effectivePageSize > 0
      ? Math.max(1, Math.ceil(sortedData.length / effectivePageSize))
      : 1;
  const safePage = Math.min(page, totalPages);

  const paginatedData = useMemo(() => {
    if (effectivePageSize <= 0) return sortedData;
    const start = (safePage - 1) * effectivePageSize;
    return sortedData.slice(start, start + effectivePageSize);
  }, [effectivePageSize, safePage, sortedData]);

  const handleSort = (col: TableColumn<T>) => {
    if (!col.sortable || !col.sortValue) return;
    if (sortKey === col.key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(col.key);
      setSortDir("asc");
    }
    setPage(1);
  };

  const colSpan = columns.length + (renderActions ? 1 : 0);

  return (
    <div className={cn("w-full min-w-0", className)}>
      {searchable && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <SearchField
            value={query}
            onChange={(val) => {
              setQuery(val);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full sm:max-w-[260px]"
          />
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {columns.map((col) => {
                const isSortable = Boolean(col.sortable && col.sortValue);
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    onClick={isSortable ? () => handleSort(col) : undefined}
                    className={cn(
                      "text-left px-3 py-3 border-b border-[#EEF2F7] text-[13px] font-medium text-[#52627A] bg-[#F8FAFC] whitespace-nowrap leading-[1.3]",
                      isSortable ? "cursor-pointer select-none hover:text-[#17243B]" : "",
                      col.headerClassName
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {isSortable && (
                        <span aria-hidden="true" className="text-[#94A3B8] shrink-0">
                          {isSorted ? (
                            sortDir === "asc" ? (
                              <ArrowUp className="w-3.5 h-3.5 text-[#2563EB]" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 text-[#2563EB]" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5" />
                          )}
                        </span>
                      )}
                      {col.header}
                    </span>
                  </th>
                );
              })}
              {renderActions && (
                <th
                  className={cn(
                    "text-left px-3 py-3 border-b border-[#EEF2F7] text-[13px] font-medium text-[#52627A] bg-[#F8FAFC] whitespace-nowrap leading-[1.3]",
                    actionsHeaderClassName
                  )}
                >
                  {actionsHeader}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={colSpan}
                  className="p-[40px] text-center text-[13px] text-ink-muted"
                >
                  <div className="inline-flex items-center gap-2">
                    <Spinner size="small" label={loadingText} />
                    <span>{loadingText}</span>
                  </div>
                </td>
              </tr>
            ) : paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={colSpan}
                  className="p-[40px] text-center text-[13px] text-ink-muted"
                >
                  {emptyContent ?? emptyText}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, index) => (
                <tr
                  key={rowKey(row, index)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "border-b border-[#F1F5F9] last:border-b-0 hover:bg-[#EFF6FF]/60 transition-colors",
                    onRowClick ? "cursor-pointer" : ""
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "text-left px-3 py-3.5 text-[13.5px] leading-[1.35] text-[#334155] font-normal align-middle",
                        col.className
                      )}
                    >
                      {col.render
                        ? col.render(row, index)
                        : String(
                            (row as Record<string, unknown>)[col.key] ?? ""
                          )}
                    </td>
                  ))}
                  {renderActions && (
                    <td className="text-left px-3 py-3.5 text-[13.5px] leading-[1.35] align-middle whitespace-nowrap">
                      {renderActions(row)}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {effectivePageSize > 0 && sortedData.length > 0 && (
        <Pagination
          page={safePage}
          pageSize={effectivePageSize}
          total={sortedData.length}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setCurrentPageSize(nextSize);
            setPage(1);
          }}
        />
      )}
    </div>
  );
}

type PrimitiveTableProps = React.HTMLAttributes<HTMLTableElement> & {
  columns?: undefined;
  data?: undefined;
  rowKey?: undefined;
};

type TableComponent = {
  <T>(props: TableProps<T>): React.ReactElement;
  (props: PrimitiveTableProps & React.RefAttributes<HTMLTableElement>): React.ReactElement;
  displayName?: string;
};

const TableImpl = React.forwardRef<
  HTMLTableElement,
  TableProps<unknown> | PrimitiveTableProps
>(function Table(props, ref) {
  if ("columns" in props && Array.isArray(props.columns) && "data" in props) {
    return <DataTable {...(props as TableProps<unknown>)} />;
  }
  const { className, ...rest } = props as PrimitiveTableProps;
  return (
    <div className="crm-table-wrap">
      <table ref={ref} className={cn("crm-table", className)} {...rest} />
    </div>
  );
});

const Table = TableImpl as unknown as TableComponent;
Table.displayName = "Table";

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn(className)} {...props} />
));
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody ref={ref} className={cn(className)} {...props} />
));
TableBody.displayName = "TableBody";

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn("border-t bg-[#F8FAFC] font-medium", className)}
    {...props}
  />
));
TableFooter.displayName = "TableFooter";

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr ref={ref} className={cn(className)} {...props} />
));
TableRow.displayName = "TableRow";

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th ref={ref} className={cn("crm-th", className)} {...props} />
));
TableHead.displayName = "TableHead";

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td ref={ref} className={cn("crm-td", className)} {...props} />
));
TableCell.displayName = "TableCell";

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-[#52627A]", className)}
    {...props}
  />
));
TableCaption.displayName = "TableCaption";

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};

export default Table;
