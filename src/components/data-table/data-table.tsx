"use client"

import * as React from "react"
import {
  type ColumnDef,
  type ColumnFiltersState,
  type RowSelectionState,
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
import { Button } from "@/components/ui/button"

import { selectColumn } from "@/components/data-table/select-column"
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
  /** Add a checkbox column; ticked rows are kept across pages and filters. */
  selectable?: boolean
  /** Stable row id, so a ticked row stays ticked when data is reloaded. */
  getRowId?: (data: TData) => string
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
  selectable = false,
  getRowId,
}: DataTableProps<TData>) {
  const allColumns = React.useMemo(
    () => [
      ...(selectable ? [selectColumn<TData>()] : []),
      sttColumn<TData>(),
      ...columns,
    ],
    [columns, selectable]
  )
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})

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
    state: { ...view.state, rowSelection },
    onRowSelectionChange: setRowSelection,
    getRowId,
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

  // Deleted records leave their id behind, so count the existing rows only.
  const selectedCount = table
    .getCoreRowModel()
    .rows.filter((row) => row.getIsSelected()).length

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
                  data-state={row.getIsSelected() ? "selected" : undefined}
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
      {selectedCount > 0 ? (
        <div className="flex items-center gap-2 px-2 text-sm text-muted-foreground">
          Đã chọn {selectedCount} dòng.
          <Button
            variant="link"
            size="sm"
            className="h-auto cursor-pointer p-0"
            onClick={() => table.resetRowSelection()}
          >
            Bỏ chọn
          </Button>
        </div>
      ) : null}
      <DataTablePagination table={table} />
    </div>
  )
}
