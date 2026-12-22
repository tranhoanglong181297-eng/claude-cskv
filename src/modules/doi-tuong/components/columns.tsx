"use client"

import type { ColumnDef, FilterFn } from "@tanstack/react-table"

import { OptionLabel } from "@/components/records/option-label"
import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { updatedAtColumn } from "@/components/records/updated-at"
import { matchesKhuPho } from "@/config/khu-pho"
import { formatDate, labelOf } from "@/lib/format"
import { partialDateSortKey } from "@/lib/partial-date"
import { doiTuongTypes, typeOptions } from "@/lib/record-types"

import {
  DIEN_QUAN_LY,
  GIOI_TINH,
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  hasLoai,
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
  {
    ...column("namSinh", "Ngày, tháng, năm sinh"),
    // Chronological, not alphabetical: 1990 < 05/1990 < 12/05/1990 < 1991.
    sortingFn: (a, b) =>
      partialDateSortKey(a.original.namSinh) -
      partialDateSortKey(b.original.namSinh),
  },
  column("gioiTinh", "Giới tính", (r) => labelOf(GIOI_TINH, r.gioiTinh)),
  column("soCccd", "Số CCCD"),
  {
    ...column("loai", "Loại đối tượng", (r) => (
      <div className="flex flex-wrap gap-1">
        {doiTuongTypes(r).map((type) => (
          <Badge key={type} variant="outline">
            {labelOf(typeOptions(LOAI_DOI_TUONG, r.loai), type)}
          </Badge>
        ))}
      </div>
    )),
    // A record without a type is filtered as "unclassified".
    accessorKey: undefined,
    id: "loai",
    accessorFn: doiTuongTypes,
    // Matches when ANY of the subject's types is the chosen one.
    filterFn: (row, columnId, value: string | string[]) => {
      const types = row.getValue<string[]>(columnId)
      return [value].flat().some((wanted) => types.includes(wanted))
    },
    enableSorting: false,
  },
  {
    ...column("tinhTrang", "Tình trạng", (r) => {
      const option = TINH_TRANG_DOI_TUONG.find((o) => o.value === r.tinhTrang)
      return option ? <OptionLabel option={option} /> : null
    }),
    filterFn: "equalsString",
  },
  column("dienQuanLy", "Diện quản lý", (r) => {
    if (!hasLoai(r, "ma_tuy") || !r.dienQuanLy) return null
    // Both dates are optional: show only the ones that exist.
    const from = r.dienQuanLyTuNgay ? formatDate(r.dienQuanLyTuNgay) : ""
    const to = r.dienQuanLyDenNgay ? formatDate(r.dienQuanLyDenNgay) : ""
    const period =
      from && to ? `${from} - ${to}` : from ? `từ ${from}` : to ? `đến ${to}` : ""
    return (
      <span>
        {labelOf(DIEN_QUAN_LY, r.dienQuanLy)}
        {period ? ` (${period})` : ""}
        {r.soQuyetDinh ? ` · QĐ ${r.soQuyetDinh}` : ""}
      </span>
    )
  }),
  column("thadToiDanh", "Thi hành án cộng đồng", (r) => {
    if (!hasLoai(r, "thi_hanh_an_cong_dong") || !r.thadToiDanh) return null
    const from = r.thadTuNgay ? formatDate(r.thadTuNgay) : ""
    const to = r.thadDenNgay ? formatDate(r.thadDenNgay) : ""
    const period =
      from && to ? `${from} - ${to}` : from ? `từ ${from}` : to ? `đến ${to}` : ""
    return (
      <span>
        {r.thadToiDanh}
        {period ? ` (${period})` : ""}
      </span>
    )
  }),
  column("ghiChu", "Ghi chú", (r) => (
    <span className="block max-w-[200px] truncate" title={r.ghiChu}>
      {r.ghiChu}
    </span>
  )),
]
