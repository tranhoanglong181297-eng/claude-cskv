"use client"

import type { ColumnDef } from "@tanstack/react-table"

import type { FormField } from "@/components/records/record-form-dialog"
import { RecordPage } from "@/components/records/record-page"
import { updatedAtColumn, updatedAtField } from "@/components/records/updated-at"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/format"

import { congTacService } from "../services/ca-nhan-services"
import {
  congTacInputSchema,
  HIEN_NAY,
  type CongTac,
} from "../services/types/cong-tac-types"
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

const SLUG = "qua-trinh-cong-tac"

const fields: FormField[] = [
  { name: "tuNgay", label: "Từ ngày", type: "datetext", required: true },
  {
    name: "denNgay",
    label: "Đến ngày",
    type: "datetext",
    required: true,
    visibleWhen: (values) => !values.hienNay,
    hideInView: true,
  },
  { name: "hienNay", label: `Đến nay (${HIEN_NAY})`, type: "switch", wide: true },
  {
    name: "donVi",
    label: "Đơn vị công tác",
    type: "text",
    required: true,
    maxLength: 200,
    wide: true,
  },
  { name: "chucVu", label: "Chức vụ", type: "text", maxLength: 200 },
  { name: "capBac", label: "Cấp bậc", type: "text", maxLength: 100 },
  { name: "nhiemVu", label: "Nhiệm vụ được giao", type: "textarea", wide: true },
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

const columns: ColumnDef<CongTac>[] = [
  dateColumn("tuNgay", "Từ ngày"),
  {
    ...column<CongTac>("denNgay", "Đến ngày", (r) =>
      r.hienNay ? (
        <Badge variant="outline">{HIEN_NAY}</Badge>
      ) : (
        formatDate(r.denNgay ?? undefined)
      )
    ),
    // "Hiện nay" counts as the latest end date.
    sortingFn: (a, b) => {
      const end = (r: CongTac) => (r.hienNay ? "9999" : (r.denNgay ?? ""))
      return end(a.original).localeCompare(end(b.original))
    },
  },
  {
    ...column<CongTac>("donVi", "Đơn vị công tác", (r) => (
      <span className="font-medium">{r.donVi}</span>
    )),
    filterFn: keywordFilter<CongTac>((r) => [
      r.donVi,
      r.chucVu,
      r.capBac,
      r.nhiemVu,
      r.soQuyetDinh,
      r.coQuanBanHanh,
      r.ghiChu,
    ]),
    enableHiding: false,
  },
  { ...column<CongTac>("chucVu", "Chức vụ"), filterFn: equalsValue },
  { ...column<CongTac>("capBac", "Cấp bậc"), filterFn: equalsValue },
  clampColumn("nhiemVu", "Nhiệm vụ được giao"),
  column("soQuyetDinh", "Số quyết định"),
  dateColumn("ngayQuyetDinh", "Ngày quyết định"),
  column("coQuanBanHanh", "Cơ quan ban hành"),
  tepColumn(),
  clampColumn("ghiChu", "Ghi chú"),
  updatedAtColumn(),
]

const filters = (rows: CongTac[]) => [
  foundValuesFilter(rows, "chucVu", "Tất cả chức vụ"),
  foundValuesFilter(rows, "capBac", "Tất cả cấp bậc"),
]

const initialVisibility = {
  ngayQuyetDinh: false,
  coQuanBanHanh: false,
  ghiChu: false,
  updatedAt: false,
}
const initialSorting = [{ id: "tuNgay", desc: true }]
const view = { columnId: "donVi", title: "Chi tiết quá trình công tác" }

export function CongTacView() {
  return (
    <RecordPage
      title="Quá trình công tác"
      description="Các giai đoạn công tác của bạn. Chỉ bạn xem được dữ liệu này."
      noun="quá trình công tác"
      service={congTacService}
      excelUrl={`/api/ca-nhan/${SLUG}`}
      schema={congTacInputSchema}
      fields={fields}
      defaultValues={{}}
      columns={columns}
      toRows={toRows}
      filters={filters}
      search={{
        columnId: "donVi",
        placeholder: "Tìm theo đơn vị, chức vụ, quyết định",
        transient: true,
      }}
      initialVisibility={initialVisibility}
      initialSorting={initialSorting}
      persistKey="table-ca-nhan-cong-tac"
      ownRecords
      view={view}
      viewInMenu
      recordLabel={(record) =>
        `${record.donVi} (từ ${formatDate(record.tuNgay)})`
      }
    />
  )
}
