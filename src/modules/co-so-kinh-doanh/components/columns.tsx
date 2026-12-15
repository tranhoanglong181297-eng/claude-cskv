"use client"

import type { ColumnDef, FilterFn } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { matchesKhuPho } from "@/config/khu-pho"
import { formatDate, labelOf } from "@/lib/format"

import {
  LOAI_HINH_CO_SO,
  LOAI_NGANH_ANTT,
  TRANG_THAI_CO_SO,
  type CoSo,
} from "../services/types/co-so-types"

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
  column("chuCoSo", "Chủ cơ sở"),
  column("soDienThoai", "Số điện thoại"),
  column("diaChi", "Địa chỉ"),
  column("nganhNghe", "Ngành nghề"),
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
    ...column("loaiNganhAntt", "Loại ngành nghề ANTT", (r) =>
      labelOf(LOAI_NGANH_ANTT, r.loaiNganhAntt)
    ),
    filterFn: "equalsString",
  },
  column("soGiayChungNhan", "Số GCN ANTT"),
  column("ngayCap", "Ngày cấp", (r) => formatDate(r.ngayCap)),
  {
    ...column("trangThai", "Trạng thái", (r) => (
      <Badge variant="outline">
        {labelOf(TRANG_THAI_CO_SO, r.trangThai)}
      </Badge>
    )),
    filterFn: "equalsString",
  },
]
