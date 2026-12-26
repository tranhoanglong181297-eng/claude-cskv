"use client"

import type { ColumnDef } from "@tanstack/react-table"

import type {
  FormField,
  FormValues,
} from "@/components/records/record-form-dialog"
import { RecordPage } from "@/components/records/record-page"
import { updatedAtColumn, updatedAtField } from "@/components/records/updated-at"
import { Badge } from "@/components/ui/badge"
import {
  coQuyetDinhDanhHieu,
  DANH_HIEU_THI_DUA,
  XEP_LOAI_CONG_VIEC,
} from "@/config/xep-loai-hang-nam"
import { formatDate, labelOf } from "@/lib/format"
import { todayInVietnam } from "@/modules/dan-cu/services/dan-cu-periods"

import { xepLoaiService } from "../services/ca-nhan-services"
import {
  xepLoaiInputSchema,
  type XepLoai,
} from "../services/types/xep-loai-types"
import {
  clampColumn,
  column,
  equalsValue,
  foundValuesFilter,
  ghiChuField,
  keywordFilter,
  tepColumn,
  toRows,
} from "./table-helpers"
import { tepField } from "./tep-field"
import { XepLoaiSummary } from "./xep-loai-summary"

const SLUG = "xep-loai-hang-nam"
/** Same limit as `requiredYear`. */
const FIRST_YEAR = 1950

const currentYear = () => Number(todayInVietnam().slice(0, 4))

/** Newest first. */
const yearOptions = () =>
  Array.from({ length: currentYear() - FIRST_YEAR + 1 }, (_, index) => {
    const year = String(currentYear() - index)
    return { value: year, label: year }
  })

const danhHieuDecision = {
  visibleWhen: (values: FormValues) => coQuyetDinhDanhHieu(values.danhHieu),
  hideInView: true,
}

const fields: FormField[] = [
  {
    name: "nam",
    label: "Năm",
    type: "select",
    options: yearOptions(),
    required: true,
    placeholder: "Chọn năm",
  },
  {
    name: "danhHieu",
    label: "Danh hiệu thi đua",
    type: "select",
    options: DANH_HIEU_THI_DUA,
    required: true,
    placeholder: "Chọn danh hiệu",
    section: "Danh hiệu thi đua",
  },
  {
    name: "soQuyetDinhDanhHieu",
    label: "Số quyết định",
    type: "text",
    maxLength: 100,
    ...danhHieuDecision,
  },
  {
    name: "ngayQuyetDinhDanhHieu",
    label: "Ngày quyết định",
    type: "datetext",
    ...danhHieuDecision,
  },
  {
    name: "coQuanQuyetDinhDanhHieu",
    label: "Cơ quan quyết định",
    type: "text",
    maxLength: 200,
    ...danhHieuDecision,
  },
  {
    name: "xepLoai",
    label: "Xếp loại công việc",
    type: "select",
    options: XEP_LOAI_CONG_VIEC,
    required: true,
    placeholder: "Chọn xếp loại",
    section: "Xếp loại công việc",
  },
  {
    name: "soQuyetDinhXepLoai",
    label: "Số quyết định",
    type: "text",
    maxLength: 100,
  },
  { name: "ngayQuyetDinhXepLoai", label: "Ngày quyết định", type: "datetext" },
  {
    name: "coQuanQuyetDinhXepLoai",
    label: "Cơ quan quyết định",
    type: "text",
    maxLength: 200,
  },
  { ...tepField(SLUG), section: "Thông tin chung" },
  ghiChuField,
  updatedAtField,
]

/** "Danh hiệu: 12/QĐ-CAP, 05/01/2026"; nothing without a number and date. */
function Decision({
  label,
  so,
  ngay,
}: {
  label: string
  so?: string
  ngay?: string | null
}) {
  const text = [so, formatDate(ngay ?? undefined)].filter(Boolean).join(", ")
  return text ? (
    <span className="block">
      <span className="text-muted-foreground">{label}:</span> {text}
    </span>
  ) : null
}

const columns: ColumnDef<XepLoai>[] = [
  {
    ...column<XepLoai>("nam", "Năm", (r) => (
      <span className="font-medium">{r.nam}</span>
    )),
    filterFn: equalsValue,
    enableHiding: false,
  },
  {
    ...column<XepLoai>("danhHieu", "Danh hiệu thi đua", (r) =>
      labelOf(DANH_HIEU_THI_DUA, r.danhHieu)
    ),
    filterFn: equalsValue,
  },
  {
    ...column<XepLoai>("xepLoai", "Xếp loại công việc", (r) => (
      <Badge variant="outline">{labelOf(XEP_LOAI_CONG_VIEC, r.xepLoai)}</Badge>
    )),
    filterFn: equalsValue,
  },
  {
    // Two decisions in one cell, so there is no single value to sort by.
    ...column<XepLoai>("soQuyetDinhXepLoai", "Số và ngày quyết định", (r) => (
      <>
        <Decision
          label="Danh hiệu"
          so={r.soQuyetDinhDanhHieu}
          ngay={r.ngayQuyetDinhDanhHieu}
        />
        <Decision
          label="Xếp loại"
          so={r.soQuyetDinhXepLoai}
          ngay={r.ngayQuyetDinhXepLoai}
        />
      </>
    )),
    enableSorting: false,
    filterFn: keywordFilter<XepLoai>((r) => [
      String(r.nam),
      labelOf(DANH_HIEU_THI_DUA, r.danhHieu),
      labelOf(XEP_LOAI_CONG_VIEC, r.xepLoai),
      r.soQuyetDinhDanhHieu,
      r.coQuanQuyetDinhDanhHieu,
      r.soQuyetDinhXepLoai,
      r.coQuanQuyetDinhXepLoai,
      r.ghiChu,
    ]),
  },
  tepColumn(),
  clampColumn("ghiChu", "Ghi chú"),
  updatedAtColumn(),
]

const filters = (rows: XepLoai[]) => [
  foundValuesFilter(rows, "nam", "Tất cả năm", { newestFirst: true }),
  {
    columnId: "danhHieu",
    allLabel: "Tất cả danh hiệu",
    options: DANH_HIEU_THI_DUA,
  },
  {
    columnId: "xepLoai",
    allLabel: "Tất cả xếp loại",
    options: XEP_LOAI_CONG_VIEC,
  },
]

const defaultValues = { nam: currentYear() }
const initialVisibility = { ghiChu: false, updatedAt: false }
const initialSorting = [{ id: "nam", desc: true }]
const view = { columnId: "nam", title: "Chi tiết xếp loại hàng năm" }

export function XepLoaiView() {
  return (
    <RecordPage
      title="Xếp loại hàng năm"
      description="Danh hiệu thi đua và xếp loại công việc của bạn, mỗi năm một bản ghi. Chỉ bạn xem được dữ liệu này."
      noun="xếp loại hàng năm"
      service={xepLoaiService}
      excelUrl={`/api/ca-nhan/${SLUG}`}
      schema={xepLoaiInputSchema}
      fields={fields}
      defaultValues={defaultValues}
      columns={columns}
      toRows={toRows}
      summary={(records) => <XepLoaiSummary records={records} />}
      filters={filters}
      search={{
        columnId: "soQuyetDinhXepLoai",
        placeholder: "Tìm theo số, cơ quan quyết định, ghi chú",
        transient: true,
      }}
      initialVisibility={initialVisibility}
      initialSorting={initialSorting}
      persistKey="table-ca-nhan-xep-loai"
      ownRecords
      view={view}
      viewInMenu
      recordLabel={(record) => `Xếp loại năm ${record.nam}`}
    />
  )
}
