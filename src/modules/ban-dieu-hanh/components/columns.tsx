"use client"

import type { ColumnDef, FilterFn } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { updatedAtColumn } from "@/components/records/updated-at"
import { matchesKhuPho } from "@/config/khu-pho"

import {
  CHUC_VU,
  chucVuRank,
  formatChucVu,
  type BanDieuHanh,
} from "../services/types/ban-dieu-hanh-types"

const EMPTY = "—"

/** Keeps records of ANY selected position (exact match, not substring). */
const inChucVu: FilterFn<BanDieuHanh> = (row, columnId, value: string[]) =>
  value.includes(row.getValue(columnId))
inChucVu.autoRemove = (value: string[]) => !value?.length

/** Hidden column behind the search box. */
export const SEARCH_COLUMN = "tuKhoa"

function column(
  key: keyof BanDieuHanh,
  title: string,
  cell?: (row: BanDieuHanh) => React.ReactNode
): ColumnDef<BanDieuHanh> {
  return {
    accessorKey: key,
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    ...(cell ? { cell: ({ row }) => cell(row.original) } : {}),
  }
}

/** One search box: name, citizen ID, phone number and neighborhood. */
const searchFilter: FilterFn<BanDieuHanh> = (row, _columnId, value: string) => {
  const wanted = value.trim().toLocaleLowerCase("vi")
  const { hoTen, soCccd, soDienThoai } = row.original
  return (
    matchesKhuPho(row.original.khuPho, value) ||
    [hoTen, soCccd, soDienThoai].some((text) =>
      (text ?? "").toLocaleLowerCase("vi").includes(wanted)
    )
  )
}
searchFilter.autoRemove = (value) => !value

export const banDieuHanhColumns: ColumnDef<BanDieuHanh>[] = [
  {
    ...column("hoTen", "Họ tên", (r) => (
      <span className="font-medium">{r.hoTen}</span>
    )),
    enableHiding: false,
  },
  {
    id: SEARCH_COLUMN,
    accessorFn: (r) => r.hoTen,
    enableHiding: false,
    filterFn: searchFilter,
  },
  khuPhoColumn<BanDieuHanh>(),
  column("namSinh", "Sinh năm", (r) => r.namSinh ?? EMPTY),
  column("noiThuongTru", "Nơi thường trú", (r) => r.noiThuongTru || EMPTY),
  column("soCccd", "Số CCCD", (r) => r.soCccd || EMPTY),
  {
    id: "chucVu",
    accessorFn: (r) => r.chucVu,
    meta: { label: "Chức vụ" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Chức vụ" />
    ),
    cell: ({ row }) => formatChucVu(row.original),
    filterFn: inChucVu,
    // Rank order: other positions, then ANCS Tổ trưởng → Tổ phó → Tổ viên.
    sortingFn: (a, b) =>
      CHUC_VU.findIndex((o) => o.value === a.original.chucVu) -
        CHUC_VU.findIndex((o) => o.value === b.original.chucVu) ||
      chucVuRank(a.original) - chucVuRank(b.original),
  },
  column("soDienThoai", "Số điện thoại", (r) => r.soDienThoai || EMPTY),
  updatedAtColumn<BanDieuHanh>(),
  column("ghiChu", "Ghi chú", (r) => (
    <span className="block max-w-[200px] truncate" title={r.ghiChu}>
      {r.ghiChu}
    </span>
  )),
]
