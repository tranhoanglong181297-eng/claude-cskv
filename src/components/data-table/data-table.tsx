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
import { DataTablePagination } from "./pagination"

interface DataTableProps<TData> {
  columns: ColumnDef<TData>[]
  data: TData[]
  initialFilters?: ColumnFiltersState
  initialVisibility?: VisibilityState
  initialSorting?: SortingState
  toolbar?: (table: TanstackTable<TData>) => React.ReactNode
  /** Change it to go back to page 1; new data alone keeps the current page. */
  pageResetKey?: number
  /** Called with the new column filters after every change (e.g. URL sync). */
  onFiltersChange?: (filters: ColumnFiltersState) => void
  /** Extra classes for a body row, from its data. */
  rowClassName?: (data: TData) => string | undefined
}

export function DataTable<TData>({
  columns,
  data,
  initialFilters = [],
  initialVisibility = {},
  initialSorting = [],
  toolbar,
  pageResetKey,
  onFiltersChange,
  rowClassName,
}: DataTableProps<TData>) {
  const [columnFilters, setColumnFilters] =
    React.useState<ColumnFiltersState>(initialFilters)
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>(initialVisibility)
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting)

  const allColumns = React.useMemo(
    () => [sttColumn<TData>(), ...columns],
    [columns]
  )

  const table = useReactTable({
    data,
    columns: allColumns,
    state: { sorting, columnVisibility, columnFilters },
    // Keep the page when records are reloaded, but not when the user
    // changes the filters or sorting.
    autoResetPageIndex: false,
    onSortingChange: (updater) => {
      setSorting(updater)
      table.setPageIndex(0)
    },
    onColumnFiltersChange: (updater) => {
      const next =
        typeof updater === "function" ? updater(columnFilters) : updater
      setColumnFilters(next)
      onFiltersChange?.(next)
      table.setPageIndex(0)
    },
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  React.useEffect(() => {
    table.setPageIndex(0)
  }, [table, pageResetKey])

  // An edited record can drop out of the filters and empty the last page.
  const { pageIndex } = table.getState().pagination
  const lastPage = Math.max(table.getPageCount() - 1, 0)
  React.useEffect(() => {
    if (pageIndex > lastPage) table.setPageIndex(lastPage)
  }, [table, pageIndex, lastPage])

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
