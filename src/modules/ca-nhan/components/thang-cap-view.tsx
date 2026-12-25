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
  CAP_BAC_HAM,
  capBacTheoDien,
  DIEN_CAP_BAC,
  NIEN_HAN_NGHIEP_VU,
  thuTuCapBac,
  type CapBacHam,
  type DienCapBac,
} from "@/config/cap-bac-ham"
import { toIsoDate } from "@/lib/date-input"
import { formatDate, labelOf } from "@/lib/format"

import { thangCapService } from "../services/ca-nhan-services"
import { ngayDenHanTheoQuyDinh } from "../services/thang-cap-term"
import {
  canCapBacCu,
  canLyDo,
  HINH_THUC_THANG_CAP,
  thangCapInputSchema,
  type ThangCap,
} from "../services/types/thang-cap-types"
import {
  clampColumn,
  column,
  dateColumn,
  equalsValue,
  ghiChuField,
  keywordFilter,
  tepColumn,
  toRows,
} from "./table-helpers"
import { tepField } from "./tep-field"
import { ThangCapSummary } from "./thang-cap-summary"

const SLUG = "thang-cap-bac-ham"

/** The date given by the term rules, from the values typed so far. */
function computedDate(values: FormValues): string {
  const capBacMoi = values.capBacMoi as CapBacHam | ""
  if (!capBacMoi) return ""
  const term = NIEN_HAN_NGHIEP_VU[capBacMoi]
  if (!term) return "Đã ở cấp bậc cao nhất"
  const ngayHuong = toIsoDate(String(values.ngayHuong))
  if (!ngayHuong) return ""
  const date = ngayDenHanTheoQuyDinh({
    dien: "nghiep_vu",
    capBacMoi,
    ngayHuong,
  })
  return date
    ? `${formatDate(date)} (${term.toiThieu ? "ít nhất " : ""}${term.nam} năm)`
    : ""
}

const fields: FormField[] = [
  {
    name: "dien",
    label: "Diện",
    type: "select",
    options: DIEN_CAP_BAC,
    required: true,
    placeholder: "Chọn diện",
    wide: true,
  },
  {
    name: "hinhThuc",
    label: "Hình thức",
    type: "select",
    options: HINH_THUC_THANG_CAP,
    required: true,
    placeholder: "Chọn hình thức",
    wide: true,
  },
  {
    name: "capBacCu",
    label: "Cấp bậc hàm cũ",
    type: "select",
    options: CAP_BAC_HAM,
    requiredWhen: (values) => canCapBacCu(values.hinhThuc),
    placeholder: "Chọn cấp bậc hàm",
    clearable: true,
  },
  {
    name: "capBacMoi",
    label: "Cấp bậc hàm mới",
    type: "select",
    options: CAP_BAC_HAM,
    optionsWhen: (values) =>
      values.dien ? capBacTheoDien(values.dien as DienCapBac) : [],
    required: true,
    placeholder: "Chọn cấp bậc hàm",
    emptyOptionsText: "Chọn diện trước",
  },
  {
    name: "soQuyetDinh",
    label: "Số quyết định",
    type: "text",
    required: true,
    maxLength: 100,
  },
  {
    name: "ngayQuyetDinh",
    label: "Ngày quyết định",
    type: "datetext",
    required: true,
  },
  {
    name: "nguoiKy",
    label: "Người/cơ quan ký quyết định",
    type: "text",
    maxLength: 200,
  },
  {
    name: "ngayHuong",
    label: "Ngày hưởng cấp bậc hàm",
    type: "datetext",
    required: true,
  },
  { name: "chucVu", label: "Chức vụ", type: "text", maxLength: 200 },
  { name: "donVi", label: "Đơn vị", type: "text", maxLength: 200 },
  {
    name: "lyDo",
    label: "Thành tích/lý do",
    type: "textarea",
    requiredWhen: (values) => canLyDo(values.hinhThuc),
    wide: true,
  },
  {
    name: "ngayDenHanQuyDinh",
    label: "Ngày đến hạn theo quy định",
    type: "computed",
    compute: computedDate,
    visibleWhen: (values) => values.dien === "nghiep_vu",
    hideInView: true,
  },
  {
    name: "ngayDenHanTuNhap",
    label: "Ngày đến hạn tự nhập",
    type: "datetext",
  },
  {
    name: "lyDoTuNhap",
    label: "Lý do tự nhập ngày đến hạn",
    type: "text",
    maxLength: 500,
    visibleWhen: (values) => Boolean(values.ngayDenHanTuNhap),
    hideInView: true,
    requiredWhen: (values) => values.dien === "nghiep_vu",
    wide: true,
  },
  tepField(SLUG),
  ghiChuField,
  updatedAtField,
]

