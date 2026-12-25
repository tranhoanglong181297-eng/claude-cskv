"use client"

import type { ColumnDef } from "@tanstack/react-table"

import type { FormField } from "@/components/records/record-form-dialog"
import { RecordPage } from "@/components/records/record-page"
import { updatedAtColumn, updatedAtField } from "@/components/records/updated-at"

import { khenThuongService } from "../services/ca-nhan-services"
import {
  khenThuongInputSchema,
  type KhenThuong,
} from "../services/types/khen-thuong-types"
import {
  clampColumn,
  column,
  dateColumn,
  equalsValue,
  foundValuesFilter,
  ghiChuField,
  keywordFilter,
  tepColumn,
  toRows,
} from "./table-helpers"
import { tepField } from "./tep-field"

const SLUG = "khen-thuong"

const fields: FormField[] = [
  {
    name: "nam",
    label: "Năm",
    type: "text",
    digitsOnly: true,
    maxLength: 4,
    required: true,
  },
  {
    name: "capKhenThuong",
    label: "Cấp khen thưởng",
    type: "text",
    maxLength: 100,
  },
  {
    name: "hinhThuc",
    label: "Hình thức khen thưởng",
    type: "text",
    required: true,
    maxLength: 200,
    placeholder: "Ví dụ: Giấy khen",
  },
  { name: "danhHieu", label: "Danh hiệu", type: "text", maxLength: 200 },
  { name: "noiDung", label: "Nội dung thành tích", type: "textarea", wide: true },
  { name: "soQuyetDinh", label: "Số quyết định", type: "text", maxLength: 100 },
  { name: "ngayQuyetDinh", label: "Ngày quyết định", type: "datetext" },
  {
    name: "coQuanBanHanh",
    label: "Cơ quan ban hành",
    type: "text",
    maxLength: 200,
    wide: true,
  },
  tepField(SLUG),
  ghiChuField,
  updatedAtField,
]

const columns: ColumnDef<KhenThuong>[] = [
  { ...column<KhenThuong>("nam", "Năm"), filterFn: equalsValue },
  {
    ...column<KhenThuong>("hinhThuc", "Hình thức khen thưởng", (r) => (
      <span className="font-medium">{r.hinhThuc}</span>
    )),
    filterFn: keywordFilter<KhenThuong>((r) => [
      r.hinhThuc,
      r.danhHieu,
      r.noiDung,
      r.soQuyetDinh,
      r.coQuanBanHanh,
      r.ghiChu,
    ]),
    enableHiding: false,
  },
  column("danhHieu", "Danh hiệu"),
  clampColumn("noiDung", "Nội dung thành tích"),
  {
    ...column<KhenThuong>("capKhenThuong", "Cấp khen thưởng"),
    filterFn: equalsValue,
  },
  column("soQuyetDinh", "Số quyết định"),
  dateColumn("ngayQuyetDinh", "Ngày quyết định"),
  column("coQuanBanHanh", "Cơ quan ban hành"),
  tepColumn(),
  clampColumn("ghiChu", "Ghi chú"),
  updatedAtColumn(),
]

const filters = (rows: KhenThuong[]) => [
  foundValuesFilter(rows, "nam", "Tất cả năm", { newestFirst: true }),
  foundValuesFilter(rows, "capKhenThuong", "Tất cả cấp khen thưởng"),
]

const initialVisibility = {
  coQuanBanHanh: false,
  ghiChu: false,
  updatedAt: false,
}
const initialSorting = [{ id: "nam", desc: true }]
const view = { columnId: "hinhThuc", title: "Chi tiết khen thưởng" }

export function KhenThuongView() {
  return (
    <RecordPage
      title="Hình thức khen thưởng"
      description="Khen thưởng, danh hiệu của bạn. Chỉ bạn xem được dữ liệu này."
      noun="khen thưởng"
      service={khenThuongService}
      excelUrl={`/api/ca-nhan/${SLUG}`}
      schema={khenThuongInputSchema}
      fields={fields}
      defaultValues={{}}
      columns={columns}
      toRows={toRows}
      filters={filters}
      search={{
        columnId: "hinhThuc",
        placeholder: "Tìm theo hình thức, danh hiệu, thành tích",
        transient: true,
      }}
      initialVisibility={initialVisibility}
      initialSorting={initialSorting}
      persistKey="table-ca-nhan-khen-thuong"
      ownRecords
      view={view}
      viewInMenu
      recordLabel={(record) => `${record.hinhThuc} năm ${record.nam}`}
    />
  )
}
