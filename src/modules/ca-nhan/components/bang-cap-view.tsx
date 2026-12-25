"use client"

import type { ColumnDef } from "@tanstack/react-table"

import type { FormField } from "@/components/records/record-form-dialog"
import { RecordPage } from "@/components/records/record-page"
import { updatedAtColumn, updatedAtField } from "@/components/records/updated-at"
import { Badge } from "@/components/ui/badge"
import { labelOf } from "@/lib/format"

import { bangCapService } from "../services/ca-nhan-services"
import {
  bangCapInputSchema,
  LOAI_BANG_CAP,
  type BangCap,
} from "../services/types/bang-cap-types"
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

const SLUG = "bang-cap"

const fields: FormField[] = [
  {
    name: "loai",
    label: "Loại",
    type: "select",
    options: LOAI_BANG_CAP,
    required: true,
    placeholder: "Chọn loại",
  },
  { name: "trinhDo", label: "Trình độ", type: "text", maxLength: 100 },
  {
    name: "ten",
    label: "Tên bằng cấp",
    type: "text",
    required: true,
    maxLength: 200,
    wide: true,
  },
  { name: "chuyenNganh", label: "Chuyên ngành", type: "text", maxLength: 200 },
  { name: "coSoDaoTao", label: "Cơ sở đào tạo", type: "text", maxLength: 200 },
  {
    name: "hinhThucDaoTao",
    label: "Hình thức đào tạo",
    type: "text",
    maxLength: 100,
    placeholder: "Ví dụ: Chính quy",
  },
  {
    name: "thoiGianDaoTao",
    label: "Thời gian đào tạo",
    type: "text",
    maxLength: 100,
    placeholder: "Ví dụ: 09/2015 – 06/2019",
  },
  { name: "xepLoai", label: "Xếp loại", type: "text", maxLength: 100 },
  { name: "soHieu", label: "Số hiệu", type: "text", maxLength: 100 },
  { name: "ngayCap", label: "Ngày cấp", type: "datetext" },
  { name: "ngayHetHan", label: "Ngày hết hạn (nếu có)", type: "datetext" },
  tepField(SLUG),
  ghiChuField,
  updatedAtField,
]

const columns: ColumnDef<BangCap>[] = [
  {
    ...column<BangCap>("loai", "Loại", (r) => (
      <Badge variant="outline">{labelOf(LOAI_BANG_CAP, r.loai)}</Badge>
    )),
    filterFn: equalsValue,
  },
  {
    ...column<BangCap>("ten", "Tên bằng cấp", (r) => (
      <span className="font-medium">{r.ten}</span>
    )),
    filterFn: keywordFilter<BangCap>((r) => [
      r.ten,
      r.chuyenNganh,
      r.coSoDaoTao,
      r.soHieu,
      r.ghiChu,
    ]),
    enableHiding: false,
  },
  column("chuyenNganh", "Chuyên ngành"),
  column("coSoDaoTao", "Cơ sở đào tạo"),
  column("hinhThucDaoTao", "Hình thức đào tạo"),
  { ...column<BangCap>("trinhDo", "Trình độ"), filterFn: equalsValue },
  column("xepLoai", "Xếp loại"),
  column("thoiGianDaoTao", "Thời gian đào tạo"),
  dateColumn("ngayCap", "Ngày cấp"),
  column("soHieu", "Số hiệu"),
  dateColumn("ngayHetHan", "Ngày hết hạn"),
  tepColumn(),
  clampColumn("ghiChu", "Ghi chú"),
  updatedAtColumn(),
]

const filters = (rows: BangCap[]) => [
  { columnId: "loai", allLabel: "Tất cả loại", options: LOAI_BANG_CAP },
  foundValuesFilter(rows, "trinhDo", "Tất cả trình độ"),
]

const initialVisibility = {
  hinhThucDaoTao: false,
  thoiGianDaoTao: false,
  soHieu: false,
  ghiChu: false,
  updatedAt: false,
}
const initialSorting = [{ id: "ngayCap", desc: true }]
const view = { columnId: "ten", title: "Chi tiết bằng cấp" }

export function BangCapView() {
  return (
    <RecordPage
      title="Bằng cấp"
      description="Văn bằng, chứng chỉ, giấy chứng nhận của bạn. Chỉ bạn xem được dữ liệu này."
      noun="bằng cấp"
      service={bangCapService}
      excelUrl={`/api/ca-nhan/${SLUG}`}
      schema={bangCapInputSchema}
      fields={fields}
      defaultValues={{}}
      columns={columns}
      toRows={toRows}
      filters={filters}
      search={{
        columnId: "ten",
        placeholder: "Tìm theo tên, chuyên ngành, số hiệu",
        transient: true,
      }}
      initialVisibility={initialVisibility}
      initialSorting={initialSorting}
      persistKey="table-ca-nhan-bang-cap"
      ownRecords
      view={view}
      viewInMenu
      recordLabel={(record) => record.ten}
    />
  )
}
