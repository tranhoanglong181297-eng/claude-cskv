"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { khuPhoLabel, matchesKhuPho } from "@/config/khu-pho"

import {
  LATEST_PERIOD,
  dateLabel,
  tongHo,
  tongNhanKhau,
} from "../services/dan-cu-periods"
import type { DanCu } from "../services/types/dan-cu-types"

export type DanCuRow = DanCu & { isLatest: boolean }

const number = new Intl.NumberFormat("vi-VN")

function column(
  id: string,
  title: string,
  value: (row: DanCuRow) => number | string | null,
  cell: (row: DanCuRow) => React.ReactNode = (row) => {
    const count = value(row)
    return count === null ? "—" : number.format(Number(count))
  }
): ColumnDef<DanCuRow> {
  return {
    id,
    // undefined, so that empty values sort last in both directions.
    accessorFn: (row) => value(row) ?? undefined,
    sortUndefined: "last",
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    cell: ({ row }) => cell(row.original),
    filterFn: "equalsString",
  }
}

/** Hidden column behind the search box (neighborhood name or date). */
export const SEARCH_COLUMN = "tuKhoa"

export const danCuColumns: ColumnDef<DanCuRow>[] = [
  khuPhoColumn<DanCuRow>(),
  {
    id: SEARCH_COLUMN,
    accessorFn: (row) => khuPhoLabel(row.khuPho),
    enableHiding: false,
    filterFn: (row, _id, value: string) =>
      matchesKhuPho(row.original.khuPho, value) ||
      dateLabel(row.original).includes(value.trim()),
  },
  {
    ...column(
      "ngayCapNhat",
      "Ngày cập nhật",
      (r) => r.ngayCapNhat,
      (r) => (
        <div className="flex items-center gap-2">
          {dateLabel(r)}
          {r.isLatest ? <Badge variant="outline">Mới nhất</Badge> : null}
        </div>
      )
    ),
    filterFn: (row, _id, value) =>
      value === LATEST_PERIOD
        ? row.original.isLatest
        : row.original.ngayCapNhat === value,
  },
  column("tongNhanKhau", "Tổng nhân khẩu", tongNhanKhau),
  column("tongHo", "Tổng hộ", tongHo),
  column("soThuongTru", "Nhân khẩu thường trú", (r) => r.soThuongTru),
  column("hoThuongTru", "Hộ thường trú", (r) => r.hoThuongTru),
  column("soTamTru", "Nhân khẩu tạm trú", (r) => r.soTamTru),
  column("hoTamTru", "Hộ tạm trú", (r) => r.hoTamTru),
]
