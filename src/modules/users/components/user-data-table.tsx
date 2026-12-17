"use client"

import * as React from "react"
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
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
import { statusOptions } from "./user-columns"
import { UserDataTableToolbar } from "./user-data-table-toolbar"
import { UserDataTablePagination } from "./user-data-table-pagination"
import type { Role, UserRole } from "../services/types/user-types"

interface UserDataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  roles: Role[]
  userRoles: UserRole[]
  onAddUser?: () => void
}

export function UserDataTable<TData, TValue>({
  columns,
  data,
  roles,
  userRoles,
  onAddUser,
}: UserDataTableProps<TData, TValue>) {
  const [rowSelection, setRowSelection] = React.useState({})
  const allColumns = React.useMemo(
    () => [sttColumn<TData>(), ...columns],
    [columns]
  )

  // Saved per account; kept out of the URL.
  const view = useTableViewState({
    persistKey: "table-users",
    columnIds: columnIdsOf(allColumns),
    filterSpecs: [
      {
        id: "status",
        multiple: true,
        values: statusOptions.map((option) => option.value),
      },
      { id: "gender", values: ["male", "female", "other"] },
      { id: "name", search: true },
    ],
    // `gender` is a filter-only column (gender shows under the name cell),
    // so it starts hidden but stays available to the toolbar filter.
    defaultVisibility: { gender: false },
  })

  const table = useReactTable({
    data,
    columns: allColumns,
    ...view,
    state: { ...view.state, rowSelection },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    meta: { roles, userRoles } as Record<string, unknown>,
  })
  useLastPageClamp(table)

  return (
    <div className="space-y-4">
      <UserDataTableToolbar table={table} onAddUser={onAddUser} />
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} colSpan={header.colSpan}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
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
                  Không có kết quả.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <UserDataTablePagination table={table} />
    </div>
  )
}
