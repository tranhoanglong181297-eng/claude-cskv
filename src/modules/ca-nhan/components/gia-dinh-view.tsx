"use client"

import type { ColumnDef } from "@tanstack/react-table"

import type { FormField } from "@/components/records/record-form-dialog"
import { RecordPage } from "@/components/records/record-page"
import { updatedAtColumn, updatedAtField } from "@/components/records/updated-at"
import { Badge } from "@/components/ui/badge"
import { labelOf } from "@/lib/format"

import { giaDinhService } from "../services/ca-nhan-services"
import {
  giaDinhInputSchema,
  QUAN_HE,
  TINH_TRANG,
  type GiaDinh,
} from "../services/types/gia-dinh-types"
import {
  clampColumn,
  column,
  dateColumn,
  equalsValue,
  ghiChuField,
  keywordFilter,
  maskCccd,
  toRows,
} from "./table-helpers"

const fields: FormField[] = [
  {
    name: "quanHe",
    label: "Quan hệ",
    type: "select",
    options: QUAN_HE,
    required: true,
    placeholder: "Chọn quan hệ",
  },
  {
    name: "tinhTrang",
    label: "Tình trạng",
    type: "select",
    options: TINH_TRANG,
    required: true,
  },
  {
    name: "hoTen",
    label: "Họ và tên",
    type: "text",
    required: true,
    maxLength: 100,
  },
  { name: "ngaySinh", label: "Ngày sinh", type: "datetext" },
  {
    name: "soCccd",
    label: "Số CCCD",
    type: "text",
    digitsOnly: true,
    maxLength: 12,
    placeholder: "12 chữ số",
  },
  {
    name: "soDienThoai",
    label: "Số điện thoại",
    type: "text",
    placeholder: "10 chữ số",
    maxLength: 20,
  },
  { name: "ngheNghiep", label: "Nghề nghiệp", type: "text", maxLength: 200 },
  { name: "noiCongTac", label: "Nơi công tác", type: "text", maxLength: 300 },
  {
    name: "noiOHienNay",
    label: "Nơi ở hiện nay",
    type: "text",
    maxLength: 300,
    wide: true,
  },
  ghiChuField,
  updatedAtField,
]

const columns: ColumnDef<GiaDinh>[] = [
  {
    ...column<GiaDinh>("quanHe", "Quan hệ", (r) => (
      <Badge variant="outline">{labelOf(QUAN_HE, r.quanHe)}</Badge>
    )),
    filterFn: equalsValue,
  },
  {
    ...column<GiaDinh>("hoTen", "Họ và tên", (r) => (
      <span className="font-medium">{r.hoTen}</span>
    )),
    filterFn: keywordFilter<GiaDinh>((r) => [
      r.hoTen,
      r.soCccd,
      r.soDienThoai,
      r.ngheNghiep,
      r.noiCongTac,
      r.noiOHienNay,
      r.ghiChu,
    ]),
    enableHiding: false,
  },
  dateColumn("ngaySinh", "Ngày sinh"),
  {
    ...column<GiaDinh>("soCccd", "Số CCCD", (r) => (
      <span className="tabular-nums">{maskCccd(r.soCccd)}</span>
    )),
    enableSorting: false,
  },
  column("ngheNghiep", "Nghề nghiệp"),
  column("noiCongTac", "Nơi công tác"),
  column("noiOHienNay", "Nơi ở hiện nay"),
  column("soDienThoai", "Số điện thoại"),
  {
    ...column<GiaDinh>("tinhTrang", "Tình trạng", (r) =>
      labelOf(TINH_TRANG, r.tinhTrang)
    ),
    filterFn: equalsValue,
  },
  clampColumn("ghiChu", "Ghi chú"),
  updatedAtColumn(),
]

const filters = () => [
  { columnId: "quanHe", allLabel: "Tất cả quan hệ", options: QUAN_HE },
  { columnId: "tinhTrang", allLabel: "Tất cả tình trạng", options: TINH_TRANG },
]

const defaultValues = { tinhTrang: "con_song" }
const initialVisibility = { ghiChu: false, updatedAt: false }
const view = { columnId: "hoTen", title: "Chi tiết thành viên gia đình" }

export function GiaDinhView() {
  return (
    <RecordPage
      title="Thông tin gia đình"
      description="Thành viên gia đình của bạn. Chỉ bạn xem được dữ liệu này."
      noun="thành viên gia đình"
      service={giaDinhService}
      excelUrl="/api/ca-nhan/gia-dinh"
      schema={giaDinhInputSchema}
      fields={fields}
      defaultValues={defaultValues}
      columns={columns}
      toRows={toRows}
      filters={filters}
      search={{
        columnId: "hoTen",
        placeholder: "Tìm theo họ tên, CCCD, nơi ở",
        transient: true,
      }}
      initialVisibility={initialVisibility}
      persistKey="table-ca-nhan-gia-dinh"
      ownRecords
      view={view}
      viewInMenu
      recordLabel={(record) => record.hoTen}
    />
  )
}
