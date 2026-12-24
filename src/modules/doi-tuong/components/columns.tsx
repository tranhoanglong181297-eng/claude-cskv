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
import { formatPhone, phoneEntriesOf, phoneSearchDigits } from "@/lib/phone"
import { doiTuongTypes, typeOptions } from "@/lib/record-types"

import {
  DIEN_QUAN_LY,
  GIOI_TINH,
  HIEN_TRANG_CU_TRU,
  KHONG_CO_DIEN_TA_TS,
  LOAI_DOI_TUONG,
  TINH_TRANG_DOI_TUONG,
  hasLoai,
  toDienQuanLyList,
  type DoiTuong,
} from "../services/types/doi-tuong-types"
import {
  hasNoActiveManagement,
  todayInVietnam,
} from "../services/management-expiry"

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

/**
 * One search box matching the full name, the alias, the neighborhood and the
 * phone numbers (a part of a number is enough).
 */
const nameFilter: FilterFn<DoiTuong> = (row, _columnId, value: string) => {
  const query = value.toLocaleLowerCase("vi")
  const digits = phoneSearchDigits(value)
  return (
    matchesKhuPho(row.original.khuPho, value) ||
    [row.original.hoTen, row.original.tenGoiKhac].some((name) =>
      name?.toLocaleLowerCase("vi").includes(query)
    ) ||
    (digits !== null &&
      phoneEntriesOf(row.original).some((entry) => entry.so.includes(digits)))
  )
}
nameFilter.autoRemove = (value) => !value

/** The management categories shown for a record ("Ma túy" subjects only). */
const managementEntries = (record: DoiTuong) =>
  hasLoai(record, "ma_tuy") ? toDienQuanLyList(record) : []

const inManagement: FilterFn<DoiTuong> = (row, columnId, value: string[]) => {
  const values = row.getValue<string[]>(columnId)
  return [value].flat().some((wanted) => values.includes(wanted))
}
inManagement.autoRemove = (value: string[]) => !value?.length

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
    ...column("soDienThoai", "Số điện thoại", (r) => {
      const entries = phoneEntriesOf(r)
      if (entries.length === 0) return null
      return (
        <div className="space-y-0.5">
          {entries.map((entry) => (
            <div key={entry.so} className="whitespace-nowrap">
              {formatPhone(entry)}
            </div>
          ))}
        </div>
      )
    }),
    enableSorting: false,
  },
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
  {
    ...column("dienQuanLy", "Diện quản lý", (r) => {
      const entries = managementEntries(r)
      if (entries.length === 0) return null
      return (
        <div className="space-y-1">
          {entries.map((entry) => {
            // Both dates are optional: show only the ones that exist.
            const from = entry.tuNgay ? formatDate(entry.tuNgay) : ""
            const to = entry.denNgay ? formatDate(entry.denNgay) : ""
            const period =
              from && to
                ? `${from} - ${to}`
                : from
                  ? `từ ${from}`
                  : to
                    ? `đến ${to}`
                    : ""
            return (
              <div key={entry.dienQuanLy}>
                {labelOf(DIEN_QUAN_LY, entry.dienQuanLy)}
                {period ? ` (${period})` : ""}
                {entry.soQuyetDinh ? ` · QĐ ${entry.soQuyetDinh}` : ""}
              </div>
            )
          })}
        </div>
      )
    }),
    // The values of the record, so the filter can match on any of them.
    accessorKey: undefined,
    id: "dienQuanLy",
    accessorFn: (r) => {
      const values: string[] = managementEntries(r).map(
        (entry) => entry.dienQuanLy
      )
      // "Ma túy" with no currently active category matches the filter-only
      // option "Diện TA,TS, đã từng QL".
      return hasNoActiveManagement(r, todayInVietnam())
        ? [...values, KHONG_CO_DIEN_TA_TS]
        : values
    },
    // Matches when the record has ANY of the chosen categories.
    filterFn: inManagement,
    // Alphabetical by its categories (in the order shown); none sorts last.
    sortingFn: (a, b) => {
      const key = (r: DoiTuong) =>
        managementEntries(r)
          .map((entry) => labelOf(DIEN_QUAN_LY, entry.dienQuanLy))
          .join(", ")
      const [x, y] = [key(a.original), key(b.original)]
      if (!x || !y) return Number(!x) - Number(!y)
      return x.localeCompare(y, "vi")
    },
  },
  {
    ...column("hienTrangCuTru", "Hiện trạng cư trú", (r) =>
      labelOf(HIEN_TRANG_CU_TRU, r.hienTrangCuTru)
    ),
    filterFn: "equalsString",
  },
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
