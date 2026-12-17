"use client"

import type { ColumnDef, FilterFn } from "@tanstack/react-table"

import { OptionLabel } from "@/components/records/option-label"
import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { updatedAtColumn } from "@/components/records/updated-at"
import { matchesKhuPho } from "@/config/khu-pho"
import { labelOf } from "@/lib/format"
import { doiTuongType, typeOptions } from "@/lib/record-types"

import {
  GIOI_TINH,
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  type DoiTuong,
} from "../services/types/doi-tuong-types"

function column(
  key: keyof DoiTuong,
  title: string,
  cell?: (row: DoiTuong) => React.ReactNode
): ColumnDef<DoiTuong> {
  return {
    accessorKey: key,
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    ...(cell ? { cell: ({ row }) => cell(row.original) } : {}),
  }
}

/** One search box matching the full name, the alias and the neighborhood. */
const nameFilter: FilterFn<DoiTuong> = (row, _columnId, value: string) => {
  const query = value.toLocaleLowerCase("vi")
  return (
    matchesKhuPho(row.original.khuPho, value) ||
    [row.original.hoTen, row.original.tenGoiKhac].some((name) =>
      name?.toLocaleLowerCase("vi").includes(query)
    )
  )
}
nameFilter.autoRemove = (value) => !value

export const doiTuongColumns: ColumnDef<DoiTuong>[] = [
  {
    ...column("hoTen", "Họ và tên", (r) => (
      <span className="font-medium">{r.hoTen}</span>
    )),
    filterFn: nameFilter,
    enableHiding: false,
  },
  column("tenGoiKhac", "Tên gọi khác"),
  khuPhoColumn<DoiTuong>(),
  updatedAtColumn<DoiTuong>(),
  column("namSinh", "Năm sinh"),
  column("gioiTinh", "Giới tính", (r) => labelOf(GIOI_TINH, r.gioiTinh)),
  column("soCccd", "Số CCCD"),
  {
    ...column("loai", "Loại đối tượng", (r) => (
      <Badge variant="outline">
        {labelOf(typeOptions(LOAI_DOI_TUONG, [r.loai]), doiTuongType(r))}
      </Badge>
    )),
    // A record without a type is filtered as "unclassified".
    accessorKey: undefined,
    id: "loai",
    accessorFn: doiTuongType,
    filterFn: "equalsString",
  },
  {
    ...column("tinhTrang", "Tình trạng", (r) => {
      const option = TINH_TRANG_DOI_TUONG.find((o) => o.value === r.tinhTrang)
      return option ? <OptionLabel option={option} /> : null
    }),
    filterFn: "equalsString",
  },
  column("ghiChu", "Ghi chú", (r) => (
    <span className="block max-w-[200px] truncate" title={r.ghiChu}>
      {r.ghiChu}
    </span>
  )),
]
