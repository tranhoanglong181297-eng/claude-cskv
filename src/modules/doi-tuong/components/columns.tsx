"use client"

import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { formatDate, labelOf } from "@/lib/format"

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

export const doiTuongColumns: ColumnDef<DoiTuong>[] = [
  {
    ...column("hoTen", "Họ và tên", (r) => (
      <span className="font-medium">{r.hoTen}</span>
    )),
    filterFn: "includesString",
    enableHiding: false,
  },
  column("namSinh", "Năm sinh"),
  column("gioiTinh", "Giới tính", (r) => labelOf(GIOI_TINH, r.gioiTinh)),
  column("soCccd", "Số CCCD"),
  column("diaChi", "Địa chỉ"),
  column("toDanPho", "Tổ dân phố", (r) => `Tổ ${r.toDanPho}`),
  {
    ...column("loai", "Loại đối tượng", (r) => (
      <Badge variant="outline">{labelOf(LOAI_DOI_TUONG, r.loai)}</Badge>
    )),
    filterFn: "equalsString",
  },
  {
    ...column("tinhTrang", "Tình trạng", (r) => (
      <Badge
        variant={r.tinhTrang === "dang_quan_ly" ? "default" : "secondary"}
      >
        {labelOf(TINH_TRANG_DOI_TUONG, r.tinhTrang)}
      </Badge>
    )),
    filterFn: "equalsString",
  },
  column("ngayBatDau", "Ngày bắt đầu", (r) => formatDate(r.ngayBatDau)),
  column("ghiChu", "Ghi chú", (r) => (
    <span className="block max-w-[200px] truncate" title={r.ghiChu}>
      {r.ghiChu}
    </span>
  )),
]
