"use client"

import { useEffect, useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { ListChecks } from "lucide-react"

import type { FormField } from "@/components/records/record-form-dialog"
import { RecordPage } from "@/components/records/record-page"
import { updatedAtColumn, updatedAtField } from "@/components/records/updated-at"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/api/client"
import { formatNumber, labelOf } from "@/lib/format"

import { danhMucService, keKhaiService } from "../services/ca-nhan-services"
import { previousDeclaration, tongTaiSan } from "../services/ke-khai-compare"
import {
  keKhaiInputSchema,
  TRANG_THAI_KE_KHAI,
  type DanhMucInput,
  type KeKhai,
} from "../services/types/tai-san-types"
import { DanhMucDialog } from "./danh-muc-dialog"
import { signedNumber, SoSanhTable } from "./so-sanh-table"
import {
  column,
  dateColumn,
  equalsValue,
  foundValuesFilter,
  keywordFilter,
  tepColumn,
} from "./table-helpers"
import { TaiSanField } from "./tai-san-field"
import { tepField } from "./tep-field"

const SLUG = "ke-khai-tai-san"

/** Totals and the previous declaration are worked out from the list. */
type Row = KeKhai & { truoc?: KeKhai; tongTaiSan: number; chenhLech?: number }

const toRows = (records: KeKhai[]): Row[] =>
  records.map((record) => {
    const truoc = previousDeclaration(records, record.nam)
    const tong = tongTaiSan(record)
    return {
      ...record,
      truoc,
      tongTaiSan: tong,
      chenhLech: truoc ? tong - tongTaiSan(truoc) : undefined,
    }
  })

const buildFields = (danhMuc: DanhMucInput): FormField[] => [
  {
    name: "nam",
    label: "Năm kê khai",
    type: "text",
    digitsOnly: true,
    maxLength: 4,
    required: true,
  },
  {
    name: "loaiKeKhai",
    label: "Loại kê khai",
    type: "select",
    options: danhMuc.loaiKeKhai,
    required: true,
    placeholder: "Chọn loại kê khai",
  },
  { name: "ngayKeKhai", label: "Ngày kê khai", type: "datetext" },
  {
    name: "trangThai",
    label: "Trạng thái",
    type: "select",
    options: TRANG_THAI_KE_KHAI,
    required: true,
  },
  { name: "ngayNop", label: "Ngày nộp", type: "datetext" },
  { name: "noiNhan", label: "Nơi nhận", type: "text", maxLength: 300 },
  {
    name: "taiSan",
    label: "Danh sách tài sản",
    type: "custom",
    render: (props) => (
      <TaiSanField nhomOptions={danhMuc.nhomTaiSan} {...props} />
    ),
    wide: true,
  },
  {
    name: "tongThuNhap",
    label: "Tổng thu nhập trong năm (đồng)",
    type: "money",
    wide: true,
  },
  {
    name: "soSanh",
    label: "So sánh với năm trước",
    type: "custom",
    render: ({ record }) => (
      <SoSanhTable
        after={record as unknown as Row}
        before={(record as unknown as Row).truoc}
        nhomTaiSan={danhMuc.nhomTaiSan}
      />
    ),
    viewOnly: true,
    wide: true,
  },
  { name: "bienDong", label: "Biến động tài sản", type: "textarea", wide: true },
  {
    name: "giaiTrinh",
    label: "Giải trình nguồn gốc",
    type: "textarea",
    wide: true,
  },
  tepField(SLUG),
  updatedAtField,
]

const amount = (value?: number | null) => (
  <span className="tabular-nums">
    {typeof value === "number" ? formatNumber(value) : ""}
  </span>
)

const buildColumns = (danhMuc: DanhMucInput): ColumnDef<Row>[] => [
  {
    ...column<Row>("nam", "Năm kê khai", (r) => (
      <span className="font-medium">{r.nam}</span>
    )),
    filterFn: equalsValue,
    enableHiding: false,
  },
  {
    ...column<Row>("loaiKeKhai", "Loại kê khai", (r) =>
      labelOf(danhMuc.loaiKeKhai, r.loaiKeKhai)
    ),
    filterFn: equalsValue,
  },
  dateColumn("ngayKeKhai", "Ngày kê khai"),
  {
    ...column<Row>("trangThai", "Trạng thái", (r) => (
      <Badge variant={r.trangThai === "da_nop" ? "default" : "outline"}>
        {labelOf(TRANG_THAI_KE_KHAI, r.trangThai)}
      </Badge>
    )),
    filterFn: equalsValue,
  },
  dateColumn("ngayNop", "Ngày nộp"),
  {
    ...column<Row>("noiNhan", "Nơi nhận"),
    filterFn: keywordFilter<Row>((r) => [
      r.noiNhan,
      r.bienDong,
      r.giaiTrinh,
      ...(r.taiSan ?? []).flatMap((item) => [
        item.moTa,
        item.nguoiDungTen,
        item.giayTo,
        item.ghiChu,
      ]),
    ]),
  },
  column("tongTaiSan", "Tổng tài sản (đồng)", (r) => amount(r.tongTaiSan)),
  {
    ...column<Row>("chenhLech", "So với năm trước (đồng)", (r) =>
      r.chenhLech === undefined ? (
        <span className="text-muted-foreground">—</span>
      ) : (
        <span
          className="tabular-nums"
          title={`So với bản kê khai năm ${r.truoc?.nam}`}
        >
          {signedNumber(r.chenhLech)}
        </span>
      )
    ),
    sortUndefined: "last",
  },
  column("tongThuNhap", "Tổng thu nhập (đồng)", (r) => amount(r.tongThuNhap)),
  tepColumn(),
  updatedAtColumn(),
]

const defaultValues = { trangThai: "ban_nhap", loaiKeKhai: "" }
const initialVisibility = { noiNhan: false, updatedAt: false }
const initialSorting = [{ id: "nam", desc: true }]
const view = { columnId: "nam", title: "Chi tiết bản kê khai" }

export function KeKhaiView() {
  const [danhMuc, setDanhMuc] = useState<DanhMucInput | null>(null)
  const [error, setError] = useState("")
  const [editingLists, setEditingLists] = useState(false)

  useEffect(() => {
    danhMucService
      .get()
      .then((result) => setDanhMuc(result.data))
      .catch((reason) => setError(getErrorMessage(reason)))
  }, [])

  const fields = useMemo(() => (danhMuc ? buildFields(danhMuc) : []), [danhMuc])
  const columns = useMemo(
    () => (danhMuc ? buildColumns(danhMuc) : []),
    [danhMuc]
  )

  if (!danhMuc) {
    return error ? (
      <p className="px-4 text-sm text-destructive lg:px-6">{error}</p>
    ) : (
      <p className="py-10 text-center text-muted-foreground">
        Đang tải dữ liệu...
      </p>
    )
  }

  return (
    <>
      <RecordPage
        title="Kê khai tài sản hàng năm"
        description="Mỗi năm một bản kê khai. Chỉ bạn xem được dữ liệu này."
        noun="bản kê khai"
        service={keKhaiService}
        excelUrl={`/api/ca-nhan/${SLUG}`}
        schema={keKhaiInputSchema}
        fields={fields}
        defaultValues={defaultValues}
        columns={columns}
        toRows={toRows}
        filters={(rows) => [
          foundValuesFilter(rows, "nam", "Tất cả năm", { newestFirst: true }),
          {
            columnId: "loaiKeKhai",
            allLabel: "Tất cả loại kê khai",
            options: danhMuc.loaiKeKhai,
            transient: true,
          },
          {
            columnId: "trangThai",
            allLabel: "Tất cả trạng thái",
            options: TRANG_THAI_KE_KHAI,
          },
        ]}
        search={{
          columnId: "noiNhan",
          placeholder: "Tìm theo tài sản, nơi nhận, giải trình",
          transient: true,
        }}
        initialVisibility={initialVisibility}
        initialSorting={initialSorting}
        persistKey="table-ca-nhan-ke-khai"
        ownRecords
        toolbarActions={
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer"
            onClick={() => setEditingLists(true)}
          >
            <ListChecks className="h-4 w-4" />
            <span className="hidden lg:block">Danh mục</span>
          </Button>
        }
        dialogClassName="sm:max-w-[860px]"
        view={view}
        viewInMenu
        recordLabel={(record) => `Bản kê khai năm ${record.nam}`}
      />
      {editingLists ? (
        <DanhMucDialog
          initial={danhMuc}
          onSaved={setDanhMuc}
          onClose={() => setEditingLists(false)}
        />
      ) : null}
    </>
  )
}
