"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { khuPhoLabel, matchesKhuPho } from "@/config/khu-pho"

import {
  LATEST_PERIOD,
  periodKey,
  periodLabel,
} from "../services/dan-cu-periods"
import type { DanCu } from "../services/types/dan-cu-types"

export type DanCuRow = DanCu & { isLatest: boolean }

const number = new Intl.NumberFormat("vi-VN")

function column(
  id: string,
  title: string,
  value: (row: DanCuRow) => number,
  cell: (row: DanCuRow) => React.ReactNode = (row) => number.format(value(row))
): ColumnDef<DanCuRow> {
  return {
    id,
    accessorFn: value,
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    cell: ({ row }) => cell(row.original),
    filterFn: "equalsString",
  }
}

/** Hidden column behind the search box (neighborhood name or period). */
export const SEARCH_COLUMN = "tuKhoa"

export const danCuColumns: ColumnDef<DanCuRow>[] = [
  khuPhoColumn<DanCuRow>(),
  {
    id: SEARCH_COLUMN,
    accessorFn: (row) => khuPhoLabel(row.khuPho),
    enableHiding: false,
    filterFn: (row, _id, value: string) =>
      matchesKhuPho(row.original.khuPho, value) ||
      periodLabel(row.original).includes(value.trim()),
  },
  {
    ...column("ky", "Kỳ", periodKey, (r) => (
      <div className="flex items-center gap-2">
        {periodLabel(r)}
        {r.isLatest ? <Badge variant="outline">Mới nhất</Badge> : null}
      </div>
    )),
    filterFn: (row, _id, value) =>
      value === LATEST_PERIOD
        ? row.original.isLatest
        : periodLabel(row.original) === value,
  },
  column("soHo", "Số hộ", (r) => r.soHo),
  column("soThuongTru", "Thường trú", (r) => r.soThuongTru),
  column("soTamTru", "Tạm trú", (r) => r.soTamTru),
  column("tongNhanKhau", "Tổng nhân khẩu", (r) => r.soThuongTru + r.soTamTru),
]
