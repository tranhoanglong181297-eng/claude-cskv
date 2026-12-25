"use client"

import type { ColumnDef, FilterFn, Row } from "@tanstack/react-table"
import { Paperclip } from "lucide-react"

import { DataTableColumnHeader } from "@/components/data-table/column-header"
import type { SelectFilter } from "@/components/data-table/toolbar"
import type { FormField } from "@/components/records/record-form-dialog"
import { formatDate } from "@/lib/format"

import type { TepDinhKem } from "../services/types/tep-types"

export function column<T>(
  key: keyof T & string,
  title: string,
  cell?: (record: T) => React.ReactNode
): ColumnDef<T> {
  return {
    accessorKey: key,
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    ...(cell ? { cell: ({ row }) => cell(row.original) } : {}),
  }
}

export const dateColumn = <T,>(
  key: keyof T & string,
  title: string
): ColumnDef<T> => ({
  ...column<T>(key, title, (record) =>
    formatDate((record[key] as string | null) ?? undefined)
  ),
  // Stored as yyyy-MM-dd, so text order is date order.
  sortingFn: "text",
})

/** Long text cut to two lines; the full text is in the details. */
export const clampColumn = <T,>(key: keyof T & string, title: string) =>
  column<T>(key, title, (record) => (
    <span
      className="line-clamp-2 max-w-[280px] min-w-[160px] whitespace-pre-line"
      title={record[key] as string | undefined}
    >
      {record[key] as string | undefined}
    </span>
  ))

export const tepColumn = <
  T extends { tepDinhKem?: TepDinhKem[] },
>(): ColumnDef<T> => ({
  id: "tepDinhKem",
  accessorFn: (record) => record.tepDinhKem?.length ?? 0,
  meta: { label: "Tệp đính kèm" },
  header: ({ column }) => (
    <DataTableColumnHeader column={column} title="Tệp đính kèm" />
  ),
  cell: ({ row }) => {
    const count = row.original.tepDinhKem?.length ?? 0
    return count > 0 ? (
      <span className="inline-flex items-center gap-1">
        <Paperclip className="h-4 w-4" aria-hidden />
        {count}
      </span>
    ) : null
  },
})

/** One search box over several text values. */
export function keywordFilter<T>(
  texts: (record: T) => (string | null | undefined)[]
): FilterFn<T> {
  const filter: FilterFn<T> = (row: Row<T>, _columnId, value: string) => {
    const query = value.trim().toLocaleLowerCase("vi")
    return texts(row.original).some((text) =>
      text?.toLocaleLowerCase("vi").includes(query)
    )
  }
  filter.autoRemove = (value) => !value
  return filter
}

/** Exact match; also for numbers, which "equalsString" cannot compare. */
export const equalsValue = Object.assign(
  <T,>(row: Row<T>, columnId: string, value: string) =>
    String(row.getValue(columnId) ?? "") === value,
  { autoRemove: (value: unknown) => !value }
)

/**
 * A filter over the values found in the records. They are personal data, so
 * the choice is neither saved nor shown in the address bar.
 */
export function foundValuesFilter<T>(
  rows: T[],
  columnId: keyof T & string,
  allLabel: string,
  { newestFirst = false } = {}
): SelectFilter {
  const values = [
    ...new Set(rows.map((row) => String(row[columnId] ?? "")).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }))
  if (newestFirst) values.reverse()
  return {
    columnId,
    allLabel,
    options: values.map((value) => ({ value, label: value })),
    transient: true,
  }
}

export const toRows = <T,>(records: T[]) => records

export const ghiChuField: FormField = {
  name: "ghiChu",
  label: "Ghi chú",
  type: "textarea",
  wide: true,
}

/** "001099012345" -> "********2345". */
export const maskCccd = (value?: string | null) =>
  value ? `${"*".repeat(Math.max(value.length - 4, 0))}${value.slice(-4)}` : ""
