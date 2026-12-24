"use client"

import type { ColumnDef, FilterFn } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { updatedAtColumn } from "@/components/records/updated-at"
import { Badge } from "@/components/ui/badge"
import { matchesKhuPho } from "@/config/khu-pho"
import { labelOf } from "@/lib/format"

import { LOAI_NGHI_VAN, type NghiVan } from "../services/types/nghi-van-types"
import { LienQuanBadge } from "./lien-quan-links"

function column(
  key: keyof NghiVan,
  title: string,
  cell?: (row: NghiVan) => React.ReactNode
): ColumnDef<NghiVan> {
  return {
    accessorKey: key,
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    ...(cell ? { cell: ({ row }) => cell(row.original) } : {}),
  }
}

/** Long text cut to two lines; the full text is in the details. */
const clamp = (text?: string) => (
  <span
    className="line-clamp-2 max-w-[280px] min-w-[180px] whitespace-pre-line"
    title={text}
  >
    {text}
  </span>
)

/** One search box over every text field. */
const keywordFilter: FilterFn<NghiVan> = (row, _columnId, value: string) => {
  const query = value.toLocaleLowerCase("vi")
  const record = row.original
  return (
    matchesKhuPho(record.khuPho, value) ||
    [
      record.ten,
      record.thongTin,
      record.diaChi,
      record.ghiChu,
      ...(record.lienQuan ?? []).map((item) => item.ten),
    ].some((text) => text?.toLocaleLowerCase("vi").includes(query))
  )
}
keywordFilter.autoRemove = (value) => !value

export const nghiVanColumns: ColumnDef<NghiVan>[] = [
  {
    ...column("loai", "Loại", (r) => (
      <Badge variant="outline">{labelOf(LOAI_NGHI_VAN, r.loai)}</Badge>
    )),
    filterFn: "equalsString",
  },
  {
    ...column("ten", "Tên người / Tụ điểm", (r) => (
      <span className="font-medium">{r.ten}</span>
    )),
    filterFn: keywordFilter,
    enableHiding: false,
  },
  column("thongTin", "Thông tin nghi vấn", (r) => clamp(r.thongTin)),
  {
    ...column("lienQuan", "Đối tượng liên quan", (r) => (
      <div className="flex max-w-[260px] flex-wrap gap-1">
        {r.lienQuan?.map((item, index) => (
          <LienQuanBadge key={index} item={item} />
        ))}
      </div>
    )),
    enableSorting: false,
  },
  column("diaChi", "Địa chỉ"),
  khuPhoColumn<NghiVan>(),
  column("ghiChu", "Ghi chú", (r) => clamp(r.ghiChu)),
  column("soHinhAnh", "Số hình ảnh"),
  column("nguoiCapNhat", "Người cập nhật"),
  updatedAtColumn<NghiVan>(),
]
