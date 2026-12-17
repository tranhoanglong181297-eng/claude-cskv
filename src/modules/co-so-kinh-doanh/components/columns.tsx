"use client"

import type { ColumnDef, FilterFn } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { updatedAtColumn } from "@/components/records/updated-at"
import { matchesKhuPho } from "@/config/khu-pho"
import { formatDate, labelOf } from "@/lib/format"
import { nganhTypes } from "@/lib/record-types"

import {
  LOAI_HINH_CO_SO,
  LOAI_HINH_KINH_DOANH,
  LOAI_NGANH_ANTT,
  TINH_TRANG_GIAY_ANTT,
  TRANG_THAI_CO_SO,
  isChuaCapGiayAntt,
  type CoSo,
} from "../services/types/co-so-types"

const EMPTY = "—"

function column(
  key: keyof CoSo,
  title: string,
  cell?: (row: CoSo) => React.ReactNode
): ColumnDef<CoSo> {
  return {
    accessorKey: key,
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    ...(cell ? { cell: ({ row }) => cell(row.original) } : {}),
  }
}

/** One search box matching the business name and the neighborhood. */
const nameFilter: FilterFn<CoSo> = (row, _columnId, value: string) =>
  matchesKhuPho(row.original.khuPho, value) ||
  row.original.tenCoSo
    .toLocaleLowerCase("vi")
    .includes(value.toLocaleLowerCase("vi"))
nameFilter.autoRemove = (value) => !value

export const coSoColumns: ColumnDef<CoSo>[] = [
  {
    ...column("tenCoSo", "Tên cơ sở", (r) => (
      <span className="font-medium">{r.tenCoSo}</span>
    )),
    filterFn: nameFilter,
    enableHiding: false,
  },
  {
    ...column("loaiHinh", "Loại hình", (r) =>
      labelOf(LOAI_HINH_CO_SO, r.loaiHinh)
    ),
    filterFn: "equalsString",
  },
  khuPhoColumn<CoSo>(),
  updatedAtColumn<CoSo>(),
  column("chuCoSo", "Chủ cơ sở", (r) => r.chuCoSo || EMPTY),
  column("namSinhChuCoSo", "Năm sinh chủ cơ sở", (r) => r.namSinhChuCoSo ?? EMPTY),
  column("soCccdChuCoSo", "Số CCCD chủ cơ sở", (r) => r.soCccdChuCoSo || EMPTY),
  column("soDienThoai", "Số điện thoại", (r) => r.soDienThoai || EMPTY),
  column("diaChi", "Địa chỉ"),
  column("nganhNghe", "Ngành nghề", (r) => r.nganhNghe || EMPTY),
  {
    id: "antt",
    accessorFn: (r) => (r.coDieuKienAntt ? "co" : "khong"),
    meta: { label: "Điều kiện ANTT" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Điều kiện ANTT" />
    ),
    cell: ({ row }) =>
      row.original.coDieuKienAntt ? (
        <Badge>Có</Badge>
      ) : (
        <Badge variant="secondary">Không</Badge>
      ),
    filterFn: "equalsString",
  },
  {
    id: "loaiNganhAntt",
    accessorFn: nganhTypes,
    meta: { label: "Loại ngành nghề ANTT" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Loại ngành nghề ANTT" />
    ),
    cell: ({ row }) => {
      const items = row.original.loaiNganhAntt ?? []
      if (items.length === 0) return EMPTY
      return (
        <div className="flex flex-wrap gap-1">
          {items.map((value) => (
            <Badge key={value} variant="secondary">
              {labelOf(LOAI_NGANH_ANTT, value)}
            </Badge>
          ))}
        </div>
      )
    },
    // OR: matches when ANY chosen industry is among the establishment's own.
    filterFn: "arrIncludesSome",
    enableSorting: false,
  },
  {
    id: "tinhTrangGiayAntt",
    // Only a business with ĐKANTT has a status; a missing value is "chua_cap".
    accessorFn: (r) =>
      r.loaiHinh === "co_dkantt"
        ? isChuaCapGiayAntt(r)
          ? "chua_cap"
          : "da_cap"
        : "",
    meta: { label: "Tình trạng Giấy ANTT" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Tình trạng Giấy ANTT" />
    ),
    cell: ({ row }) =>
      row.original.loaiHinh === "co_dkantt"
        ? labelOf(
            TINH_TRANG_GIAY_ANTT,
            isChuaCapGiayAntt(row.original) ? "chua_cap" : "da_cap"
          )
        : EMPTY,
    filterFn: "equalsString",
  },
  {
    ...column("coQuanQuanLy", "Cơ quan quản lý", (r) => r.coQuanQuanLy || ""),
    filterFn: "equalsString",
  },
  column("soGiayChungNhan", "Số GCN ANTT"),
  column("ngayCap", "Ngày cấp", (r) => formatDate(r.ngayCap)),
  column("soGpkd", "Số GPKD", (r) => r.soGpkd || EMPTY),
  column("soNhanVien", "Số nhân viên", (r) => r.soNhanVien ?? EMPTY),
  column("loaiHinhKinhDoanh", "Loại hình kinh doanh", (r) =>
    r.loaiHinhKinhDoanh
      ? labelOf(LOAI_HINH_KINH_DOANH, r.loaiHinhKinhDoanh)
      : EMPTY
  ),
  {
    ...column("trangThai", "Trạng thái", (r) => (
      <Badge variant="outline">
        {labelOf(TRANG_THAI_CO_SO, r.trangThai)}
      </Badge>
    )),
    filterFn: "equalsString",
  },
]
