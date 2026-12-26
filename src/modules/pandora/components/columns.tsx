"use client"

import type { ColumnDef, FilterFn } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { updatedAtColumn } from "@/components/records/updated-at"
import { Badge } from "@/components/ui/badge"
import { labelOf } from "@/lib/format"

import {
  TINH_TRANG,
  VAI_TRO,
  type Pandora,
} from "../services/types/pandora-types"

function column(
  key: keyof Pandora,
  title: string,
  cell?: (row: Pandora) => React.ReactNode
): ColumnDef<Pandora> {
  return {
    accessorKey: key,
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    ...(cell ? { cell: ({ row }) => cell(row.original) } : {}),
  }
}

/** One search box over the texts of a profile, except ids and accounts. */
const keywordFilter: FilterFn<Pandora> = (row, _columnId, value: string) => {
  const query = value.trim().toLocaleLowerCase("vi")
  const r = row.original
  const people = [r.giaDinh, r.banBe, r.nguoiLienQuan].flatMap(
    (list) => list ?? []
  )
  return [
    r.hoTen,
    r.tenGoiKhac,
    r.soCccd,
    r.soDienThoai,
    r.diaChi,
    r.ngheNghiep,
    r.hocVan,
    r.soVuViec,
    r.soThich,
    r.thoiQuen,
    r.noiThuongLui,
    r.phuongTien,
    r.diemManh,
    r.diemYeu,
    r.ghiChu,
    ...people.flatMap((item) => [item.hoTen, item.moiQuanHe, item.ghiChu]),
    ...(r.truongTuyChinh ?? []).flatMap((item) => [item.ten, item.giaTri]),
    ...(r.dienBien ?? []).flatMap((item) => [item.noiDung, item.nguon]),
    ...(r.hinhAnh ?? []).flatMap((item) => [item.ghiChu, item.nguon]),
  ].some((text) => text?.toLocaleLowerCase("vi").includes(query))
}
keywordFilter.autoRemove = (value) => !value

export const pandoraColumns: ColumnDef<Pandora>[] = [
  {
    ...column("hoTen", "Họ và tên", (r) => (
      <span className="font-medium">{r.hoTen}</span>
    )),
    filterFn: keywordFilter,
    enableHiding: false,
  },
  column("soVuViec", "Số vụ việc"),
  column("vaiTro", "Vai trò", (r) => labelOf(VAI_TRO, r.vaiTro)),
  {
    ...column("tinhTrang", "Tình trạng", (r) =>
      r.tinhTrang ? (
        <Badge
          variant={
            r.tinhTrang === "den_han"
              ? "destructive"
              : r.tinhTrang === "dang_mo"
                ? "secondary"
                : "outline"
          }
        >
          {labelOf(TINH_TRANG, r.tinhTrang)}
        </Badge>
      ) : null
    ),
    filterFn: "equals",
  },
  column("soHinhAnh", "Số hình ảnh"),
  column("nguoiCapNhat", "Người cập nhật"),
  updatedAtColumn<Pandora>(),
]
