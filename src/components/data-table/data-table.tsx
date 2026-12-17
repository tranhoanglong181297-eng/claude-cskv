"use client"

import * as React from "react"
import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type Table as TanstackTable,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { sttColumn } from "@/components/data-table/stt-column"
import {
  columnIdsOf,
  useLastPageClamp,
  useTableViewState,
} from "@/hooks/use-table-view-state"
import type { FilterSpec } from "@/lib/preferences/table-state"
import { DataTablePagination } from "./pagination"

interface DataTableProps<TData> {
  columns: ColumnDef<TData>[]
  data: TData[]
  /** Save the table's view under this key, per user. */
  persistKey?: string
  filterSpecs?: FilterSpec[]
  defaultFilters?: ColumnFiltersState
  initialVisibility?: VisibilityState
  initialSorting?: SortingState
  toolbar?: (table: TanstackTable<TData>) => React.ReactNode
  /** Change it to go back to page 1; new data alone keeps the current page. */
  pageResetKey?: number
  /** Extra classes for a body row, from its data. */
  rowClassName?: (data: TData) => string | undefined
}

export function DataTable<TData>({
  columns,
  data,
  persistKey,
  filterSpecs = [],
  defaultFilters,
  initialVisibility,
  initialSorting,
  toolbar,
  pageResetKey,
  rowClassName,
}: DataTableProps<TData>) {
  const allColumns = React.useMemo(
    () => [sttColumn<TData>(), ...columns],
    [columns]
  )

  const view = useTableViewState({
    persistKey,
    columnIds: columnIdsOf(allColumns),
    filterSpecs,
    defaultFilters,
    defaultSorting: initialSorting,
    defaultVisibility: initialVisibility,
    syncUrl: true,
  })

  const table = useReactTable({
    data,
    columns: allColumns,
    ...view,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const resetKey = React.useRef(pageResetKey)
  React.useEffect(() => {
    // Not on mount: that would throw away the restored page.
    if (resetKey.current === pageResetKey) return
    resetKey.current = pageResetKey
    table.setPageIndex(0)
  }, [table, pageResetKey])

  useLastPageClamp(table)

  return (
    <div className="space-y-4">
      {toolbar?.(table)}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} colSpan={header.colSpan}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className={rowClassName?.(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={allColumns.length}
                  className="h-24 text-center"
                >
                  Không có dữ liệu.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} />
    </div>
  )
}
