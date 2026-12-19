"use client"

import type { ColumnDef, FilterFn } from "@tanstack/react-table"
import { MapPin } from "lucide-react"

import { DataTableColumnHeader } from "@/components/data-table/column-header"
import { khuPhoColumn } from "@/components/records/khu-pho"
import { updatedAtColumn } from "@/components/records/updated-at"
import { Button } from "@/components/ui/button"
import { matchesKhuPho } from "@/config/khu-pho"
import { googleMapsUrl } from "@/lib/coordinates"

import type { DiaDiem } from "../services/types/dia-diem-types"

const EMPTY = "—"

/** Hidden column behind the search box. */
export const SEARCH_COLUMN = "tuKhoa"

function column(
  key: keyof DiaDiem,
  title: string,
  cell?: (row: DiaDiem) => React.ReactNode
): ColumnDef<DiaDiem> {
  return {
    accessorKey: key,
    meta: { label: title },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title={title} />
    ),
    ...(cell ? { cell: ({ row }) => cell(row.original) } : {}),
  }
}

/** One search box: name, owner, citizen ID, address and neighborhood. */
const searchFilter: FilterFn<DiaDiem> = (row, _columnId, value: string) => {
  const wanted = value.trim().toLocaleLowerCase("vi")
  const { tenDiaDiem, chuDiaDiem, soCccd, diaChi } = row.original
  return (
    matchesKhuPho(row.original.khuPho, value) ||
    [tenDiaDiem, chuDiaDiem, soCccd, diaChi].some((text) =>
      (text ?? "").toLocaleLowerCase("vi").includes(wanted)
    )
  )
}
searchFilter.autoRemove = (value) => !value

export const diaDiemColumns: ColumnDef<DiaDiem>[] = [
  {
    id: "stt",
    meta: { label: "STT" },
    header: "STT",
    enableSorting: false,
    // Position in the list as shown (follows sorting, filters and page).
    cell: ({ row, table }) => {
      const { pageIndex, pageSize } = table.getState().pagination
      return pageIndex * pageSize + table.getRowModel().rows.indexOf(row) + 1
    },
  },
  {
    ...column("tenDiaDiem", "Tên địa điểm", (r) => (
      <span className="font-medium">{r.tenDiaDiem}</span>
    )),
    enableHiding: false,
  },
  {
    id: SEARCH_COLUMN,
    accessorFn: (r) => r.tenDiaDiem,
    enableHiding: false,
    filterFn: searchFilter,
  },
  column("chuDiaDiem", "Chủ địa điểm", (r) => r.chuDiaDiem || EMPTY),
  column("namSinh", "Sinh năm", (r) => r.namSinh ?? EMPTY),
  column("soCccd", "Số CCCD", (r) => r.soCccd || EMPTY),
  column("diaChi", "Địa chỉ", (r) => r.diaChi || EMPTY),
  {
    ...column("viDo", "Maps", (r) =>
      typeof r.viDo === "number" && typeof r.kinhDo === "number" ? (
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-primary"
        >
          <a
            href={googleMapsUrl({ lat: r.viDo, lng: r.kinhDo })}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Mở bản đồ: ${r.tenDiaDiem}`}
            title="Mở Google Maps"
          >
            <MapPin />
          </a>
        </Button>
      ) : (
        EMPTY
      )
    ),
    enableSorting: false,
  },
  column("ghiChu", "Ghi chú", (r) => r.ghiChu || EMPTY),
  khuPhoColumn<DiaDiem>(),
  updatedAtColumn<DiaDiem>(),
]
