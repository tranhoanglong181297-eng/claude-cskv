import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { updatedAtLabel } from "@/lib/updated-at"

import type { FormField } from "./record-form-dialog"

const TITLE = "Ngày cập nhật"

/** Set by the server, so it only appears in the read-only details. */
export const updatedAtField: FormField = {
  name: "updatedAt",
  label: TITLE,
  type: "computed",
  compute: (_values, record) => updatedAtLabel(record as { updatedAt?: string }),
  viewOnly: true,
}

export function updatedAtColumn<
  T extends { updatedAt?: string },
>(): ColumnDef<T> {
  return {
    id: "updatedAt",
    // The full ISO time, so that records of the same day sort correctly.
    accessorFn: (row) => row.updatedAt,
    sortingFn: "text",
    sortUndefined: "last",
    meta: { label: TITLE },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={TITLE} />
    ),
    cell: ({ row }) => updatedAtLabel(row.original),
  }
}
