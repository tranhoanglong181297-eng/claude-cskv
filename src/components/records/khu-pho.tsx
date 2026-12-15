import type { ColumnDef, FilterFn } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table/column-header"
import type { SelectFilter } from "@/components/data-table/toolbar"
import {
  KHU_PHO,
  WHOLE_WARD_LABEL,
  khuPhoLabel,
  khuPhoOrder,
} from "@/config/khu-pho"

import type { FormField } from "./record-form-dialog"

export const khuPhoField: FormField = {
  name: "khuPho",
  label: "Khu phố",
  type: "select",
  options: KHU_PHO,
  required: true,
  placeholder: "Chọn khu phố",
}

/** Multi-select: the filter value is a list, none selected = whole ward. */
export const khuPhoFilter: SelectFilter = {
  columnId: "khuPho",
  allLabel: WHOLE_WARD_LABEL,
  options: KHU_PHO,
  multiple: { noun: "khu phố" },
}

/** Keeps records of ANY selected neighborhood. */
const inSelection: FilterFn<unknown> = (row, columnId, value: string[]) =>
  value.includes(row.getValue(columnId))
inSelection.autoRemove = (value: string[]) => !value?.length

export function khuPhoColumn<T extends { khuPho: string }>(): ColumnDef<T> {
  return {
    accessorKey: "khuPho",
    meta: { label: "Khu phố" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Khu phố" />
    ),
    cell: ({ row }) => khuPhoLabel(row.original.khuPho),
    filterFn: inSelection as FilterFn<T>,
    sortingFn: (a, b) =>
      khuPhoOrder(a.original.khuPho) - khuPhoOrder(b.original.khuPho),
  }
}