const columns: ColumnDef<ThangCap>[] = [
  {
    ...column<ThangCap>("hinhThuc", "Hình thức", (r) => (
      <Badge variant="outline">{labelOf(HINH_THUC_THANG_CAP, r.hinhThuc)}</Badge>
    )),
    filterFn: equalsValue,
  },
  {
    ...column<ThangCap>("capBacMoi", "Cấp bậc cũ → mới", (r) => (
      <span className="font-medium">
        {r.capBacCu ? `${labelOf(CAP_BAC_HAM, r.capBacCu)} → ` : ""}
        {labelOf(CAP_BAC_HAM, r.capBacMoi)}
      </span>
    )),
    sortingFn: (a, b) =>
      thuTuCapBac(a.original.capBacMoi) - thuTuCapBac(b.original.capBacMoi),
    enableHiding: false,
  },
  {
    ...column<ThangCap>("soQuyetDinh", "Số và ngày quyết định", (r) => (
      <>
        {r.soQuyetDinh}
        <span className="block text-muted-foreground">
          {formatDate(r.ngayQuyetDinh)}
        </span>
      </>
    )),
    sortingFn: (a, b) =>
      a.original.ngayQuyetDinh.localeCompare(b.original.ngayQuyetDinh),
    filterFn: keywordFilter<ThangCap>((r) => [
      r.soQuyetDinh,
      labelOf(CAP_BAC_HAM, r.capBacCu ?? undefined),
      labelOf(CAP_BAC_HAM, r.capBacMoi),
      r.nguoiKy,
      r.chucVu,
      r.donVi,
      r.lyDo,
      r.ghiChu,
    ]),
  },
  dateColumn("ngayHuong", "Ngày hưởng"),
  tepColumn(),
  {
    ...column<ThangCap>("dien", "Diện", (r) => labelOf(DIEN_CAP_BAC, r.dien)),
    filterFn: equalsValue,
  },
  column("nguoiKy", "Người/cơ quan ký"),
  column("chucVu", "Chức vụ"),
  column("donVi", "Đơn vị"),
  clampColumn("lyDo", "Thành tích/lý do"),
  clampColumn("ghiChu", "Ghi chú"),
  updatedAtColumn(),
]

const filters = () => [
  {
    columnId: "hinhThuc",
    allLabel: "Tất cả hình thức",
    options: HINH_THUC_THANG_CAP,
  },
  { columnId: "dien", allLabel: "Tất cả diện", options: DIEN_CAP_BAC },
]

const initialVisibility = {
  dien: false,
  nguoiKy: false,
  chucVu: false,
  donVi: false,
  lyDo: false,
  ghiChu: false,
  updatedAt: false,
}
const initialSorting = [{ id: "ngayHuong", desc: true }]
const view = { columnId: "capBacMoi", title: "Chi tiết thăng cấp bậc hàm" }

export function ThangCapView() {
  return (
    <RecordPage
      title="Thăng cấp bậc hàm"
      description="Quá trình phong, thăng, giáng cấp bậc hàm của bạn. Chỉ bạn xem được dữ liệu này."
      noun="quyết định cấp bậc hàm"
      service={thangCapService}
      excelUrl={`/api/ca-nhan/${SLUG}`}
      schema={thangCapInputSchema}
      fields={fields}
      defaultValues={{}}
      columns={columns}
      toRows={toRows}
      summary={(records) => <ThangCapSummary records={records} />}
      filters={filters}
      search={{
        columnId: "soQuyetDinh",
        placeholder: "Tìm theo số quyết định, cấp bậc, đơn vị",
        transient: true,
      }}
      initialVisibility={initialVisibility}
      initialSorting={initialSorting}
      persistKey="table-ca-nhan-thang-cap"
      ownRecords
      view={view}
      viewInMenu
      recordLabel={(record) =>
        `${labelOf(CAP_BAC_HAM, record.capBacMoi)} (hưởng từ ${formatDate(record.ngayHuong)})`
      }
    />
  )
}
